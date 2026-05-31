/**
 * POST /api/google/notifications
 *
 * Google Calendar push webhook (events.watch). Google sends headers identifying the
 * channel; the body is empty. We look up the connection by channel id and run a sync so
 * inbound edits land quickly. Always responds 200 fast so Google does not back off.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { baseUrlFromReq } from '../_lib/auth';
import { getAdminClient } from '../_lib/kivityData';
import { getGoogleEnv, GoogleConnection } from '../_lib/google';
import { syncConnection } from '../_lib/googleSync';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Acknowledge immediately for non-actionable states.
  const state = req.headers['x-goog-resource-state'];
  const channelId = req.headers['x-goog-channel-id'];
  const resourceState = Array.isArray(state) ? state[0] : state;
  const chId = Array.isArray(channelId) ? channelId[0] : channelId;

  if (req.method !== 'POST' || !chId || resourceState === 'sync') {
    // 'sync' is the initial handshake — nothing to do.
    res.status(200).end();
    return;
  }

  const env = getGoogleEnv(baseUrlFromReq(req));
  const admin = getAdminClient();
  if (!env || !admin) {
    res.status(200).end();
    return;
  }

  try {
    const { data } = await admin.from('google_connections').select('*').eq('channel_id', chId).maybeSingle();
    const connection = data as GoogleConnection | null;
    if (connection) {
      await syncConnection(admin, connection, {
        clientId: env.clientId,
        clientSecret: env.clientSecret,
        webhookUrl: env.webhookUrl,
      });
    }
  } catch (err) {
    console.error('[google/notifications] sync error:', err instanceof Error ? err.message : err);
  }

  res.status(200).end();
}
