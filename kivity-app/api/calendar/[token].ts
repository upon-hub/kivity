/**
 * Consolidated calendar endpoint — handles all /api/calendar/* routes to stay within
 * Vercel Hobby plan's 12-function limit.
 *
 * Routes (matched on the [token] path segment):
 *   GET  /api/calendar/agenda          → JSON agenda for browser extension
 *   POST /api/calendar/link            → mint / rotate ICS/MCP/ext access token
 *   POST /api/calendar/quick-add       → create activity from extension/MCP
 *   GET  /api/calendar/<token>.ics     → iCalendar feed (token = secret bearer)
 *
 * Static names (agenda / link / quick-add) are matched first; everything else falls
 * through to the ICS feed handler. Vercel resolves [token] after any exact-match static
 * files, so there is no conflict with other files in this directory.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import { randomBytes } from 'crypto';
import { buildICS } from '../_lib/ics';
import {
  getAdminClient,
  resolveToken,
  getVisibleActivities,
  activityToIcsEvent,
  createActivityForUser,
  userCanUseChild,
} from '../_lib/kivityData';

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

function applyCors(res: VercelResponse, methods: string): void {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', `${methods}, OPTIONS`);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Kivity-Token, Authorization');
}

function baseUrl(req: VercelRequest): string {
  if (process.env.PUBLIC_BASE_URL) return process.env.PUBLIC_BASE_URL.replace(/\/$/, '');
  const host =
    (Array.isArray(req.headers['x-forwarded-host'])
      ? req.headers['x-forwarded-host'][0]
      : req.headers['x-forwarded-host']) ||
    req.headers.host ||
    'kivity.app';
  return `https://${host}`;
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDaysISO(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

// ---------------------------------------------------------------------------
// Route: GET /api/calendar/agenda
// ---------------------------------------------------------------------------

async function handleAgenda(req: VercelRequest, res: VercelResponse): Promise<void> {
  applyCors(res, 'GET');
  if (req.method === 'OPTIONS') { res.status(204).end(); return; }
  if (req.method !== 'GET') { res.status(405).json({ error: 'Method not allowed' }); return; }

  const headerToken = req.headers['x-kivity-token'];
  const queryToken = Array.isArray(req.query.token) ? req.query.token[0] : req.query.token;
  const token = String(
    (Array.isArray(headerToken) ? headerToken[0] : headerToken) || queryToken || ''
  ).trim();

  const admin = getAdminClient();
  if (!admin) { res.status(503).json({ error: 'Server not configured' }); return; }

  try {
    const userId = await resolveToken(admin, token, ['ext', 'ics']);
    if (!userId) { res.status(401).json({ error: 'Invalid or revoked token' }); return; }

    const daysRaw = Array.isArray(req.query.days) ? req.query.days[0] : req.query.days;
    const days = Math.min(Math.max(parseInt(String(daysRaw || '14'), 10) || 14, 1), 90);
    const from = todayISO();
    const to = addDaysISO(from, days);

    const { activities, childMap } = await getVisibleActivities(admin, userId);

    const inRange = activities
      .filter((a) => {
        const d = (a.date || '').slice(0, 10);
        return d >= from && d <= to && a.status !== 'cancelled';
      })
      .map((a) => ({
        id: a.id,
        title: a.title,
        date: (a.date || '').slice(0, 10),
        startTime: a.startTime,
        endTime: a.endTime,
        location: a.location,
        childId: a.childId,
        childName: a.childId ? childMap.get(a.childId)?.name || null : null,
        colorCode: a.childId ? childMap.get(a.childId)?.colorCode || null : null,
      }))
      .sort((x, y) => {
        const dx = `${x.date} ${x.startTime || '00:00'}`;
        const dy = `${y.date} ${y.startTime || '00:00'}`;
        return dx.localeCompare(dy);
      });

    const children = Array.from(childMap.values()).map((c) => ({
      id: c.id,
      name: c.name,
      colorCode: c.colorCode,
    }));

    res.setHeader('Cache-Control', 'private, max-age=60');
    res.status(200).json({ from, to, children, activities: inRange });
  } catch (error: unknown) {
    console.error('[calendar/agenda] Error:', error instanceof Error ? error.message : error);
    res.status(500).json({ error: 'Failed to load agenda' });
  }
}

// ---------------------------------------------------------------------------
// Route: POST /api/calendar/link
// ---------------------------------------------------------------------------

function newToken(): string {
  return randomBytes(24).toString('hex');
}

async function handleLink(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed' }); return; }

  const url = process.env.REACT_APP_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.REACT_APP_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  const admin = getAdminClient();

  if (!url || !anonKey || !admin) { res.status(503).json({ error: 'Server not configured' }); return; }

  const jwt = (req.headers.authorization || '').replace('Bearer ', '').trim();
  if (!jwt) { res.status(401).json({ error: 'Missing authorization token' }); return; }

  const anon = createClient(url, anonKey, { auth: { persistSession: false } });
  const { data: userData, error: authError } = await anon.auth.getUser(jwt);
  if (authError || !userData?.user) { res.status(401).json({ error: 'Invalid or expired token' }); return; }
  const userId = userData.user.id;

  const body = (req.body || {}) as { kind?: string; rotate?: boolean; label?: string };
  const kind = body.kind === 'mcp' ? 'mcp' : body.kind === 'ext' ? 'ext' : 'ics';
  const rotate = body.rotate === true;
  const label = typeof body.label === 'string' ? body.label.slice(0, 120) : null;

  try {
    let token: string | null = null;

    if (!rotate) {
      const existing = await admin
        .from('access_tokens')
        .select('token')
        .eq('user_id', userId)
        .eq('kind', kind)
        .eq('revoked', false)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (existing.data?.token) token = existing.data.token;
    } else {
      await admin
        .from('access_tokens')
        .update({ revoked: true })
        .eq('user_id', userId)
        .eq('kind', kind)
        .eq('revoked', false);
    }

    if (!token) {
      token = newToken();
      const insert = await admin.from('access_tokens').insert({ token, user_id: userId, kind, label });
      if (insert.error) throw insert.error;
    }

    const root = baseUrl(req);
    const feedUrl = `${root}/api/calendar/${token}.ics`;
    const webcalUrl = feedUrl.replace(/^https?:\/\//i, 'webcal://');

    res.status(200).json({
      token,
      kind,
      feedUrl,
      webcalUrl,
      googleAddByUrl: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(feedUrl)}`,
    });
  } catch (error: unknown) {
    console.error('[calendar/link] Error:', error instanceof Error ? error.message : error);
    res.status(500).json({ error: 'Failed to create calendar link' });
  }
}

// ---------------------------------------------------------------------------
// Route: POST /api/calendar/quick-add
// ---------------------------------------------------------------------------

async function handleQuickAdd(req: VercelRequest, res: VercelResponse): Promise<void> {
  applyCors(res, 'POST');
  if (req.method === 'OPTIONS') { res.status(204).end(); return; }
  if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed' }); return; }

  const headerToken = req.headers['x-kivity-token'];
  const token = String((Array.isArray(headerToken) ? headerToken[0] : headerToken) || '').trim();

  const admin = getAdminClient();
  if (!admin) { res.status(503).json({ error: 'Server not configured' }); return; }

  const body = (req.body || {}) as {
    title?: string; date?: string; startTime?: string; endTime?: string;
    childId?: string; location?: string; notes?: string; shared?: boolean;
  };

  const title = (body.title || '').trim();
  const date = (body.date || '').trim();

  if (!title) { res.status(400).json({ error: 'Missing required field: title' }); return; }
  if (!DATE_RE.test(date)) { res.status(400).json({ error: 'Invalid or missing date (expected YYYY-MM-DD)' }); return; }
  if (body.startTime && !TIME_RE.test(body.startTime)) { res.status(400).json({ error: 'Invalid startTime (expected HH:MM, 24h)' }); return; }
  if (body.endTime && !TIME_RE.test(body.endTime)) { res.status(400).json({ error: 'Invalid endTime (expected HH:MM, 24h)' }); return; }

  try {
    const userId = await resolveToken(admin, token, ['ext', 'mcp']);
    if (!userId) { res.status(401).json({ error: 'Invalid or revoked token' }); return; }

    if (body.childId) {
      const allowed = await userCanUseChild(admin, userId, body.childId);
      if (!allowed) { res.status(403).json({ error: 'That child is not accessible to this account' }); return; }
    }

    const created = await createActivityForUser(admin, userId, {
      title,
      date,
      startTime: body.startTime || null,
      endTime: body.endTime || null,
      childId: body.childId || null,
      location: (body.location || '').trim() || null,
      notes: (body.notes || '').trim() || null,
      isShared: body.shared !== false,
    });

    res.status(201).json({
      id: created.id,
      title: created.title,
      date: (created.date || '').slice(0, 10),
      startTime: created.startTime,
      endTime: created.endTime,
    });
  } catch (error: unknown) {
    console.error('[calendar/quick-add] Error:', error instanceof Error ? error.message : error);
    res.status(500).json({ error: 'Failed to create activity' });
  }
}

// ---------------------------------------------------------------------------
// Route: GET /api/calendar/<token>.ics  (ICS feed)
// ---------------------------------------------------------------------------

const DEFAULT_ALARM_MINUTES = 30;

async function handleIcsFeed(req: VercelRequest, res: VercelResponse, rawToken: string): Promise<void> {
  if (req.method !== 'GET') { res.status(405).json({ error: 'Method not allowed' }); return; }

  const token = rawToken.replace(/\.ics$/i, '').trim();
  if (!token) { res.status(400).json({ error: 'Missing calendar token' }); return; }

  const admin = getAdminClient();
  if (!admin) { res.status(503).json({ error: 'Calendar feed not configured on server' }); return; }

  try {
    const userId = await resolveToken(admin, token, 'ics');
    if (!userId) { res.status(404).json({ error: 'Calendar not found' }); return; }

    const { activities, childMap } = await getVisibleActivities(admin, userId);
    const events = activities.map((a) => activityToIcsEvent(a, childMap, DEFAULT_ALARM_MINUTES));
    const ics = buildICS(events, { calendarName: 'Kivity Family Calendar', refreshMinutes: 60 });

    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', 'inline; filename="kivity.ics"');
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300, stale-while-revalidate=600');
    res.status(200).send(ics);
  } catch (error: unknown) {
    console.error('[calendar/feed] Error:', error instanceof Error ? error.message : error);
    res.status(500).json({ error: 'Failed to build calendar feed' });
  }
}

// ---------------------------------------------------------------------------
// Main router
// ---------------------------------------------------------------------------

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  const raw = Array.isArray(req.query.token) ? req.query.token[0] : req.query.token;
  const segment = (raw || '').trim();

  if (segment === 'agenda') return handleAgenda(req, res);
  if (segment === 'link') return handleLink(req, res);
  if (segment === 'quick-add') return handleQuickAdd(req, res);
  return handleIcsFeed(req, res, segment);
}
