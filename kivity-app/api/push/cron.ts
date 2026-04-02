/**
 * Vercel Cron Function — Web Push Reminder Delivery
 *
 * Schedule: every 5 minutes (configured in vercel.json)
 * Secured via CRON_SECRET env var (Vercel sets Authorization header automatically).
 *
 * Logic:
 * 1. Query all non-cancelled activities for today with a startTime set
 * 2. For each activity, compute minutesUntilStart
 * 3. Look up the activity owner's notification preferences (reminderTiming, quietHours)
 * 4. If minutesUntilStart falls within ±3 minutes of their reminderTiming, send a push
 * 5. Clean up expired push subscriptions (410/404 responses)
 */

import webpush from 'web-push';
import { createClient } from '@supabase/supabase-js';
import type { VercelRequest, VercelResponse } from '@vercel/node';

const DEFAULT_REMINDER_TIMING = 30; // minutes before activity
const CRON_TOLERANCE_MINUTES = 3;   // ±3 min window — ensures one fire per cron cycle

interface PushSubscription {
  endpoint: string;
  p256dh: string;
  auth: string;
}

interface NotificationPreferences {
  pushNotifications?: boolean;
  reminderTiming?: number;
  quietHours?: {
    enabled?: boolean;
    startTime?: string;
    endTime?: string;
  };
}

function isInQuietHours(prefs: NotificationPreferences): boolean {
  const qh = prefs.quietHours;
  if (!qh?.enabled || !qh.startTime || !qh.endTime) return false;

  const now = new Date();
  const [startH, startM] = qh.startTime.split(':').map(Number);
  const [endH, endM] = qh.endTime.split(':').map(Number);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const startMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;

  if (startMinutes <= endMinutes) {
    // Same-day quiet window e.g. 14:00–16:00
    return nowMinutes >= startMinutes && nowMinutes < endMinutes;
  } else {
    // Overnight quiet window e.g. 22:00–08:00
    return nowMinutes >= startMinutes || nowMinutes < endMinutes;
  }
}

function getMinutesUntilStart(activityDate: string, startTime: string): number | null {
  try {
    const [hours, minutes] = startTime.split(':').map(Number);
    const activityStart = new Date(`${activityDate}T00:00:00`);
    activityStart.setHours(hours, minutes, 0, 0);
    const diff = (activityStart.getTime() - Date.now()) / 60000;
    return diff;
  } catch {
    return null;
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Vercel cron jobs send Authorization: Bearer <CRON_SECRET>
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = req.headers.authorization || '';
    if (authHeader !== `Bearer ${cronSecret}`) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
  }

  const {
    REACT_APP_SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY,
    VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY,
    VAPID_EMAIL,
  } = process.env;

  if (!REACT_APP_SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    // Not configured yet — silently succeed so cron doesn't alert on every run before setup
    return res.status(200).json({ sent: 0, skipped: 0, message: 'Push not configured' });
  }

  webpush.setVapidDetails(
    `mailto:${VAPID_EMAIL || 'admin@kivity.app'}`,
    VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY
  );

  const supabaseAdmin = createClient(REACT_APP_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  const today = new Date().toISOString().slice(0, 10);

  try {
    // 1. Get today's non-cancelled activities with a startTime
    const { data: activities, error: activitiesError } = await supabaseAdmin
      .from('activities')
      .select('id, title, date, startTime, parentId')
      .eq('date', today)
      .neq('status', 'cancelled')
      .not('startTime', 'is', null);

    if (activitiesError) throw activitiesError;
    if (!activities || activities.length === 0) {
      return res.status(200).json({ sent: 0, skipped: 0, message: 'No activities today' });
    }

    let totalSent = 0;
    let totalSkipped = 0;
    const expiredEndpoints: string[] = [];

    // 2. For each activity, check if it falls in this cron cycle's reminder window
    for (const activity of activities) {
      const minutesUntil = getMinutesUntilStart(activity.date, activity.startTime);
      if (minutesUntil === null) continue;

      const userId: string = activity.parentId;
      if (!userId) continue;

      // 3. Load user preferences
      const { data: userRow } = await supabaseAdmin
        .from('User')
        .select('preferences')
        .eq('id', userId)
        .single();

      const prefs: NotificationPreferences = (userRow?.preferences as NotificationPreferences) ?? {};
      const pushEnabled = prefs.pushNotifications !== false; // default true if not set
      const reminderTiming = prefs.reminderTiming ?? DEFAULT_REMINDER_TIMING;

      if (!pushEnabled) {
        totalSkipped++;
        continue;
      }

      // 4. Check if this activity falls in the ±CRON_TOLERANCE_MINUTES window
      const delta = minutesUntil - reminderTiming;
      if (delta < -CRON_TOLERANCE_MINUTES || delta > CRON_TOLERANCE_MINUTES) {
        continue;
      }

      // 5. Respect quiet hours
      if (isInQuietHours(prefs)) {
        totalSkipped++;
        continue;
      }

      // 6. Get push subscriptions for this user
      const { data: subscriptions } = await supabaseAdmin
        .from('push_subscriptions')
        .select('endpoint, p256dh, auth')
        .eq('user_id', userId);

      if (!subscriptions || subscriptions.length === 0) {
        totalSkipped++;
        continue;
      }

      const payload = JSON.stringify({
        title: `Reminder: ${activity.title}`,
        body: `Starting in ${Math.round(minutesUntil)} minutes`,
        url: '/activities',
      });

      // 7. Send to all subscriptions for this user
      const results = await Promise.allSettled(
        subscriptions.map((sub: PushSubscription) =>
          webpush.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
            payload
          )
        )
      );

      results.forEach((result, idx) => {
        if (result.status === 'fulfilled') {
          totalSent++;
        } else {
          const err = result.reason as { statusCode?: number };
          if (err?.statusCode === 410 || err?.statusCode === 404) {
            expiredEndpoints.push(subscriptions[idx].endpoint);
          }
        }
      });
    }

    // 8. Clean up expired subscriptions
    if (expiredEndpoints.length > 0) {
      await supabaseAdmin
        .from('push_subscriptions')
        .delete()
        .in('endpoint', expiredEndpoints);
    }

    return res.status(200).json({
      sent: totalSent,
      skipped: totalSkipped,
      expired: expiredEndpoints.length,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[push/cron] Error:', message);
    return res.status(500).json({ error: 'Cron job failed', detail: message });
  }
}
