/**
 * POST /api/google/disconnect
 *
 * Authenticated. Stops the push channel, deletes the dedicated "Kivity" Google calendar
 * (removing all mirrored events), and clears the stored connection + event links.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getUserIdFromJwt, baseUrlFromReq } from '../_lib/auth';
import { getAdminClient } from '../_lib/kivityData';
import {
  getGoogleEnv,
  getValidAccessToken,
  stopChannel,
  deleteCalendar,
  GoogleConnection,
} from '../_lib/google';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const env = getGoogleEnv(baseUrlFromReq(req));
  const admin = getAdminClient();
  if (!env || !admin) {
    res.status(503).json({ error: 'Server not configured' });
    return;
  }

  const userId = await getUserIdFromJwt(req);
  if (!userId) {
    res.status(401).json({ error: 'Not signed in' });
    return;
  }

  const { data } = await admin.from('google_connections').select('*').eq('user_id', userId).maybeSingle();
  const connection = data as GoogleConnection | null;

  if (connection) {
    try {
      const accessToken = await getValidAccessToken(admin, connection, env.clientId, env.clientSecret);
      if (connection.channel_id && connection.resource_id) {
        await stopChannel(accessToken, connection.channel_id, connection.resource_id);
      }
      if (connection.calendar_id) {
        await deleteCalendar(accessToken, connection.calendar_id);
      }
    } catch (err) {
      // Continue clearing local state even if Google calls fail (e.g. token already revoked).
      console.error('[google/disconnect] cleanup warning:', err instanceof Error ? err.message : err);
    }
  }

  await admin.from('google_event_links').delete().eq('user_id', userId);
  await admin.from('google_connections').delete().eq('user_id', userId);

  res.status(200).json({ ok: true });
}
