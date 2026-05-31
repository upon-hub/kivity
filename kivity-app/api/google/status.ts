/**
 * GET /api/google/status
 *
 * Authenticated. Returns the user's Google Calendar connection status (no secrets).
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getUserIdFromJwt, baseUrlFromReq } from '../_lib/auth';
import { getAdminClient } from '../_lib/kivityData';
import { getGoogleEnv } from '../_lib/google';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const configured = !!getGoogleEnv(baseUrlFromReq(req));
  const admin = getAdminClient();
  if (!admin) {
    res.status(200).json({ configured: false, connected: false });
    return;
  }

  const userId = await getUserIdFromJwt(req);
  if (!userId) {
    res.status(401).json({ error: 'Not signed in' });
    return;
  }

  const { data } = await admin
    .from('google_connections')
    .select('email, inbound_enabled, timezone, last_sync_at')
    .eq('user_id', userId)
    .maybeSingle();

  res.status(200).json({
    configured,
    connected: !!data,
    email: data?.email || null,
    inboundEnabled: data?.inbound_enabled ?? true,
    timezone: data?.timezone || 'Pacific/Auckland',
    lastSyncAt: data?.last_sync_at || null,
  });
}
