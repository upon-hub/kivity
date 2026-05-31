/**
 * Bidirectional reconciliation between Kivity and a user's dedicated Google "Kivity"
 * calendar. Runs on a schedule (cron) and on Google push notifications.
 *
 * Source-of-truth rules:
 * - Outbound (Kivity -> Google) is authoritative for all activities the user can see
 *   (own + co-parent-shared). Shared events are mirrored read-only.
 * - Inbound (Google -> Kivity) only creates/updates/deletes activities the user OWNS.
 *   Edits to mirrored (co-parent-owned) events are ignored and re-corrected on the next
 *   outbound pass, so the shared record cannot be corrupted from one parent's Google.
 * - Echo suppression: stored content signatures prevent re-importing our own writes.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import {
  GoogleConnection,
  GoogleEvent,
  ActivityFields,
  getValidAccessToken,
  insertEvent,
  patchEvent,
  deleteEvent,
  listEventsIncremental,
  watchCalendar,
  stopChannel,
  activityToGoogleEvent,
  googleEventToActivityFields,
  activitySignature,
} from './google';
import {
  ActivityRow,
  getVisibleActivities,
  createActivityForUser,
  updateActivityFields,
  deleteActivityById,
} from './kivityData';

export interface GoogleSyncEnv {
  clientId: string;
  clientSecret: string;
  webhookUrl: string;
}

interface LinkRow {
  activity_id: string;
  user_id: string;
  google_event_id: string;
  signature: string | null;
}

function rowToFields(a: ActivityRow): ActivityFields {
  return {
    title: a.title || 'Activity',
    date: (a.date || '').slice(0, 10),
    startTime: a.startTime,
    endTime: a.endTime,
    location: a.location,
    notes: a.notes || a.description || null,
    recurrence: a.isRecurring ? a.recurrence : null,
  };
}

async function loadLinks(admin: SupabaseClient, userId: string): Promise<Map<string, LinkRow>> {
  const { data } = await admin.from('google_event_links').select('*').eq('user_id', userId);
  const map = new Map<string, LinkRow>();
  for (const l of (data || []) as LinkRow[]) map.set(l.activity_id, l);
  return map;
}

async function upsertLink(admin: SupabaseClient, link: LinkRow): Promise<void> {
  await admin
    .from('google_event_links')
    .upsert({ ...link, updated_at: new Date().toISOString() }, { onConflict: 'activity_id' });
}

async function deleteLink(admin: SupabaseClient, activityId: string): Promise<void> {
  await admin.from('google_event_links').delete().eq('activity_id', activityId);
}

/** Push every visible activity into Google; patch changed ones; delete orphaned mirrors. */
async function runOutbound(
  admin: SupabaseClient,
  connection: GoogleConnection,
  accessToken: string,
  activities: ActivityRow[],
  links: Map<string, LinkRow>
): Promise<void> {
  const calendarId = connection.calendar_id as string;
  const activityIds = new Set(activities.map((a) => a.id));

  for (const a of activities) {
    const fields = rowToFields(a);
    const sig = activitySignature(fields);
    const link = links.get(a.id);

    if (!link) {
      const ev = await insertEvent(accessToken, calendarId, activityToGoogleEvent(a.id, fields, connection.timezone));
      if (ev.id) {
        const newLink: LinkRow = { activity_id: a.id, user_id: connection.user_id, google_event_id: ev.id, signature: sig };
        await upsertLink(admin, newLink);
        links.set(a.id, newLink);
      }
    } else if (link.signature !== sig) {
      await patchEvent(accessToken, calendarId, link.google_event_id, activityToGoogleEvent(a.id, fields, connection.timezone));
      link.signature = sig;
      await upsertLink(admin, link);
    }
  }

  // Delete mirrors whose Kivity activity no longer exists.
  for (const [activityId, link] of links) {
    if (!activityIds.has(activityId)) {
      await deleteEvent(accessToken, calendarId, link.google_event_id);
      await deleteLink(admin, activityId);
      links.delete(activityId);
    }
  }
}

/** Pull Google changes into Kivity, mutating only owned activities. */
async function runInbound(
  admin: SupabaseClient,
  connection: GoogleConnection,
  accessToken: string,
  ownedActivityIds: Set<string>,
  links: Map<string, LinkRow>
): Promise<void> {
  const calendarId = connection.calendar_id as string;
  const result = await listEventsIncremental(accessToken, calendarId, connection.sync_token);

  // Reverse lookup: google_event_id -> link.
  const byGoogleId = new Map<string, LinkRow>();
  for (const l of links.values()) byGoogleId.set(l.google_event_id, l);

  if (result.syncTokenInvalid) {
    // Stale token: re-list to obtain a fresh token, but do not reprocess (avoids mass re-import).
    const fresh = await listEventsIncremental(accessToken, calendarId, null);
    await admin
      .from('google_connections')
      .update({ sync_token: fresh.nextSyncToken, updated_at: new Date().toISOString() })
      .eq('user_id', connection.user_id);
    return;
  }

  for (const ev of result.events) {
    if (!ev.id) continue;
    // Skip instances/exceptions of a recurring series — the master event carries the
    // mapping; a per-occurrence edit must not overwrite the master Kivity activity.
    if (ev.recurringEventId) continue;
    const kivId = ev.extendedProperties?.private?.kivityActivityId;
    const link = (kivId && links.get(kivId)) || byGoogleId.get(ev.id) || null;

    if (ev.status === 'cancelled') {
      if (link) {
        if (ownedActivityIds.has(link.activity_id)) await deleteActivityById(admin, link.activity_id);
        await deleteLink(admin, link.activity_id);
        links.delete(link.activity_id);
      }
      continue;
    }

    const fields = googleEventToActivityFields(ev, connection.timezone);
    const incomingSig = activitySignature(fields);

    if (link && link.signature === incomingSig) continue; // echo of our own write

    if (link) {
      // Existing mapping: update only if the user owns the activity.
      if (ownedActivityIds.has(link.activity_id)) {
        await updateActivityFields(admin, link.activity_id, {
          title: fields.title,
          date: fields.date,
          startTime: fields.startTime,
          endTime: fields.endTime,
          location: fields.location,
          notes: fields.notes,
        });
        link.signature = incomingSig;
        await upsertLink(admin, link);
      }
      continue;
    }

    // No mapping: a brand-new event the user created directly in Google -> create in Kivity.
    const created = await createActivityForUser(admin, connection.user_id, {
      title: fields.title,
      date: fields.date,
      startTime: fields.startTime,
      endTime: fields.endTime,
      location: fields.location,
      notes: fields.notes,
      isShared: true,
    });
    // Tag the Google event so future passes recognise it.
    await patchEvent(accessToken, calendarId, ev.id, {
      extendedProperties: { private: { kivityActivityId: created.id } },
    });
    const newLink: LinkRow = {
      activity_id: created.id,
      user_id: connection.user_id,
      google_event_id: ev.id,
      signature: incomingSig,
    };
    await upsertLink(admin, newLink);
    links.set(created.id, newLink);
    ownedActivityIds.add(created.id);
  }

  if (result.nextSyncToken) {
    await admin
      .from('google_connections')
      .update({ sync_token: result.nextSyncToken, updated_at: new Date().toISOString() })
      .eq('user_id', connection.user_id);
  }
}

/** Renew the events.watch push channel when missing or near expiry. */
async function ensureWatchChannel(
  admin: SupabaseClient,
  connection: GoogleConnection,
  accessToken: string,
  env: GoogleSyncEnv
): Promise<void> {
  const renewThresholdMs = 24 * 3600 * 1000;
  const needsRenew =
    !connection.channel_id ||
    !connection.channel_expiry ||
    new Date(connection.channel_expiry).getTime() - renewThresholdMs < Date.now();
  if (!needsRenew) return;

  if (connection.channel_id && connection.resource_id) {
    await stopChannel(accessToken, connection.channel_id, connection.resource_id);
  }
  try {
    const watch = await watchCalendar(accessToken, connection.calendar_id as string, env.webhookUrl);
    await admin
      .from('google_connections')
      .update({
        channel_id: watch.channelId,
        resource_id: watch.resourceId,
        channel_expiry: watch.expiration,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', connection.user_id);
    connection.channel_id = watch.channelId;
    connection.resource_id = watch.resourceId;
    connection.channel_expiry = watch.expiration;
  } catch (err) {
    // Watch requires a public, verified HTTPS webhook domain. If it fails, sync still
    // works via the cron schedule — just with higher latency. Log and continue.
    console.error('[googleSync] watch channel renewal failed:', err instanceof Error ? err.message : err);
  }
}

/** Full reconciliation for one connection. Returns a short status string. */
export async function syncConnection(
  admin: SupabaseClient,
  connection: GoogleConnection,
  env: GoogleSyncEnv
): Promise<string> {
  if (!connection.calendar_id) return 'skipped: no calendar';

  const accessToken = await getValidAccessToken(admin, connection, env.clientId, env.clientSecret);
  const { activities } = await getVisibleActivities(admin, connection.user_id);
  const ownedActivityIds = new Set(activities.filter((a) => a.parentId === connection.user_id).map((a) => a.id));
  const links = await loadLinks(admin, connection.user_id);

  await runOutbound(admin, connection, accessToken, activities, links);
  if (connection.inbound_enabled) {
    await runInbound(admin, connection, accessToken, ownedActivityIds, links);
  }
  await ensureWatchChannel(admin, connection, accessToken, env);

  await admin
    .from('google_connections')
    .update({ last_sync_at: new Date().toISOString() })
    .eq('user_id', connection.user_id);

  return `synced: ${activities.length} activities`;
}
