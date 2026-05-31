/**
 * POST /api/calendar/link
 *
 * Authenticated. Mints (or returns the existing) access token for the signed-in user
 * and returns the subscribe URLs. Idempotent by default: repeated calls return the same
 * token so the user keeps one stable feed URL. Pass { rotate: true } to revoke the old
 * token and issue a fresh one (use when a URL has leaked).
 *
 * Body (all optional):
 *   { kind?: 'ics' | 'mcp', rotate?: boolean, label?: string }
 *
 * Headers: Authorization: Bearer <supabase-jwt>
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import { randomBytes } from 'crypto';
import { getAdminClient } from '../_lib/kivityData';

function newToken(): string {
  return randomBytes(24).toString('hex'); // 48 hex chars, ~192 bits
}

function baseUrl(req: VercelRequest): string {
  if (process.env.PUBLIC_BASE_URL) return process.env.PUBLIC_BASE_URL.replace(/\/$/, '');
  const host =
    (Array.isArray(req.headers['x-forwarded-host'])
      ? req.headers['x-forwarded-host'][0]
      : req.headers['x-forwarded-host']) ||
    req.headers.host ||
    'kivity.app';
  return `https://${host}`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const url = process.env.REACT_APP_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.REACT_APP_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  const admin = getAdminClient();

  if (!url || !anonKey || !admin) {
    res.status(503).json({ error: 'Server not configured' });
    return;
  }

  // Validate the caller's JWT.
  const jwt = (req.headers.authorization || '').replace('Bearer ', '').trim();
  if (!jwt) {
    res.status(401).json({ error: 'Missing authorization token' });
    return;
  }
  const anon = createClient(url, anonKey, { auth: { persistSession: false } });
  const { data: userData, error: authError } = await anon.auth.getUser(jwt);
  if (authError || !userData?.user) {
    res.status(401).json({ error: 'Invalid or expired token' });
    return;
  }
  const userId = userData.user.id;

  const body = (req.body || {}) as { kind?: string; rotate?: boolean; label?: string };
  const kind = body.kind === 'mcp' ? 'mcp' : body.kind === 'ext' ? 'ext' : 'ics';
  const rotate = body.rotate === true;
  const label = typeof body.label === 'string' ? body.label.slice(0, 120) : null;

  try {
    let token: string | null = null;

    if (!rotate) {
      const existing = await admin
        .from('access_tokens')
        .select('token')
        .eq('user_id', userId)
        .eq('kind', kind)
        .eq('revoked', false)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (existing.data?.token) token = existing.data.token;
    } else {
      await admin
        .from('access_tokens')
        .update({ revoked: true })
        .eq('user_id', userId)
        .eq('kind', kind)
        .eq('revoked', false);
    }

    if (!token) {
      token = newToken();
      const insert = await admin.from('access_tokens').insert({
        token,
        user_id: userId,
        kind,
        label,
      });
      if (insert.error) throw insert.error;
    }

    const root = baseUrl(req);
    const feedUrl = `${root}/api/calendar/${token}.ics`;
    const webcalUrl = feedUrl.replace(/^https?:\/\//i, 'webcal://');

    res.status(200).json({
      token,
      kind,
      feedUrl,
      webcalUrl,
      googleAddByUrl: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(feedUrl)}`,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[calendar/link] Error:', message);
    res.status(500).json({ error: 'Failed to create calendar link' });
  }
}
