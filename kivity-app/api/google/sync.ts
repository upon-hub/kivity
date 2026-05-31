/**
 * POST /api/google/sync   (or GET — Vercel Cron uses GET)
 *
 * Scheduled reconciliation for all connected users, plus channel renewal. Protected by
 * CRON_SECRET (Authorization: Bearer <secret> or ?secret=). Optionally sync a single user
 * with body { userId }.
 *
 * Vercel Cron calls this on the schedule in vercel.json. You can also point an external
 * cron (cron-job.org) at it for finer intervals on the Hobby plan.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { baseUrlFromReq } from '../_lib/auth';
import { getAdminClient } from '../_lib/kivityData';
import { getGoogleEnv, GoogleConnection } from '../_lib/google';
import { syncConnection } from '../_lib/googleSync';

function authorized(req: VercelRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true; // if no secret configured, allow (Vercel Cron is internal)
  const header = (req.headers.authorization || '').replace('Bearer ', '').trim();
  const query = Array.isArray(req.query.secret) ? req.query.secret[0] : req.query.secret;
  return header === secret || query === secret;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST' && req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  if (!authorized(req)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const env = getGoogleEnv(baseUrlFromReq(req));
  const admin = getAdminClient();
  if (!env || !admin) {
    res.status(503).json({ error: 'Server not configured' });
    return;
  }

  const syncEnv = { clientId: env.clientId, clientSecret: env.clientSecret, webhookUrl: env.webhookUrl };
  const bodyUserId = (req.body as { userId?: string } | undefined)?.userId;

  let query = admin.from('google_connections').select('*');
  if (bodyUserId) query = query.eq('user_id', bodyUserId);

  const { data, error } = await query;
  if (error) {
    res.status(500).json({ error: 'Failed to load connections' });
    return;
  }

  const connections = (data || []) as GoogleConnection[];
  const results: Array<{ user: string; status: string }> = [];

  for (const connection of connections) {
    try {
      const status = await syncConnection(admin, connection, syncEnv);
      results.push({ user: connection.user_id, status });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'error';
      console.error(`[google/sync] user ${connection.user_id} failed:`, message);
      results.push({ user: connection.user_id, status: `error: ${message}` });
    }
  }

  res.status(200).json({ synced: results.length, results });
}
