/**
 * POST /api/google/oauth-start
 *
 * Authenticated. Returns the Google consent URL to begin connecting the user's Google
 * Calendar. The userId is carried through the redirect in an HMAC-signed `state` param.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getUserIdFromJwt, baseUrlFromReq } from '../_lib/auth';
import { getGoogleEnv, buildAuthUrl, signState } from '../_lib/google';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const env = getGoogleEnv(baseUrlFromReq(req));
  if (!env) {
    res.status(503).json({ error: 'Google sync is not configured on this server' });
    return;
  }

  const userId = await getUserIdFromJwt(req);
  if (!userId) {
    res.status(401).json({ error: 'Not signed in' });
    return;
  }

  const state = signState(userId, env.stateSecret);
  const authUrl = buildAuthUrl(env.clientId, env.redirectUri, state);
  res.status(200).json({ authUrl });
}
