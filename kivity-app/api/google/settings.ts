/**
 * POST /api/google/settings
 *
 * Authenticated. Update sync preferences for the connection.
 * Body: { inboundEnabled?: boolean, timezone?: string }
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getUserIdFromJwt } from '../_lib/auth';
import { getAdminClient } from '../_lib/kivityData';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const admin = getAdminClient();
  if (!admin) {
    res.status(503).json({ error: 'Server not configured' });
    return;
  }

  const userId = await getUserIdFromJwt(req);
  if (!userId) {
    res.status(401).json({ error: 'Not signed in' });
    return;
  }

  const body = (req.body || {}) as { inboundEnabled?: boolean; timezone?: string };
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof body.inboundEnabled === 'boolean') update.inbound_enabled = body.inboundEnabled;
  if (typeof body.timezone === 'string' && body.timezone.length <= 64) update.timezone = body.timezone;

  const { error } = await admin.from('google_connections').update(update).eq('user_id', userId);
  if (error) {
    res.status(500).json({ error: 'Failed to update settings' });
    return;
  }
  res.status(200).json({ ok: true });
}
