/**
 * Shared Supabase data access for the calendar feed endpoint.
 *
 * Uses the service role key so it can resolve an access token to a user and then read
 * that user's activities — including the co-parent-shared activities the RLS policies
 * would normally expose only to the signed-in user. We replicate the RLS logic here
 * (owner rows + shared rows via ChildShare) rather than disabling security.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { IcsEvent, IcsRecurrence } from './ics';

export interface ActivityRow {
  id: string;
  parentId: string;
  childId: string | null;
  title: string;
  date: string;
  startTime: string | null;
  endTime: string | null;
  location: string | null;
  notes?: string | null;
  description?: string | null;
  isRecurring: boolean | null;
  recurrence: IcsRecurrence | null;
  isShared: boolean | null;
  status: string | null;
  updatedAt: string | null;
}

export interface ChildRow {
  id: string;
  name: string;
  colorCode: string | null;
}

/** Build a service-role Supabase client from the standard Kivity serverless env vars. */
export function getAdminClient(): SupabaseClient | null {
  const url = process.env.REACT_APP_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export type TokenKind = 'ics' | 'mcp' | 'ext';

/**
 * Resolve an access token to a user id. Updates last_used_at (best effort).
 * Returns null when the token is unknown, revoked, or not one of the allowed kinds.
 */
export async function resolveToken(
  admin: SupabaseClient,
  token: string,
  allowedKinds: TokenKind | TokenKind[]
): Promise<string | null> {
  if (!token) return null;
  const allowed = Array.isArray(allowedKinds) ? allowedKinds : [allowedKinds];
  const { data, error } = await admin
    .from('access_tokens')
    .select('user_id, kind, revoked')
    .eq('token', token)
    .maybeSingle();

  if (error || !data) return null;
  if (data.revoked) return null;
  if (!allowed.includes(data.kind as TokenKind)) return null;

  // Best-effort touch; ignore failures.
  await admin
    .from('access_tokens')
    .update({ last_used_at: new Date().toISOString() })
    .eq('token', token);

  return data.user_id as string;
}

/**
 * Fetch all activities visible to a user (owned + co-parent-shared) plus a map of
 * childId -> child profile for naming and colour.
 */
export async function getVisibleActivities(
  admin: SupabaseClient,
  userId: string
): Promise<{ activities: ActivityRow[]; childMap: Map<string, ChildRow> }> {
  const childMap = new Map<string, ChildRow>();

  // Every query below throws on error. Callers (especially the Google outbound sync,
  // which deletes mirrored events for activities it can no longer see) must never
  // mistake a failed query for "no activities".

  // 1. Children the user owns.
  const ownChildren = await admin
    .from('ChildProfile')
    .select('id, name, colorCode')
    .eq('parentId', userId);
  if (ownChildren.error) throw new Error(`ChildProfile query failed: ${ownChildren.error.message}`);
  for (const c of ownChildren.data || []) childMap.set(c.id, c as ChildRow);

  // 2. Children shared with the user (co-parent) via the ChildShare junction table.
  const shares = await admin.from('ChildShare').select('childId').eq('userId', userId);
  if (shares.error) throw new Error(`ChildShare query failed: ${shares.error.message}`);
  const sharedChildIds = (shares.data || []).map((s: { childId: string }) => s.childId);

  if (sharedChildIds.length > 0) {
    const sharedChildren = await admin
      .from('ChildProfile')
      .select('id, name, colorCode')
      .in('id', sharedChildIds);
    if (sharedChildren.error) {
      throw new Error(`Shared ChildProfile query failed: ${sharedChildren.error.message}`);
    }
    for (const c of sharedChildren.data || []) childMap.set(c.id, c as ChildRow);
  }

  // 3. Activities the user owns.
  const owned = await admin.from('Activity').select('*').eq('parentId', userId);
  if (owned.error) throw new Error(`Activity query failed: ${owned.error.message}`);

  // 4. Shared activities for children shared with the user.
  let shared: { data: ActivityRow[] | null; error: { message: string } | null } = {
    data: [],
    error: null,
  };
  if (sharedChildIds.length > 0) {
    shared = await admin
      .from('Activity')
      .select('*')
      .in('childId', sharedChildIds)
      .eq('isShared', true);
    if (shared.error) throw new Error(`Shared Activity query failed: ${shared.error.message}`);
  }

  // 5. Merge, de-duplicating by id.
  const byId = new Map<string, ActivityRow>();
  for (const a of (owned.data || []) as ActivityRow[]) byId.set(a.id, a);
  for (const a of (shared.data || []) as ActivityRow[]) if (!byId.has(a.id)) byId.set(a.id, a);

  return { activities: Array.from(byId.values()), childMap };
}

export interface NewActivityInput {
  title: string;
  date: string;            // ISO 'YYYY-MM-DD' (or full ISO)
  startTime?: string | null;
  endTime?: string | null;
  childId?: string | null;
  location?: string | null;
  notes?: string | null;
  isShared?: boolean;
}

/**
 * Insert a new activity owned by the given user. Returns the created row.
 * Used by the browser-extension quick-add endpoint.
 */
export async function createActivityForUser(
  admin: SupabaseClient,
  userId: string,
  input: NewActivityInput
): Promise<ActivityRow> {
  const now = new Date().toISOString();
  const row = {
    parentId: userId,
    childId: input.childId ?? null,
    title: input.title,
    date: input.date,
    startTime: input.startTime ?? null,
    endTime: input.endTime ?? null,
    location: input.location ?? null,
    notes: input.notes ?? null,
    isShared: input.isShared ?? true,
    status: 'pending',
    isRecurring: false,
    createdAt: now,
    updatedAt: now,
  };
  const { data, error } = await admin.from('Activity').insert(row).select().single();
  if (error) throw new Error(error.message);
  return data as ActivityRow;
}

/** Update an existing activity's core fields (used by inbound Google sync). */
export async function updateActivityFields(
  admin: SupabaseClient,
  activityId: string,
  fields: {
    title?: string;
    date?: string;
    startTime?: string | null;
    endTime?: string | null;
    location?: string | null;
    notes?: string | null;
  }
): Promise<void> {
  const { error } = await admin
    .from('Activity')
    .update({
      ...(fields.title !== undefined ? { title: fields.title } : {}),
      ...(fields.date !== undefined ? { date: fields.date } : {}),
      ...(fields.startTime !== undefined ? { startTime: fields.startTime } : {}),
      ...(fields.endTime !== undefined ? { endTime: fields.endTime } : {}),
      ...(fields.location !== undefined ? { location: fields.location } : {}),
      ...(fields.notes !== undefined ? { notes: fields.notes } : {}),
      updatedAt: new Date().toISOString(),
    })
    .eq('id', activityId);
  if (error) throw new Error(error.message);
}

/** Delete an activity by id (used by inbound Google sync for owned activities). */
export async function deleteActivityById(admin: SupabaseClient, activityId: string): Promise<void> {
  const { error } = await admin.from('Activity').delete().eq('id', activityId);
  if (error) throw new Error(error.message);
}

/** Confirm a child belongs to (or is shared with) the user. */
export async function userCanUseChild(
  admin: SupabaseClient,
  userId: string,
  childId: string
): Promise<boolean> {
  const owned = await admin
    .from('ChildProfile')
    .select('id')
    .eq('id', childId)
    .eq('parentId', userId)
    .maybeSingle();
  if (owned.data) return true;
  const shared = await admin
    .from('ChildShare')
    .select('childId')
    .eq('childId', childId)
    .eq('userId', userId)
    .maybeSingle();
  return !!shared.data;
}

/** Map a raw Activity row to a calendar IcsEvent. */
export function activityToIcsEvent(
  activity: ActivityRow,
  childMap: Map<string, ChildRow>,
  alarmMinutesBefore: number
): IcsEvent {
  const child = activity.childId ? childMap.get(activity.childId) : undefined;
  return {
    uid: activity.id,
    title: activity.title || 'Activity',
    dateISO: (activity.date || '').slice(0, 10),
    startTime: activity.startTime,
    endTime: activity.endTime,
    location: activity.location,
    description: activity.notes || activity.description || null,
    childName: child?.name || null,
    cancelled: activity.status === 'cancelled',
    alarmMinutesBefore,
    recurrence: activity.isRecurring ? activity.recurrence : null,
    updatedAtISO: activity.updatedAt,
  };
}
