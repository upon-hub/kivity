/**
 * POST /api/calendar/quick-add
 *
 * Create an activity from outside the app — the browser extension's "Add to Kivity"
 * action. Token-authenticated (kind 'ext' or 'mcp') via the `X-Kivity-Token` header.
 * The activity is owned by the token's user and shared with co-parents by default, so it
 * immediately appears in everyone's calendar feed.
 *
 * Body: { title, date, startTime?, endTime?, childId?, location?, notes?, shared? }
 *   date: ISO 'YYYY-MM-DD'. startTime/endTime: 'HH:MM'.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  getAdminClient,
  resolveToken,
  createActivityForUser,
  userCanUseChild,
} from '../_lib/kivityData';

function applyCors(res: VercelResponse): void {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Kivity-Token');
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(res);
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const headerToken = req.headers['x-kivity-token'];
  const token = String((Array.isArray(headerToken) ? headerToken[0] : headerToken) || '').trim();

  const admin = getAdminClient();
  if (!admin) {
    res.status(503).json({ error: 'Server not configured' });
    return;
  }

  const body = (req.body || {}) as {
    title?: string;
    date?: string;
    startTime?: string;
    endTime?: string;
    childId?: string;
    location?: string;
    notes?: string;
    shared?: boolean;
  };

  const title = (body.title || '').trim();
  const date = (body.date || '').trim();

  if (!title) {
    res.status(400).json({ error: 'Missing required field: title' });
    return;
  }
  if (!DATE_RE.test(date)) {
    res.status(400).json({ error: 'Invalid or missing date (expected YYYY-MM-DD)' });
    return;
  }
  if (body.startTime && !TIME_RE.test(body.startTime)) {
    res.status(400).json({ error: 'Invalid startTime (expected HH:MM, 24h)' });
    return;
  }
  if (body.endTime && !TIME_RE.test(body.endTime)) {
    res.status(400).json({ error: 'Invalid endTime (expected HH:MM, 24h)' });
    return;
  }

  try {
    const userId = await resolveToken(admin, token, ['ext', 'mcp']);
    if (!userId) {
      res.status(401).json({ error: 'Invalid or revoked token' });
      return;
    }

    if (body.childId) {
      const allowed = await userCanUseChild(admin, userId, body.childId);
      if (!allowed) {
        res.status(403).json({ error: 'That child is not accessible to this account' });
        return;
      }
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
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[calendar/quick-add] Error:', message);
    res.status(500).json({ error: 'Failed to create activity' });
  }
}
