/**
 * GET /api/calendar/<token>.ics
 *
 * Public, read-only iCalendar feed for one Kivity user. The token in the path is a
 * long random secret (see access_tokens.sql) that maps to the user; possession of the
 * URL is the credential, exactly like Google/Apple "secret address" calendar feeds.
 *
 * Subscribe to this URL once in Apple Calendar / Google Calendar / Android and the
 * device keeps it in sync and fires the reminders (VALARM) natively — no app install,
 * no push infrastructure.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { buildICS } from '../_lib/ics';
import {
  getAdminClient,
  resolveToken,
  getVisibleActivities,
  activityToIcsEvent,
} from '../_lib/kivityData';

const DEFAULT_ALARM_MINUTES = 30;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  // Vercel passes the dynamic segment as req.query.token. Strip the .ics suffix.
  const raw = Array.isArray(req.query.token) ? req.query.token[0] : req.query.token;
  const token = (raw || '').replace(/\.ics$/i, '').trim();

  if (!token) {
    res.status(400).json({ error: 'Missing calendar token' });
    return;
  }

  const admin = getAdminClient();
  if (!admin) {
    res.status(503).json({ error: 'Calendar feed not configured on server' });
    return;
  }

  try {
    const userId = await resolveToken(admin, token, 'ics');
    if (!userId) {
      // Do not distinguish "unknown" from "revoked" to avoid token probing.
      res.status(404).json({ error: 'Calendar not found' });
      return;
    }

    const { activities, childMap } = await getVisibleActivities(admin, userId);
    const events = activities.map((a) => activityToIcsEvent(a, childMap, DEFAULT_ALARM_MINUTES));
    const ics = buildICS(events, { calendarName: 'Kivity Family Calendar', refreshMinutes: 60 });

    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', 'inline; filename="kivity.ics"');
    // Let Vercel's edge cache serve it briefly; calendar clients poll on their own schedule.
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300, stale-while-revalidate=600');
    res.status(200).send(ics);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[calendar/feed] Error:', message);
    res.status(500).json({ error: 'Failed to build calendar feed' });
  }
}
