/**
 * Google Calendar API client for Kivity two-way sync.
 *
 * Design rules:
 * - Each connected user gets a dedicated secondary calendar named "Kivity" so we never
 *   touch their primary calendar and can cleanly sync only Kivity-managed events.
 * - Kivity remains the source of truth. Outbound (Kivity -> Google) is authoritative;
 *   inbound (Google -> Kivity) only mutates activities the user OWNS.
 * - Echo suppression: every event we write carries extendedProperties.private.kivityActivityId
 *   plus a content signature stored in google_event_links. Inbound skips events whose
 *   signature matches what we last wrote.
 *
 * Uses global fetch (Node 18+ on Vercel). No googleapis dependency — keeps it lightweight.
 */

import { createHash, createHmac, randomUUID } from 'crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { buildRRule, IcsRecurrence } from './ics';

export interface GoogleEnv {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  stateSecret: string;
  webhookUrl: string;
}

/** Read Google OAuth config from env. Returns null if not fully configured. */
export function getGoogleEnv(baseUrl: string): GoogleEnv | null {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const stateSecret =
    process.env.GOOGLE_OAUTH_STATE_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!clientId || !clientSecret || !stateSecret) return null;
  const root = (process.env.PUBLIC_BASE_URL || baseUrl).replace(/\/$/, '');
  return {
    clientId,
    clientSecret,
    stateSecret,
    redirectUri: process.env.GOOGLE_REDIRECT_URI || `${root}/api/google/oauth-callback`,
    webhookUrl: `${root}/api/google/notifications`,
  };
}

const OAUTH_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const CAL_API = 'https://www.googleapis.com/calendar/v3';
const SCOPE = 'https://www.googleapis.com/auth/calendar';

export interface GoogleConnection {
  user_id: string;
  email: string | null;
  refresh_token: string;
  access_token: string | null;
  token_expiry: string | null;
  calendar_id: string | null;
  channel_id: string | null;
  resource_id: string | null;
  channel_expiry: string | null;
  sync_token: string | null;
  timezone: string;
  inbound_enabled: boolean;
}

export interface GoogleEventTime {
  date?: string;
  dateTime?: string;
  timeZone?: string;
}

export interface GoogleEvent {
  id?: string;
  status?: string;
  summary?: string;
  location?: string;
  description?: string;
  start?: GoogleEventTime;
  end?: GoogleEventTime;
  recurrence?: string[];
  recurringEventId?: string; // set on instances/exceptions of a recurring series
  extendedProperties?: { private?: Record<string, string> };
}

export interface ActivityFields {
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string | null; // HH:MM
  endTime: string | null;
  location: string | null;
  notes: string | null;
  recurrence: IcsRecurrence | null;
}

export class GoogleApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'GoogleApiError';
  }
}

// --- OAuth state signing (carries userId through the Google redirect) ----------------

export function signState(userId: string, secret: string): string {
  const payload = Buffer.from(userId).toString('base64url');
  const sig = createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyState(state: string, secret: string): string | null {
  const [payload, sig] = (state || '').split('.');
  if (!payload || !sig) return null;
  const expected = createHmac('sha256', secret).update(payload).digest('base64url');
  if (sig !== expected) return null;
  try {
    return Buffer.from(payload, 'base64url').toString('utf8');
  } catch {
    return null;
  }
}

export function buildAuthUrl(clientId: string, redirectUri: string, state: string): string {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: SCOPE,
    access_type: 'offline',
    prompt: 'consent', // force refresh_token issuance
    include_granted_scopes: 'true',
    state,
  });
  return `${OAUTH_AUTH_URL}?${params.toString()}`;
}

// --- Token exchange / refresh --------------------------------------------------------

interface TokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  token_type: string;
}

export async function exchangeCodeForTokens(
  code: string,
  clientId: string,
  clientSecret: string,
  redirectUri: string
): Promise<TokenResponse> {
  const res = await fetch(OAUTH_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
  });
  if (!res.ok) throw new GoogleApiError(res.status, `Token exchange failed: ${await res.text()}`);
  return (await res.json()) as TokenResponse;
}

async function refreshAccessToken(
  refreshToken: string,
  clientId: string,
  clientSecret: string
): Promise<TokenResponse> {
  const res = await fetch(OAUTH_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'refresh_token',
    }),
  });
  if (!res.ok) throw new GoogleApiError(res.status, `Token refresh failed: ${await res.text()}`);
  return (await res.json()) as TokenResponse;
}

/** Return a valid access token, refreshing and persisting it when expired. */
export async function getValidAccessToken(
  admin: SupabaseClient,
  connection: GoogleConnection,
  clientId: string,
  clientSecret: string
): Promise<string> {
  const skewMs = 60_000;
  if (
    connection.access_token &&
    connection.token_expiry &&
    new Date(connection.token_expiry).getTime() - skewMs > Date.now()
  ) {
    return connection.access_token;
  }
  const refreshed = await refreshAccessToken(connection.refresh_token, clientId, clientSecret);
  const expiry = new Date(Date.now() + refreshed.expires_in * 1000).toISOString();
  await admin
    .from('google_connections')
    .update({ access_token: refreshed.access_token, token_expiry: expiry, updated_at: new Date().toISOString() })
    .eq('user_id', connection.user_id);
  connection.access_token = refreshed.access_token;
  connection.token_expiry = expiry;
  return refreshed.access_token;
}

// --- Calendar + event operations -----------------------------------------------------

async function googleFetch<T>(accessToken: string, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${CAL_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });
  if (res.status === 204) return {} as T;
  const text = await res.text();
  if (!res.ok) throw new GoogleApiError(res.status, `Google API ${path} -> ${res.status}: ${text}`);
  return (text ? JSON.parse(text) : {}) as T;
}

export async function createKivityCalendar(accessToken: string, timezone: string): Promise<string> {
  const cal = await googleFetch<{ id: string }>(accessToken, '/calendars', {
    method: 'POST',
    body: JSON.stringify({ summary: 'Kivity', description: 'Family activities synced from Kivity', timeZone: timezone }),
  });
  return cal.id;
}

export async function deleteCalendar(accessToken: string, calendarId: string): Promise<void> {
  try {
    await googleFetch(accessToken, `/calendars/${encodeURIComponent(calendarId)}`, { method: 'DELETE' });
  } catch (err) {
    if (err instanceof GoogleApiError && (err.status === 404 || err.status === 410)) return;
    throw err;
  }
}

export async function insertEvent(accessToken: string, calendarId: string, event: GoogleEvent): Promise<GoogleEvent> {
  return googleFetch<GoogleEvent>(accessToken, `/calendars/${encodeURIComponent(calendarId)}/events`, {
    method: 'POST',
    body: JSON.stringify(event),
  });
}

export async function patchEvent(
  accessToken: string,
  calendarId: string,
  eventId: string,
  event: GoogleEvent
): Promise<GoogleEvent> {
  return googleFetch<GoogleEvent>(
    accessToken,
    `/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`,
    { method: 'PATCH', body: JSON.stringify(event) }
  );
}

export async function deleteEvent(accessToken: string, calendarId: string, eventId: string): Promise<void> {
  try {
    await googleFetch(accessToken, `/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`, {
      method: 'DELETE',
    });
  } catch (err) {
    // 404/410 mean it's already gone — that's fine.
    if (err instanceof GoogleApiError && (err.status === 404 || err.status === 410)) return;
    throw err;
  }
}

export interface IncrementalResult {
  events: GoogleEvent[];
  nextSyncToken: string | null;
  syncTokenInvalid: boolean;
}

/** List changed events using a sync token. On 410 the token is stale — caller must reset. */
export async function listEventsIncremental(
  accessToken: string,
  calendarId: string,
  syncToken: string | null
): Promise<IncrementalResult> {
  const events: GoogleEvent[] = [];
  let pageToken: string | undefined;
  let nextSyncToken: string | null = null;

  do {
    const params = new URLSearchParams();
    if (syncToken) params.set('syncToken', syncToken);
    else params.set('timeMin', new Date(Date.now() - 30 * 86400000).toISOString()); // bootstrap: last 30 days fwd
    params.set('showDeleted', 'true');
    // singleEvents=false: process recurring MASTERS, never expanded instances. Expanded
    // instances all inherit the master's kivityActivityId and would otherwise stomp a single
    // Kivity activity's date on every sync. (singleEvents/showDeleted may accompany syncToken.)
    params.set('singleEvents', 'false');
    params.set('maxResults', '250');
    if (pageToken) params.set('pageToken', pageToken);

    try {
      const page = await googleFetch<{ items?: GoogleEvent[]; nextPageToken?: string; nextSyncToken?: string }>(
        accessToken,
        `/calendars/${encodeURIComponent(calendarId)}/events?${params.toString()}`
      );
      for (const it of page.items || []) events.push(it);
      pageToken = page.nextPageToken;
      if (page.nextSyncToken) nextSyncToken = page.nextSyncToken;
    } catch (err) {
      if (err instanceof GoogleApiError && err.status === 410) {
        return { events: [], nextSyncToken: null, syncTokenInvalid: true };
      }
      throw err;
    }
  } while (pageToken);

  return { events, nextSyncToken, syncTokenInvalid: false };
}

// --- Push notification channels (events.watch) ---------------------------------------

export interface WatchResult {
  channelId: string;
  resourceId: string;
  expiration: string | null;
}

export async function watchCalendar(
  accessToken: string,
  calendarId: string,
  webhookUrl: string
): Promise<WatchResult> {
  const channelId = randomUUID();
  const result = await googleFetch<{ id: string; resourceId: string; expiration?: string }>(
    accessToken,
    `/calendars/${encodeURIComponent(calendarId)}/events/watch`,
    { method: 'POST', body: JSON.stringify({ id: channelId, type: 'web_hook', address: webhookUrl }) }
  );
  return {
    channelId: result.id,
    resourceId: result.resourceId,
    expiration: result.expiration ? new Date(Number(result.expiration)).toISOString() : null,
  };
}

export async function stopChannel(accessToken: string, channelId: string, resourceId: string): Promise<void> {
  try {
    await googleFetch(accessToken, '/channels/stop', {
      method: 'POST',
      body: JSON.stringify({ id: channelId, resourceId }),
    });
  } catch {
    // Best effort — a stale channel expires on its own.
  }
}

// --- Mapping: activity <-> Google event ----------------------------------------------

function addMinutesToTime(time: string, minutes: number): string {
  const [h, m] = time.split(':').map((n) => parseInt(n, 10));
  let total = h * 60 + m + minutes;
  if (total > 23 * 60 + 59) total = 23 * 60 + 59;
  const hh = Math.floor(total / 60).toString().padStart(2, '0');
  const mm = (total % 60).toString().padStart(2, '0');
  return `${hh}:${mm}`;
}

function nextDay(dateISO: string): string {
  const d = new Date(`${dateISO}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Stable content signature for echo suppression. Recurrence is intentionally excluded:
 * inbound parsing does not reconstruct RRULE, so including it would make a Kivity-written
 * recurring event never match its own echo and patch-loop forever. RRULE is still written
 * outbound; manage recurrence in Kivity (documented limitation).
 */
export function activitySignature(fields: ActivityFields): string {
  const canonical = JSON.stringify({
    t: fields.title || '',
    d: (fields.date || '').slice(0, 10),
    s: fields.startTime || '',
    e: fields.endTime || '',
    l: fields.location || '',
    n: fields.notes || '',
  });
  return createHash('sha256').update(canonical).digest('hex').slice(0, 32);
}

export function activityToGoogleEvent(
  activityId: string,
  fields: ActivityFields,
  timezone: string
): GoogleEvent {
  const date = (fields.date || '').slice(0, 10);
  const event: GoogleEvent = {
    summary: fields.title || 'Activity',
    location: fields.location || undefined,
    description: [fields.notes || '', 'Synced from Kivity'].filter(Boolean).join('\n'),
    extendedProperties: { private: { kivityActivityId: activityId } },
  };

  if (fields.startTime) {
    const end = fields.endTime || addMinutesToTime(fields.startTime, 60);
    event.start = { dateTime: `${date}T${fields.startTime}:00`, timeZone: timezone };
    event.end = { dateTime: `${date}T${end}:00`, timeZone: timezone };
  } else {
    event.start = { date };
    event.end = { date: nextDay(date) };
  }

  const rrule = fields.recurrence ? buildRRule(fields.recurrence) : null;
  if (rrule) event.recurrence = [`RRULE:${rrule}`];

  return event;
}

/** Convert an instant to wall-clock parts in a given IANA timezone. */
function toLocalParts(iso: string, timeZone: string): { date: string; time: string } {
  const d = new Date(iso);
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = fmt.formatToParts(d);
  const get = (t: string): string => parts.find((p) => p.type === t)?.value || '';
  let hour = get('hour');
  if (hour === '24') hour = '00';
  return { date: `${get('year')}-${get('month')}-${get('day')}`, time: `${hour}:${get('minute')}` };
}

/** Parse a Google event into Kivity activity fields. Recurrence is not imported (MVP). */
export function googleEventToActivityFields(event: GoogleEvent, timezone: string): ActivityFields {
  const title = event.summary || 'Activity';
  const location = event.location || null;
  const notes = (event.description || '').replace(/\n?Synced from Kivity$/i, '').trim() || null;

  if (event.start?.date) {
    // All-day event.
    return { title, date: event.start.date, startTime: null, endTime: null, location, notes, recurrence: null };
  }
  if (event.start?.dateTime) {
    const startParts = toLocalParts(event.start.dateTime, event.start.timeZone || timezone);
    let endTime: string | null = null;
    if (event.end?.dateTime) {
      const endParts = toLocalParts(event.end.dateTime, event.end.timeZone || timezone);
      // Only keep endTime if it's the same calendar day (MVP: no multi-day timed events).
      endTime = endParts.date === startParts.date ? endParts.time : null;
    }
    return { title, date: startParts.date, startTime: startParts.time, endTime, location, notes, recurrence: null };
  }
  // Fallback: treat as today all-day.
  return { title, date: new Date().toISOString().slice(0, 10), startTime: null, endTime: null, location, notes, recurrence: null };
}
