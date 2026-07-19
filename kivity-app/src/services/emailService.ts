import { Activity } from '../types/activity';
import { SmartReminder } from './notificationService';
import { supabase } from '../config/supabase';

async function postEmail(to: string, subject: string, html: string): Promise<void> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    throw new Error('Email send failed: not signed in');
  }
  const response = await fetch('/api/email/send', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ to, subject, html }),
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Email send failed: ${response.status} ${text}`);
  }
}

/**
 * Send an email notification
 */
export const sendEmailNotification = async (
  _userId: string,
  to: string,
  subject: string,
  content: string
): Promise<void> => {
  try {
    await postEmail(to, subject, content);
  } catch (error) {
    console.error('Error sending email notification:', error);
    throw new Error(`Failed to send email: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

/**
 * Send activity reminder email
 */
export const sendActivityReminderEmail = async (
  _userId: string,
  to: string,
  reminder: SmartReminder
): Promise<void> => {
  try {
    const activityDate = new Date(reminder.reminderTime);
    const formattedDate = activityDate.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    const formattedTime = activityDate.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const html = `
      <h2>Activity Reminder: ${reminder.activityTitle}</h2>
      <p><strong>Child:</strong> ${reminder.childName}</p>
      <p><strong>Date:</strong> ${formattedDate}</p>
      <p><strong>Time:</strong> ${formattedTime}</p>
      <p>Don't forget to prepare!</p>
      <hr />
      <p style="color:#888;font-size:12px;">Sent by Kivity — your family activity manager.</p>
    `;

    await postEmail(to, `Activity Reminder: ${reminder.activityTitle}`, html);
  } catch (error) {
    console.error('Error sending activity reminder email:', error);
    throw new Error(`Failed to send activity reminder: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

/**
 * Send schedule conflict alert email
 */
export const sendConflictAlertEmail = async (
  _userId: string,
  to: string,
  activities: Activity[],
  date: string
): Promise<void> => {
  try {
    const conflictDetails = activities
      .map(a => `<li>${a.title} (${a.startTime} – ${a.endTime})</li>`)
      .join('');

    const formattedDate = new Date(date).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const html = `
      <h2>Schedule Conflict Detected</h2>
      <p>The following activities overlap on <strong>${formattedDate}</strong>:</p>
      <ul>${conflictDetails}</ul>
      <p>Please review and resolve the conflict in <a href="https://kivity.app/calendar">your calendar</a>.</p>
      <hr />
      <p style="color:#888;font-size:12px;">Sent by Kivity — your family activity manager.</p>
    `;

    await postEmail(to, 'Schedule Conflict Detected — Kivity', html);
  } catch (error) {
    console.error('Error sending conflict alert email:', error);
    throw new Error(`Failed to send conflict alert: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

/**
 * Send weekly digest email
 */
export const sendWeeklyDigestEmail = async (
  _userId: string,
  to: string,
  activities: Activity[]
): Promise<void> => {
  try {
    const grouped = activities.reduce((acc, activity) => {
      if (!acc[activity.date]) acc[activity.date] = [];
      acc[activity.date].push(activity);
      return acc;
    }, {} as Record<string, Activity[]>);

    const rows = Object.entries(grouped)
      .map(([date, dayActivities]) => {
        const label = new Date(date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
        const items = dayActivities.map(a => `<li>${a.title} @ ${a.startTime}</li>`).join('');
        return `<strong>${label}</strong><ul>${items}</ul>`;
      })
      .join('');

    const html = `
      <h2>Your Weekly Activity Digest</h2>
      ${rows || '<p>No activities this week.</p>'}
      <p><a href="https://kivity.app/calendar">View your full calendar</a></p>
      <hr />
      <p style="color:#888;font-size:12px;">Sent by Kivity — your family activity manager.</p>
    `;

    await postEmail(to, 'Your Weekly Activity Digest — Kivity', html);
  } catch (error) {
    console.error('Error sending weekly digest email:', error);
    throw new Error(`Failed to send weekly digest: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

/**
 * Test email configuration
 */
export const testEmailConfiguration = async (userEmail: string): Promise<boolean> => {
  try {
    await postEmail(
      userEmail,
      'Kivity Email Test',
      '<p>This is a test email to verify your Kivity email notifications are working properly.</p>'
    );
    return true;
  } catch (error) {
    console.error('Email test failed:', error);
    return false;
  }
};

/**
 * Send welcome email to new users
 */
export const sendWelcomeEmail = async (
  _userId: string,
  userEmail: string,
  userName: string
): Promise<void> => {
  try {
    const html = `
      <h2>Welcome to Kivity, ${userName}!</h2>
      <p>We're thrilled to have you on board. Kivity helps you manage your family's activities and coordinate seamlessly with your co-parent.</p>
      <h3>Getting started:</h3>
      <ol>
        <li><a href="https://kivity.app/children">Add your children's profiles</a></li>
        <li><a href="https://kivity.app/activities">Create your first activity</a></li>
        <li><a href="https://kivity.app/co-parent">Invite your co-parent</a> (Family)</li>
      </ol>
      <p>Questions? Reply to this email and we'll help you out.</p>
      <hr />
      <p style="color:#888;font-size:12px;">Sent by Kivity — your family activity manager.</p>
    `;

    await postEmail(userEmail, 'Welcome to Kivity!', html);
  } catch (error) {
    console.error('Error sending welcome email:', error);
    // Don't throw — welcome email failure must not block registration
  }
};
