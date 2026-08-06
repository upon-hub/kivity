/**
 * Consolidated push endpoint — handles all /api/push/* routes to stay within
 * Vercel Hobby plan's 12-function limit.
 *
 * Routes (matched on the [action] path segment):
 *   GET|POST /api/push/cron       → reminder delivery (Vercel Cron or external)
 *   POST     /api/push/send       → send push to authenticated user
 *   POST     /api/push/subscribe  → register a push subscription
 *   POST     /api/push/test       → send test push to authenticated user
 */

import webpush from 'web-push';
import { createClient } from '@supabase/supabase-js';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sendEmail } from '../_lib/email';

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

interface PushSubscription {
  endpoint: string;
  p256dh: string;
  auth: string;
}

interface NotificationPreferences {
  pushNotifications?: boolean;
  emailNotifications?: boolean;
  reminderTiming?: number;
  quietHours?: { enabled?: boolean; startTime?: string; endTime?: string };
}

const DEFAULT_REMINDER_TIMING = 30;
const CRON_TOLERANCE_MINUTES = 15;
const DEFAULT_TZ = process.env.KIVITY_DEFAULT_TZ || 'Pacific/Auckland';

function localNow(timeZone: string): { dateISO: string; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(new Date());
  const get = (t: string): string => parts.find((p) => p.type === t)?.value || '';
  let hour = parseInt(get('hour'), 10);
  if (hour === 24) hour = 0;
  return { dateISO: `${get('year')}-${get('month')}-${get('day')}`, minutes: hour * 60 + parseInt(get('minute'), 10) };
}

function isInQuietHours(prefs: NotificationPreferences, nowMinutes: number): boolean {
  const qh = prefs.quietHours;
  if (!qh?.enabled || !qh.startTime || !qh.endTime) return false;
  const [startH, startM] = qh.startTime.split(':').map(Number);
  const [endH, endM] = qh.endTime.split(':').map(Number);
  const startMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;
  if (startMinutes <= endMinutes) return nowMinutes >= startMinutes && nowMinutes < endMinutes;
  return nowMinutes >= startMinutes || nowMinutes < endMinutes;
}

function getMinutesUntilStart(startTime: string, nowMinutes: number): number | null {
  const [hours, minutes] = startTime.split(':').map(Number);
  if (isNaN(hours) || isNaN(minutes)) return null;
  return hours * 60 + minutes - nowMinutes;
}

function buildReminderEmailHtml(activityTitle: string, minutesUntil: number): string {
  const when = minutesUntil <= 60
    ? `${Math.round(minutesUntil)} minutes`
    : `${Math.round(minutesUntil / 60)} hour${minutesUntil >= 120 ? 's' : ''}`;
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #06B6D4;">Activity Reminder</h2>
      <p><strong>${activityTitle}</strong> starts in <strong>${when}</strong>.</p>
      <p><a href="https://kivity.app/activities" style="color: #06B6D4;">View in Kivity</a></p>
      <hr style="border: none; border-top: 1px solid #eee;" />
      <p style="color: #888; font-size: 12px;">Sent by Kivity — your family activity manager.</p>
    </div>
  `;
}

function getEnv() {
  return {
    supabaseUrl: process.env.REACT_APP_SUPABASE_URL || process.env.VITE_SUPABASE_URL,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    anonKey: process.env.REACT_APP_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY,
    vapidPublic: process.env.VAPID_PUBLIC_KEY,
    vapidPrivate: process.env.VAPID_PRIVATE_KEY,
    vapidEmail: process.env.VAPID_EMAIL,
  };
}

// ---------------------------------------------------------------------------
// GET|POST /api/push/cron
// ---------------------------------------------------------------------------

async function handleCron(req: VercelRequest, res: VercelResponse): Promise<void> {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = req.headers.authorization || '';
    if (authHeader !== `Bearer ${cronSecret}`) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
  }

  const { supabaseUrl, serviceRoleKey, vapidPublic, vapidPrivate, vapidEmail } = getEnv();
  if (!supabaseUrl || !serviceRoleKey) {
    res.status(200).json({ sent: 0, skipped: 0, message: 'Supabase not configured' });
    return;
  }

  const pushConfigured = !!(vapidPublic && vapidPrivate);
  if (pushConfigured) {
    webpush.setVapidDetails(`mailto:${vapidEmail || 'admin@kivity.app'}`, vapidPublic!, vapidPrivate!);
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);
  const { dateISO: today, minutes: nowMinutes } = localNow(DEFAULT_TZ);

  try {
    const { data: activities, error: activitiesError } = await supabaseAdmin
      .from('Activity')
      .select('id, title, date, startTime, parentId')
      .eq('date', today)
      .neq('status', 'cancelled')
      .not('startTime', 'is', null);

    if (activitiesError) throw activitiesError;
    if (!activities || activities.length === 0) {
      res.status(200).json({ pushSent: 0, emailSent: 0, skipped: 0, message: 'No activities today' });
      return;
    }

    let totalPushSent = 0, totalEmailSent = 0, totalSkipped = 0;
    const expiredEndpoints: string[] = [];

    for (const activity of activities) {
      const minutesUntil = getMinutesUntilStart(activity.startTime, nowMinutes);
      if (minutesUntil === null) continue;

      const userId: string = activity.parentId;
      if (!userId) continue;

      const { data: userRow } = await supabaseAdmin
        .from('User').select('email, preferences').eq('id', userId).single();

      const prefs: NotificationPreferences = (userRow?.preferences as NotificationPreferences) ?? {};
      const reminderTiming = prefs.reminderTiming ?? DEFAULT_REMINDER_TIMING;
      const delta = minutesUntil - reminderTiming;
      if (delta < -CRON_TOLERANCE_MINUTES || delta > CRON_TOLERANCE_MINUTES) continue;
      if (isInQuietHours(prefs, nowMinutes)) { totalSkipped++; continue; }

      if (pushConfigured && prefs.pushNotifications !== false) {
        const { data: subscriptions } = await supabaseAdmin
          .from('push_subscriptions').select('endpoint, p256dh, auth').eq('user_id', userId);

        if (subscriptions && subscriptions.length > 0) {
          const payload = JSON.stringify({
            title: `Reminder: ${activity.title}`,
            body: `Starting in ${Math.round(minutesUntil)} minutes`,
            url: '/activities',
          });
          const results = await Promise.allSettled(
            subscriptions.map((sub: PushSubscription) =>
              webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload)
            )
          );
          results.forEach((result, idx) => {
            if (result.status === 'fulfilled') {
              totalPushSent++;
            } else {
              const err = result.reason as { statusCode?: number };
              if (err?.statusCode === 410 || err?.statusCode === 404) expiredEndpoints.push(subscriptions[idx].endpoint);
            }
          });
        } else {
          totalSkipped++;
        }
      }

      if (prefs.emailNotifications !== false && userRow?.email) {
        try {
          await sendEmail(userRow.email, `Reminder: ${activity.title}`, buildReminderEmailHtml(activity.title, minutesUntil));
          totalEmailSent++;
        } catch (emailErr: unknown) {
          console.error(`[push/cron] Email failed for ${activity.id}:`, emailErr instanceof Error ? emailErr.message : emailErr);
        }
      }
    }

    if (expiredEndpoints.length > 0) {
      await supabaseAdmin.from('push_subscriptions').delete().in('endpoint', expiredEndpoints);
    }

    res.status(200).json({ pushSent: totalPushSent, emailSent: totalEmailSent, skipped: totalSkipped, expired: expiredEndpoints.length });
  } catch (error: unknown) {
    console.error('[push/cron] Error:', error instanceof Error ? error.message : error);
    res.status(500).json({ error: 'Cron job failed', detail: error instanceof Error ? error.message : 'Unknown error' });
  }
}

// ---------------------------------------------------------------------------
// POST /api/push/send
// ---------------------------------------------------------------------------

async function handleSend(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed' }); return; }

  const { supabaseUrl, anonKey, serviceRoleKey, vapidPublic, vapidPrivate, vapidEmail } = getEnv();
  if (!supabaseUrl || !anonKey || !serviceRoleKey || !vapidPublic || !vapidPrivate) {
    res.status(500).json({ error: 'Server configuration missing' }); return;
  }

  webpush.setVapidDetails(`mailto:${vapidEmail || 'admin@kivity.app'}`, vapidPublic, vapidPrivate);

  const { userId, title, body, url = '/' } = req.body;
  if (!userId || !title) { res.status(400).json({ error: 'Missing required fields: userId, title' }); return; }

  const token = (req.headers.authorization || '').replace('Bearer ', '').trim();
  if (!token) { res.status(401).json({ error: 'Missing authorization token' }); return; }

  const supabaseAnon = createClient(supabaseUrl, anonKey, { auth: { persistSession: false } });
  const { data: { user }, error: authError } = await supabaseAnon.auth.getUser(token);
  if (authError || !user || user.id !== userId) { res.status(401).json({ error: 'Unauthorized' }); return; }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

  try {
    const { data: subscriptions, error } = await supabaseAdmin
      .from('push_subscriptions').select('endpoint, p256dh, auth').eq('user_id', userId);

    if (error) throw error;
    if (!subscriptions || subscriptions.length === 0) {
      res.status(200).json({ sent: 0, message: 'No push subscriptions found for user' }); return;
    }

    const payload = JSON.stringify({ title, body, url });
    const results = await Promise.allSettled(
      subscriptions.map(async (sub: PushSubscription) => {
        await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload);
      })
    );

    const expiredEndpoints: string[] = [];
    results.forEach((result, idx) => {
      if (result.status === 'rejected') {
        const err = result.reason as { statusCode?: number };
        if (err?.statusCode === 410 || err?.statusCode === 404) expiredEndpoints.push(subscriptions[idx].endpoint);
      }
    });
    if (expiredEndpoints.length > 0) {
      await supabaseAdmin.from('push_subscriptions').delete().in('endpoint', expiredEndpoints);
    }

    res.status(200).json({ sent: results.filter((r) => r.status === 'fulfilled').length, total: subscriptions.length });
  } catch (error: unknown) {
    console.error('[push/send] Error:', error instanceof Error ? error.message : error);
    res.status(500).json({ error: 'Failed to send push notifications' });
  }
}

// ---------------------------------------------------------------------------
// POST /api/push/subscribe
// ---------------------------------------------------------------------------

async function handleSubscribe(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed' }); return; }

  const { supabaseUrl, serviceRoleKey, anonKey } = getEnv();
  if (!supabaseUrl || !serviceRoleKey || !anonKey) { res.status(500).json({ error: 'Server configuration missing' }); return; }

  const { userId, endpoint, keys } = req.body;
  if (!userId || !endpoint || !keys?.p256dh || !keys?.auth) {
    res.status(400).json({ error: 'Missing required fields: userId, endpoint, keys.p256dh, keys.auth' }); return;
  }

  const token = (req.headers.authorization || '').replace('Bearer ', '').trim();
  if (!token) { res.status(401).json({ error: 'Missing authorization token' }); return; }

  const supabaseAnon = createClient(supabaseUrl, anonKey, { auth: { persistSession: false } });
  const { data: { user }, error: authError } = await supabaseAnon.auth.getUser(token);
  if (authError || !user || user.id !== userId) { res.status(401).json({ error: 'Unauthorized' }); return; }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

  try {
    const { error } = await supabaseAdmin.from('push_subscriptions').upsert(
      { user_id: userId, endpoint, p256dh: keys.p256dh, auth: keys.auth, updated_at: new Date().toISOString() },
      { onConflict: 'endpoint' }
    );
    if (error) throw error;
    res.status(200).json({ success: true });
  } catch (error: unknown) {
    console.error('[push/subscribe] Error:', error instanceof Error ? error.message : error);
    res.status(500).json({ error: 'Failed to save subscription' });
  }
}

// ---------------------------------------------------------------------------
// POST /api/push/test
// ---------------------------------------------------------------------------

async function handleTest(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed' }); return; }

  const { supabaseUrl, anonKey, serviceRoleKey, vapidPublic, vapidPrivate, vapidEmail } = getEnv();
  if (!supabaseUrl || !anonKey || !serviceRoleKey || !vapidPublic || !vapidPrivate) {
    res.status(503).json({ error: 'Push notifications not configured on server' }); return;
  }

  const { userId } = req.body;
  if (!userId) { res.status(400).json({ error: 'Missing userId' }); return; }

  const token = (req.headers.authorization || '').replace('Bearer ', '').trim();
  if (!token) { res.status(401).json({ error: 'Missing authorization token' }); return; }

  const supabaseAnon = createClient(supabaseUrl, anonKey, { auth: { persistSession: false } });
  const { data: { user }, error: authError } = await supabaseAnon.auth.getUser(token);
  if (authError || !user || user.id !== userId) { res.status(401).json({ error: 'Unauthorized' }); return; }

  webpush.setVapidDetails(`mailto:${vapidEmail || 'admin@kivity.app'}`, vapidPublic, vapidPrivate);

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);
  const { data: subscriptions, error } = await supabaseAdmin
    .from('push_subscriptions').select('endpoint, p256dh, auth').eq('user_id', userId);

  if (error) { res.status(500).json({ error: 'Database error' }); return; }
  if (!subscriptions || subscriptions.length === 0) {
    res.status(404).json({ error: 'No push subscriptions found — enable push notifications first' }); return;
  }

  const payload = JSON.stringify({
    title: 'Kivity notifications are working!',
    body: 'You will receive reminders before your activities.',
    url: '/notification-settings',
  });

  const results = await Promise.allSettled(
    subscriptions.map((sub: PushSubscription) =>
      webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload)
    )
  );

  const expiredEndpoints: string[] = [];
  results.forEach((result, idx) => {
    if (result.status === 'rejected') {
      const err = result.reason as { statusCode?: number };
      if (err?.statusCode === 410 || err?.statusCode === 404) expiredEndpoints.push(subscriptions[idx].endpoint);
    }
  });
  if (expiredEndpoints.length > 0) {
    await supabaseAdmin.from('push_subscriptions').delete().in('endpoint', expiredEndpoints);
  }

  const sent = results.filter((r) => r.status === 'fulfilled').length;
  if (sent === 0) {
    res.status(500).json({ error: 'Failed to deliver test notification — subscription may have expired' }); return;
  }
  res.status(200).json({ sent });
}

// ---------------------------------------------------------------------------
// Main router
// ---------------------------------------------------------------------------

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  const raw = Array.isArray(req.query.action) ? req.query.action[0] : req.query.action;
  const action = (raw || '').trim();

  switch (action) {
    case 'cron':      return handleCron(req, res);
    case 'send':      return handleSend(req, res);
    case 'subscribe': return handleSubscribe(req, res);
    case 'test':      return handleTest(req, res);
    default:
      res.status(404).json({ error: `Unknown action: ${action}` });
  }
}
