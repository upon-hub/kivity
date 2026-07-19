/**
 * Vercel Cron Function — Push + Email Reminder Delivery
 *
 * Schedule: configured in vercel.json
 * - Vercel Hobby: once daily (0 22 * * * = 10 AM NZST / 11 AM NZDST)
 * - Vercel Pro: every 5 minutes ("star-slash-5 * * * *" cron syntax)
 * - External cron (recommended for Hobby): set up cron-job.org to call this endpoint
 *   every 5–30 minutes: POST https://kivity.app/api/push/cron
 *   with header: Authorization: Bearer <CRON_SECRET>
 *
 * Logic:
 * 1. Query all non-cancelled activities for today with a startTime set
 * 2. For each activity, compute minutesUntilStart
 * 3. Look up the activity owner's notification preferences (reminderTiming, quietHours)
 * 4. If minutesUntilStart falls within ±CRON_TOLERANCE_MINUTES of their reminderTiming, send reminder
 * 5. Deliver via push notification (if subscribed) and/or email (if opted in)
 * 6. Clean up expired push subscriptions (410/404 responses)
 *
 * CRON_TOLERANCE_MINUTES is set to 15 to support cron intervals up to 30 minutes.
 * For 5-minute cron intervals (Vercel Pro), you can reduce this to 3-5.
 */

import webpush from 'web-push';
import { createClient } from '@supabase/supabase-js';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sendEmail } from '../_lib/email';

const DEFAULT_REMINDER_TIMING = 30; // minutes before activity
const CRON_TOLERANCE_MINUTES = 15;  // ±15 min window — supports cron intervals up to 30 min

// Activities store wall-clock times with no timezone. Vercel functions run in UTC, so
// all "today"/"now" comparisons must happen in the users' timezone, not the server's.
const DEFAULT_TZ = process.env.KIVITY_DEFAULT_TZ || 'Pacific/Auckland';

/** Current date ('YYYY-MM-DD') and minutes-since-midnight in the given IANA timezone. */
function localNow(timeZone: string): { dateISO: string; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());
  const get = (t: string): string => parts.find((p) => p.type === t)?.value || '';
  let hour = parseInt(get('hour'), 10);
  if (hour === 24) hour = 0;
  return {
    dateISO: `${get('year')}-${get('month')}-${get('day')}`,
    minutes: hour * 60 + parseInt(get('minute'), 10),
  };
}

interface PushSubscription {
  endpoint: string;
  p256dh: string;
  auth: string;
}

interface NotificationPreferences {
  pushNotifications?: boolean;
  emailNotifications?: boolean;
  reminderTiming?: number;
  quietHours?: {
    enabled?: boolean;
    startTime?: string;
    endTime?: string;
  };
}

function isInQuietHours(prefs: NotificationPreferences, nowMinutes: number): boolean {
  const qh = prefs.quietHours;
  if (!qh?.enabled || !qh.startTime || !qh.endTime) return false;

  const [startH, startM] = qh.startTime.split(':').map(Number);
  const [endH, endM] = qh.endTime.split(':').map(Number);
  const startMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;

  if (startMinutes <= endMinutes) {
    return nowMinutes >= startMinutes && nowMinutes < endMinutes;
  } else {
    // Overnight quiet window e.g. 22:00–08:00
    return nowMinutes >= startMinutes || nowMinutes < endMinutes;
  }
}

/**
 * Minutes until an activity starts. The activity query is already restricted to today's
 * local date, so this is a same-day wall-clock difference in the users' timezone.
 */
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

  if (!REACT_APP_SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(200).json({ sent: 0, skipped: 0, message: 'Supabase not configured' });
  }

  const pushConfigured = !!(VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY);
  if (pushConfigured) {
    webpush.setVapidDetails(
      `mailto:${VAPID_EMAIL || 'admin@kivity.app'}`,
      VAPID_PUBLIC_KEY!,
      VAPID_PRIVATE_KEY!
    );
  }

  const supabaseAdmin = createClient(REACT_APP_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  const { dateISO: today, minutes: nowMinutes } = localNow(DEFAULT_TZ);

  try {
    // 1. Get today's non-cancelled activities with a startTime
    const { data: activities, error: activitiesError } = await supabaseAdmin
      .from('Activity')
      .select('id, title, date, startTime, parentId')
      .eq('date', today)
      .neq('status', 'cancelled')
      .not('startTime', 'is', null);

    if (activitiesError) throw activitiesError;
    if (!activities || activities.length === 0) {
      return res.status(200).json({ pushSent: 0, emailSent: 0, skipped: 0, message: 'No activities today' });
    }

    let totalPushSent = 0;
    let totalEmailSent = 0;
    let totalSkipped = 0;
    const expiredEndpoints: string[] = [];

    for (const activity of activities) {
      const minutesUntil = getMinutesUntilStart(activity.startTime, nowMinutes);
      if (minutesUntil === null) continue;

      const userId: string = activity.parentId;
      if (!userId) continue;

      // 2. Load user preferences and email
      const { data: userRow } = await supabaseAdmin
        .from('User')
        .select('email, preferences')
        .eq('id', userId)
        .single();

      const prefs: NotificationPreferences = (userRow?.preferences as NotificationPreferences) ?? {};
      const reminderTiming = prefs.reminderTiming ?? DEFAULT_REMINDER_TIMING;

      // 3. Check if this activity falls in the ±CRON_TOLERANCE_MINUTES window
      const delta = minutesUntil - reminderTiming;
      if (delta < -CRON_TOLERANCE_MINUTES || delta > CRON_TOLERANCE_MINUTES) {
        continue;
      }

      // 4. Respect quiet hours
      if (isInQuietHours(prefs, nowMinutes)) {
        totalSkipped++;
        continue;
      }

      // 5. Send push notification
      if (pushConfigured && prefs.pushNotifications !== false) {
        const { data: subscriptions } = await supabaseAdmin
          .from('push_subscriptions')
          .select('endpoint, p256dh, auth')
          .eq('user_id', userId);

        if (subscriptions && subscriptions.length > 0) {
          const payload = JSON.stringify({
            title: `Reminder: ${activity.title}`,
            body: `Starting in ${Math.round(minutesUntil)} minutes`,
            url: '/activities',
          });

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
              totalPushSent++;
            } else {
              const err = result.reason as { statusCode?: number };
              if (err?.statusCode === 410 || err?.statusCode === 404) {
                expiredEndpoints.push(subscriptions[idx].endpoint);
              }
            }
          });
        } else {
          totalSkipped++;
        }
      }

      // 6. Send email reminder
      if (prefs.emailNotifications !== false && userRow?.email) {
        try {
          await sendEmail(
            userRow.email,
            `Reminder: ${activity.title}`,
            buildReminderEmailHtml(activity.title, minutesUntil)
          );
          totalEmailSent++;
        } catch (emailErr: unknown) {
          const msg = emailErr instanceof Error ? emailErr.message : 'Unknown error';
          console.error(`[push/cron] Email reminder failed for activity ${activity.id}: ${msg}`);
        }
      }
    }

    // 7. Clean up expired push subscriptions
    if (expiredEndpoints.length > 0) {
      await supabaseAdmin
        .from('push_subscriptions')
        .delete()
        .in('endpoint', expiredEndpoints);
    }

    return res.status(200).json({
      pushSent: totalPushSent,
      emailSent: totalEmailSent,
      skipped: totalSkipped,
      expired: expiredEndpoints.length,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[push/cron] Error:', message);
    return res.status(500).json({ error: 'Cron job failed', detail: message });
  }
}
