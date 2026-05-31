/** Shared helpers for the calendar/Google serverless endpoints. */

import type { VercelRequest } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

/** Validate the caller's Supabase JWT (Authorization: Bearer) and return the user id. */
export async function getUserIdFromJwt(req: VercelRequest): Promise<string | null> {
  const url = process.env.REACT_APP_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.REACT_APP_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;

  const jwt = (req.headers.authorization || '').replace('Bearer ', '').trim();
  if (!jwt) return null;

  const anon = createClient(url, anonKey, { auth: { persistSession: false } });
  const { data, error } = await anon.auth.getUser(jwt);
  if (error || !data?.user) return null;
  return data.user.id;
}

/** Best-effort public base URL of this deployment (https://host). */
export function baseUrlFromReq(req: VercelRequest): string {
  if (process.env.PUBLIC_BASE_URL) return process.env.PUBLIC_BASE_URL.replace(/\/$/, '');
  const xfh = req.headers['x-forwarded-host'];
  const host = (Array.isArray(xfh) ? xfh[0] : xfh) || req.headers.host || 'kivity.app';
  return `https://${host}`;
}
