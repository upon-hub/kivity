/**
 * POST /api/push/test
 * Sends a test push notification to the calling user's registered subscriptions.
 * Used by the NotificationSettings page to verify the full push pipeline works.
 */

import webpush from 'web-push';
import { createClient } from '@supabase/supabase-js';
import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const {
    REACT_APP_SUPABASE_URL,
    REACT_APP_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY,
    VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY,
    VAPID_EMAIL,
  } = process.env;

  if (
    !REACT_APP_SUPABASE_URL ||
    !REACT_APP_SUPABASE_ANON_KEY ||
    !SUPABASE_SERVICE_ROLE_KEY ||
    !VAPID_PUBLIC_KEY ||
    !VAPID_PRIVATE_KEY
  ) {
    return res.status(503).json({ error: 'Push notifications not configured on server' });
  }

  const { userId } = req.body;
  if (!userId) {
    return res.status(400).json({ error: 'Missing userId' });
  }

  // Validate Bearer token matches userId (mandatory)
  const token = (req.headers.authorization || '').replace('Bearer ', '').trim();
  if (!token) {
    return res.status(401).json({ error: 'Missing authorization token' });
  }
  const supabaseAnon = createClient(REACT_APP_SUPABASE_URL, REACT_APP_SUPABASE_ANON_KEY, {
    auth: { persistSession: false },
  });
  const { data: { user }, error: authError } = await supabaseAnon.auth.getUser(token);
  if (authError || !user || user.id !== userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  webpush.setVapidDetails(
    `mailto:${VAPID_EMAIL || 'admin@kivity.app'}`,
    VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY
  );

  const supabaseAdmin = createClient(REACT_APP_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  const { data: subscriptions, error } = await supabaseAdmin
    .from('push_subscriptions')
    .select('endpoint, p256dh, auth')
    .eq('user_id', userId);

  if (error) {
    console.error('[push/test] DB error:', error.message);
    return res.status(500).json({ error: 'Database error' });
  }

  if (!subscriptions || subscriptions.length === 0) {
    return res.status(404).json({ error: 'No push subscriptions found — enable push notifications first' });
  }

  const payload = JSON.stringify({
    title: 'Kivity notifications are working!',
    body: 'You will receive reminders before your activities.',
    url: '/notification-settings',
  });

  const results = await Promise.allSettled(
    subscriptions.map((sub) =>
      webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        payload
      )
    )
  );

  // Clean up expired subscriptions
  const expiredEndpoints: string[] = [];
  results.forEach((result, idx) => {
    if (result.status === 'rejected') {
      const err = result.reason as { statusCode?: number };
      if (err?.statusCode === 410 || err?.statusCode === 404) {
        expiredEndpoints.push(subscriptions[idx].endpoint);
      }
    }
  });
  if (expiredEndpoints.length > 0) {
    await supabaseAdmin.from('push_subscriptions').delete().in('endpoint', expiredEndpoints);
  }

  const sent = results.filter((r) => r.status === 'fulfilled').length;
  if (sent === 0) {
    return res.status(500).json({ error: 'Failed to deliver test notification — subscription may have expired' });
  }

  return res.status(200).json({ sent });
}
