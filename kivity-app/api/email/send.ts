/**
 * Vercel API Route — Send Email
 * POST /api/email/send
 *
 * Body: { to: string, subject: string, html: string }
 *
 * Uses Resend (default) or SMTP depending on configuration in SystemSetting table.
 * Fallback to RESEND_API_KEY env var if no DB config present.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sendEmail } from '../_lib/email';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { to, subject, html } = req.body ?? {};

  if (!to || !subject || !html) {
    return res.status(400).json({ error: 'Missing required fields: to, subject, html' });
  }

  if (!EMAIL_RE.test(to)) {
    return res.status(400).json({ error: 'Invalid email address' });
  }

  try {
    await sendEmail(String(to), String(subject), String(html));
    return res.status(200).json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[email/send] Error:', message);
    return res.status(500).json({ error: 'Failed to send email', detail: message });
  }
}
