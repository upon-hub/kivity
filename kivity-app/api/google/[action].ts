/**
 * Consolidated Google sync endpoint — handles all /api/google/* routes except
 * /api/google/oauth-callback (which must keep its own file because it's registered
 * as the redirect URI in Google Cloud Console and must not change URL).
 *
 * Routes (matched on the [action] path segment):
 *   POST /api/google/oauth-start    → return Google consent URL
 *   GET  /api/google/status         → connection status for the UI
 *   POST /api/google/settings       → toggle two-way / timezone
 *   POST /api/google/disconnect     → remove calendar + connection
 *   POST /api/google/notifications  → Google push webhook
 *   GET|POST /api/google/sync       → cron reconciliation
 *
 * Vercel routes static files (oauth-callback.ts) before dynamic [action].ts, so
 * oauth-callback requests are never caught here.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getUserIdFromJwt, baseUrlFromReq } from '../_lib/auth';
import { getAdminClient } from '../_lib/kivityData';
import {
  getGoogleEnv,
  buildAuthUrl,
  signState,
  getValidAccessToken,
  stopChannel,
  deleteCalendar,
  GoogleConnection,
} from '../_lib/google';
import { syncConnection } from '../_lib/googleSync';

// ---------------------------------------------------------------------------
// POST /api/google/oauth-start
// ---------------------------------------------------------------------------

async function handleOauthStart(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed' }); return; }

  const env = getGoogleEnv(baseUrlFromReq(req));
  if (!env) { res.status(503).json({ error: 'Google sync is not configured on this server' }); return; }

  const userId = await getUserIdFromJwt(req);
  if (!userId) { res.status(401).json({ error: 'Not signed in' }); return; }

  const state = signState(userId, env.stateSecret);
  const authUrl = buildAuthUrl(env.clientId, env.redirectUri, state);
  res.status(200).json({ authUrl });
}

// ---------------------------------------------------------------------------
// GET /api/google/status
// ---------------------------------------------------------------------------

async function handleStatus(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') { res.status(405).json({ error: 'Method not allowed' }); return; }

  const configured = !!getGoogleEnv(baseUrlFromReq(req));
  const admin = getAdminClient();
  if (!admin) { res.status(200).json({ configured: false, connected: false }); return; }

  const userId = await getUserIdFromJwt(req);
  if (!userId) { res.status(401).json({ error: 'Not signed in' }); return; }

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

// ---------------------------------------------------------------------------
// POST /api/google/settings
// ---------------------------------------------------------------------------

async function handleSettings(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed' }); return; }

  const admin = getAdminClient();
  if (!admin) { res.status(503).json({ error: 'Server not configured' }); return; }

  const userId = await getUserIdFromJwt(req);
  if (!userId) { res.status(401).json({ error: 'Not signed in' }); return; }

  const body = (req.body || {}) as { inboundEnabled?: boolean; timezone?: string };
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof body.inboundEnabled === 'boolean') update.inbound_enabled = body.inboundEnabled;
  if (typeof body.timezone === 'string' && body.timezone.length <= 64) update.timezone = body.timezone;

  const { error } = await admin.from('google_connections').update(update).eq('user_id', userId);
  if (error) { res.status(500).json({ error: 'Failed to update settings' }); return; }
  res.status(200).json({ ok: true });
}

// ---------------------------------------------------------------------------
// POST /api/google/disconnect
// ---------------------------------------------------------------------------

async function handleDisconnect(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed' }); return; }

  const env = getGoogleEnv(baseUrlFromReq(req));
  const admin = getAdminClient();
  if (!env || !admin) { res.status(503).json({ error: 'Server not configured' }); return; }

  const userId = await getUserIdFromJwt(req);
  if (!userId) { res.status(401).json({ error: 'Not signed in' }); return; }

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
      console.error('[google/disconnect] cleanup warning:', err instanceof Error ? err.message : err);
    }
  }

  await admin.from('google_event_links').delete().eq('user_id', userId);
  await admin.from('google_connections').delete().eq('user_id', userId);
  res.status(200).json({ ok: true });
}

// ---------------------------------------------------------------------------
// POST /api/google/notifications  (Google push webhook)
// ---------------------------------------------------------------------------

async function handleNotifications(req: VercelRequest, res: VercelResponse): Promise<void> {
  const state = req.headers['x-goog-resource-state'];
  const channelId = req.headers['x-goog-channel-id'];
  const resourceState = Array.isArray(state) ? state[0] : state;
  const chId = Array.isArray(channelId) ? channelId[0] : channelId;

  if (req.method !== 'POST' || !chId || resourceState === 'sync') {
    res.status(200).end();
    return;
  }

  const env = getGoogleEnv(baseUrlFromReq(req));
  const admin = getAdminClient();
  if (!env || !admin) { res.status(200).end(); return; }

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

// ---------------------------------------------------------------------------
// GET|POST /api/google/sync  (cron reconciliation)
// ---------------------------------------------------------------------------

function authorized(req: VercelRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true;
  const header = (req.headers.authorization || '').replace('Bearer ', '').trim();
  const query = Array.isArray(req.query.secret) ? req.query.secret[0] : req.query.secret;
  return header === secret || query === secret;
}

async function handleSync(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST' && req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  if (!authorized(req)) { res.status(401).json({ error: 'Unauthorized' }); return; }

  const env = getGoogleEnv(baseUrlFromReq(req));
  const admin = getAdminClient();
  if (!env || !admin) { res.status(503).json({ error: 'Server not configured' }); return; }

  const syncEnv = { clientId: env.clientId, clientSecret: env.clientSecret, webhookUrl: env.webhookUrl };
  const bodyUserId = (req.body as { userId?: string } | undefined)?.userId;

  let query = admin.from('google_connections').select('*');
  if (bodyUserId) query = query.eq('user_id', bodyUserId);

  const { data, error } = await query;
  if (error) { res.status(500).json({ error: 'Failed to load connections' }); return; }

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

// ---------------------------------------------------------------------------
// Main router
// ---------------------------------------------------------------------------

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  const raw = Array.isArray(req.query.action) ? req.query.action[0] : req.query.action;
  const action = (raw || '').trim();

  switch (action) {
    case 'oauth-start':     return handleOauthStart(req, res);
    case 'status':          return handleStatus(req, res);
    case 'settings':        return handleSettings(req, res);
    case 'disconnect':      return handleDisconnect(req, res);
    case 'notifications':   return handleNotifications(req, res);
    case 'sync':            return handleSync(req, res);
    default:
      res.status(404).json({ error: `Unknown action: ${action}` });
  }
}
