/**
 * Vercel API Route — Test Email Configuration
 * POST /api/email/test
 *
 * Body: { userId: string }
 * Headers: Authorization: Bearer <supabase-jwt>
 *
 * Sends a test email to the authenticated user's email address.
 * Validates JWT before sending.
 */

import { createClient } from '@supabase/supabase-js';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sendEmail } from '../_lib/email';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.REACT_APP_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !serviceRoleKey || !anonKey) {
    return res.status(500).json({ error: 'Server configuration missing' });
  }

  const { userId } = req.body ?? {};
  if (!userId) {
    return res.status(400).json({ error: 'Missing required field: userId' });
  }

  // Validate JWT (mandatory)
  const token = (req.headers.authorization || '').replace('Bearer ', '').trim();
  if (!token) {
    return res.status(401).json({ error: 'Missing authorization token' });
  }
  const supabaseAnon = createClient(supabaseUrl, anonKey, { auth: { persistSession: false } });
  const { data: { user }, error: authError } = await supabaseAnon.auth.getUser(token);
  if (authError || !user || user.id !== userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

  try {
    // Look up user email
    const { data: userRow, error: userError } = await supabaseAdmin
      .from('User')
      .select('email, displayName')
      .eq('id', userId)
      .single();

    if (userError || !userRow?.email) {
      return res.status(404).json({ error: 'User not found or has no email address' });
    }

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
    return res.status(200).json({ success: true, sentTo: userRow.email });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[email/test] Error:', message);
    return res.status(500).json({ error: 'Failed to send test email', detail: message });
  }
}
