/**
 * Vercel API Route — Send Email
 * POST /api/email/send
 *
 * Body: { to: string, subject: string, html: string }
 * Headers: Authorization: Bearer <supabase-jwt> (required)
 *
 * The recipient must be the authenticated caller's own email address — this endpoint
 * exists for self-notifications (test emails, reminders); it is not a relay.
 *
 * Uses Resend (default) or SMTP depending on configuration in SystemSetting table.
 * Fallback to RESEND_API_KEY env var if no DB config present.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import { sendEmail } from '../_lib/email';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const supabaseUrl = process.env.REACT_APP_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.REACT_APP_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    return res.status(500).json({ error: 'Server configuration missing' });
  }

  const token = (req.headers.authorization || '').replace('Bearer ', '').trim();
  if (!token) {
    return res.status(401).json({ error: 'Missing authorization token' });
  }
  const supabaseAnon = createClient(supabaseUrl, anonKey, { auth: { persistSession: false } });
  const { data: userData, error: authError } = await supabaseAnon.auth.getUser(token);
  if (authError || !userData?.user) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  const { to, subject, html } = req.body ?? {};

  if (!to || !subject || !html) {
    return res.status(400).json({ error: 'Missing required fields: to, subject, html' });
  }

  if (typeof to !== 'string' || !EMAIL_RE.test(to)) {
    return res.status(400).json({ error: 'Invalid email address' });
  }

  const callerEmail = (userData.user.email || '').toLowerCase();
  if (!callerEmail || to.toLowerCase() !== callerEmail) {
    return res.status(403).json({ error: 'Recipient must be your own account email' });
  }

  try {
    await sendEmail(to, String(subject), String(html));
    return res.status(200).json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[email/send] Error:', message);
    return res.status(500).json({ error: 'Failed to send email', detail: message });
  }
}
