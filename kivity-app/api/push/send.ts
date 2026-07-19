/**
 * POST /api/push/send
 *
 * Sends a push notification to the authenticated caller's registered subscriptions.
 * Headers: Authorization: Bearer <supabase-jwt> (required); the target userId in the
 * body must match the authenticated user — this endpoint is for self-notifications only.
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
    return res.status(500).json({ error: 'Server configuration missing (VAPID keys or Supabase keys not set)' });
  }

  webpush.setVapidDetails(
    `mailto:${VAPID_EMAIL || 'admin@kivity.app'}`,
    VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY
  );

  const { userId, title, body, url = '/' } = req.body;

  if (!userId || !title) {
    return res.status(400).json({ error: 'Missing required fields: userId, title' });
  }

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

  const supabaseAdmin = createClient(REACT_APP_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  try {
    const { data: subscriptions, error } = await supabaseAdmin
      .from('push_subscriptions')
      .select('endpoint, p256dh, auth')
      .eq('user_id', userId);

    if (error) throw error;
    if (!subscriptions || subscriptions.length === 0) {
      return res.status(200).json({ sent: 0, message: 'No push subscriptions found for user' });
    }

    const payload = JSON.stringify({ title, body, url });

    const results = await Promise.allSettled(
      subscriptions.map(async (sub) => {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload
        );
      })
    );

    // Clean up expired subscriptions (410 Gone or 404)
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
      await supabaseAdmin
        .from('push_subscriptions')
        .delete()
        .in('endpoint', expiredEndpoints);
    }

    const sent = results.filter((r) => r.status === 'fulfilled').length;
    return res.status(200).json({ sent, total: subscriptions.length });
  } catch (error: unknown) {
    console.error('[push/send] Error sending push:', error instanceof Error ? error.message : error);
    return res.status(500).json({ error: 'Failed to send push notifications' });
  }
}
