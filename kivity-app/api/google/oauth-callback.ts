/**
 * GET /api/google/oauth-callback?code=...&state=...
 *
 * Google redirects here after consent. Verifies the signed state, exchanges the code for
 * tokens, creates the dedicated "Kivity" calendar, stores the connection, runs an initial
 * sync, then redirects the user back to the app's notification settings.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { baseUrlFromReq } from '../_lib/auth';
import { getAdminClient } from '../_lib/kivityData';
import {
  getGoogleEnv,
  verifyState,
  exchangeCodeForTokens,
  createKivityCalendar,
  GoogleConnection,
} from '../_lib/google';
import { syncConnection } from '../_lib/googleSync';

function redirectBack(res: VercelResponse, root: string, status: 'connected' | 'error', detail?: string) {
  const params = new URLSearchParams({ google: status });
  if (detail) params.set('detail', detail.slice(0, 140));
  res.statusCode = 302;
  res.setHeader('Location', `${root}/notification-settings?${params.toString()}`);
  res.end();
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const root = baseUrlFromReq(req);
  const env = getGoogleEnv(root);
  const admin = getAdminClient();

  if (!env || !admin) {
    redirectBack(res, root, 'error', 'server not configured');
    return;
  }

  const code = Array.isArray(req.query.code) ? req.query.code[0] : req.query.code;
  const state = Array.isArray(req.query.state) ? req.query.state[0] : req.query.state;
  const oauthError = Array.isArray(req.query.error) ? req.query.error[0] : req.query.error;

  if (oauthError) {
    redirectBack(res, root, 'error', String(oauthError));
    return;
  }
  if (!code || !state) {
    redirectBack(res, root, 'error', 'missing code/state');
    return;
  }

  const userId = verifyState(String(state), env.stateSecret);
  if (!userId) {
    redirectBack(res, root, 'error', 'invalid state');
    return;
  }

  try {
    const tokens = await exchangeCodeForTokens(String(code), env.clientId, env.clientSecret, env.redirectUri);
    if (!tokens.refresh_token) {
      // Happens if the user previously granted access without prompt=consent.
      redirectBack(res, root, 'error', 'no refresh token — remove Kivity from Google account permissions and retry');
      return;
    }

    const timezone = process.env.GOOGLE_DEFAULT_TZ || 'Pacific/Auckland';
    const calendarId = await createKivityCalendar(tokens.access_token, timezone);
    const expiry = new Date(Date.now() + tokens.expires_in * 1000).toISOString();

    const connection: GoogleConnection = {
      user_id: userId,
      email: null,
      refresh_token: tokens.refresh_token,
      access_token: tokens.access_token,
      token_expiry: expiry,
      calendar_id: calendarId,
      channel_id: null,
      resource_id: null,
      channel_expiry: null,
      sync_token: null,
      timezone,
      inbound_enabled: true,
    };

    const { error: upsertErr } = await admin.from('google_connections').upsert(
      {
        user_id: userId,
        refresh_token: tokens.refresh_token,
        access_token: tokens.access_token,
        token_expiry: expiry,
        calendar_id: calendarId,
        timezone,
        inbound_enabled: true,
        sync_token: null,
        channel_id: null,
        resource_id: null,
        channel_expiry: null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );
    if (upsertErr) throw new Error(upsertErr.message);

    // Initial push of existing activities + establish watch channel + sync token.
    await syncConnection(admin, connection, {
      clientId: env.clientId,
      clientSecret: env.clientSecret,
      webhookUrl: env.webhookUrl,
    });

    redirectBack(res, root, 'connected');
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[google/oauth-callback] Error:', message);
    redirectBack(res, root, 'error', 'connect failed');
  }
}
