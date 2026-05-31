/**
 * GET /api/calendar/agenda?token=<ext-or-ics-token>&days=14
 *
 * JSON agenda for the browser extension popup. Token-authenticated (kind 'ext' or 'ics')
 * via the `token` query param or an `X-Kivity-Token` header. Returns the user's children
 * and their upcoming activities (own + co-parent-shared), already filtered to the range
 * and sorted, so the extension does not need to parse iCalendar.
 *
 * CORS is open (Access-Control-Allow-Origin: *) because auth is a bearer token, not a
 * cookie — the same trust model as the secret feed URL.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getAdminClient, resolveToken, getVisibleActivities } from '../_lib/kivityData';

function applyCors(res: VercelResponse): void {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Kivity-Token');
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDaysISO(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(res);
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const headerToken = req.headers['x-kivity-token'];
  const queryToken = Array.isArray(req.query.token) ? req.query.token[0] : req.query.token;
  const token = String(
    (Array.isArray(headerToken) ? headerToken[0] : headerToken) || queryToken || ''
  ).trim();

  const admin = getAdminClient();
  if (!admin) {
    res.status(503).json({ error: 'Server not configured' });
    return;
  }

  try {
    const userId = await resolveToken(admin, token, ['ext', 'ics']);
    if (!userId) {
      res.status(401).json({ error: 'Invalid or revoked token' });
      return;
    }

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
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[calendar/agenda] Error:', message);
    res.status(500).json({ error: 'Failed to load agenda' });
  }
}
