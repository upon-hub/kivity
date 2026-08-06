/**
 * Consolidated email endpoint — handles all /api/email/* routes to stay within
 * Vercel Hobby plan's 12-function limit.
 *
 * Routes (matched on the [action] path segment):
 *   POST /api/email/send   → send email to authenticated caller's own address
 *   POST /api/email/test   → send test email to authenticated user
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import { sendEmail } from '../_lib/email';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getEnv() {
  return {
    supabaseUrl: process.env.REACT_APP_SUPABASE_URL || process.env.VITE_SUPABASE_URL,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    anonKey: process.env.REACT_APP_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY,
  };
}

// ---------------------------------------------------------------------------
// POST /api/email/send
// ---------------------------------------------------------------------------

async function handleSend(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed' }); return; }

  const { supabaseUrl, anonKey } = getEnv();
  if (!supabaseUrl || !anonKey) { res.status(500).json({ error: 'Server configuration missing' }); return; }

  const token = (req.headers.authorization || '').replace('Bearer ', '').trim();
  if (!token) { res.status(401).json({ error: 'Missing authorization token' }); return; }

  const supabaseAnon = createClient(supabaseUrl, anonKey, { auth: { persistSession: false } });
  const { data: userData, error: authError } = await supabaseAnon.auth.getUser(token);
  if (authError || !userData?.user) { res.status(401).json({ error: 'Invalid or expired token' }); return; }

  const { to, subject, html } = req.body ?? {};
  if (!to || !subject || !html) { res.status(400).json({ error: 'Missing required fields: to, subject, html' }); return; }
  if (typeof to !== 'string' || !EMAIL_RE.test(to)) { res.status(400).json({ error: 'Invalid email address' }); return; }

  const callerEmail = (userData.user.email || '').toLowerCase();
  if (!callerEmail || to.toLowerCase() !== callerEmail) {
    res.status(403).json({ error: 'Recipient must be your own account email' }); return;
  }

  try {
    await sendEmail(to, String(subject), String(html));
    res.status(200).json({ success: true });
  } catch (error: unknown) {
    console.error('[email/send] Error:', error instanceof Error ? error.message : error);
    res.status(500).json({ error: 'Failed to send email', detail: error instanceof Error ? error.message : 'Unknown error' });
  }
}

// ---------------------------------------------------------------------------
// POST /api/email/test
// ---------------------------------------------------------------------------

async function handleTest(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed' }); return; }

  const { supabaseUrl, serviceRoleKey, anonKey } = getEnv();
  if (!supabaseUrl || !serviceRoleKey || !anonKey) { res.status(500).json({ error: 'Server configuration missing' }); return; }

  const { userId } = req.body ?? {};
  if (!userId) { res.status(400).json({ error: 'Missing required field: userId' }); return; }

  const token = (req.headers.authorization || '').replace('Bearer ', '').trim();
  if (!token) { res.status(401).json({ error: 'Missing authorization token' }); return; }

  const supabaseAnon = createClient(supabaseUrl, anonKey, { auth: { persistSession: false } });
  const { data: { user }, error: authError } = await supabaseAnon.auth.getUser(token);
  if (authError || !user || user.id !== userId) { res.status(401).json({ error: 'Unauthorized' }); return; }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

  try {
    const { data: userRow, error: userError } = await supabaseAdmin
      .from('User').select('email, displayName').eq('id', userId).single();

    if (userError || !userRow?.email) { res.status(404).json({ error: 'User not found or has no email address' }); return; }

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #06B6D4;">Kivity Email Test</h2>
        <p>Hi ${userRow.displayName || 'there'},</p>
        <p>This is a test email to verify your Kivity email notifications are working correctly.</p>
        <p>If you received this, your email configuration is set up properly.</p>
        <hr style="border: none; border-top: 1px solid #eee;" />
        <p style="color: #888; font-size: 12px;">Sent by Kivity — your family activity manager.</p>
      </div>
    `;

    await sendEmail(userRow.email, 'Kivity Email Configuration Test', html);
    res.status(200).json({ success: true, sentTo: userRow.email });
  } catch (error: unknown) {
    console.error('[email/test] Error:', error instanceof Error ? error.message : error);
    res.status(500).json({ error: 'Failed to send test email', detail: error instanceof Error ? error.message : 'Unknown error' });
  }
}

// ---------------------------------------------------------------------------
// Main router
// ---------------------------------------------------------------------------

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  const raw = Array.isArray(req.query.action) ? req.query.action[0] : req.query.action;
  const action = (raw || '').trim();

  switch (action) {
    case 'send': return handleSend(req, res);
    case 'test': return handleTest(req, res);
    default:
      res.status(404).json({ error: `Unknown action: ${action}` });
  }
}
