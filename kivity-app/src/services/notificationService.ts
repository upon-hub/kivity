import { Activity } from '../types/activity';
import { logger } from '../utils/logger';
import { getUserProfile, updateUserProfile } from './userService';

export interface QuietHours {
  enabled: boolean;
  startTime: string;
  endTime: string;
  days: string[];
}

export interface NotificationPreferences {
  emailNotifications: boolean;
  pushNotifications: boolean;
  reminderTiming: number;
  conflictAlerts: boolean;
  weeklyDigest: boolean;
  mobileCalendarIntegration: boolean;
  autoDownloadICS: boolean;
  showCalendarActions: boolean;
  quietHours: QuietHours;
  notificationSounds: boolean;
  vibration: boolean;
  badgeCount: boolean;
}

export interface ConflictDetection {
  id?: string;
  userId: string;
  conflictingActivities: any[];
  detectedAt: string;
  resolved: boolean;
  resolution?: string;
}

export interface SmartReminder {
  id?: string;
  userId: string;
  activityId: string;
  activityTitle: string;
  childName: string;
  reminderTime: string;
  type: string;
  status: string;
  message: string;
}

// --- Preferences (persisted via Supabase user profile) ---

export const getNotificationPreferences = async (userId: string): Promise<NotificationPreferences> => {
  const defaults: NotificationPreferences = {
    emailNotifications: true,
    pushNotifications: false,
    reminderTiming: 30,
    conflictAlerts: true,
    weeklyDigest: true,
    mobileCalendarIntegration: true,
    autoDownloadICS: false,
    showCalendarActions: true,
    quietHours: { enabled: false, startTime: '22:00', endTime: '08:00', days: [] },
    notificationSounds: true,
    vibration: true,
    badgeCount: true
  };

  try {
    const profile = await getUserProfile(userId);
    if (profile && profile.preferences) {
      return { ...defaults, ...(profile.preferences as any) };
    }
    return defaults;
  } catch (error) {
    logger.error('Error getting notification preferences', error);
    return defaults;
  }
};

export const updateNotificationPreferences = async (userId: string, preferences: Partial<NotificationPreferences>): Promise<void> => {
  try {
    const current = await getNotificationPreferences(userId);
    const updated = { ...current, ...preferences };
    await updateUserProfile(userId, { preferences: updated as any });
  } catch (error) {
    logger.error('Error updating notification preferences', error);
    throw error;
  }
};

// --- Browser push notifications (client-side, no backend needed) ---

export const requestNotificationPermission = async (): Promise<boolean> => {
  if (typeof window === 'undefined' || !window.Notification) {
    logger.warn('Notifications not supported in this environment');
    return false;
  }

  if (window.Notification.permission === 'granted') return true;
  if (window.Notification.permission === 'denied') return false;

  try {
    const permission = await window.Notification.requestPermission();
    if (permission === 'granted') {
      logger.info('Notification permission granted');
      // In a full implementation, here we would also get a push token (FCM/APNS)
      // and send it to the backend `api.post('/notifications/token', { token })`
      return true;
    }
  } catch (error) {
    logger.error('Error requesting notification permission', error);
  }

  return false;
};

export const scheduleActivityReminder = (activity: Activity, childName: string, minutesBefore: number = 30): void => {
  // Client-side local notification scheduling logic
  // Works well for PWA/tab-open scenarios. A service worker would be needed for true background push.
  if (typeof window === 'undefined' || !window.Notification || window.Notification.permission !== 'granted') {
    return;
  }

  const activityDateTime = new Date(`${activity.date}T${activity.startTime}`);
  const reminderTime = new Date(activityDateTime.getTime() - minutesBefore * 60 * 1000);
  const now = new Date();

  // If reminder time is in the future but within the next 24 hours
  if (reminderTime > now && (reminderTime.getTime() - now.getTime() < 24 * 60 * 60 * 1000)) {
    const timeUntilReminder = reminderTime.getTime() - now.getTime();

    // Store timer ID to potentially clear it if activity changes/deletes (simplified here)
    setTimeout(() => {
      try {
        const notification = new window.Notification(`Upcoming Activity: ${activity.title}`, {
          body: `${childName}'s ${activity.title} starts in ${minutesBefore} minutes.`,
          icon: '/logo.png', // Assuming public/logo.png exists
          badge: '/logo.png',
          tag: `activity-${activity.id}`,
          requireInteraction: true
        });

        notification.onclick = function (event) {
          event.preventDefault(); // prevent the browser from focusing the Notification's tab
          window.focus();
          // Optionally navigate to activity details
          notification.close();
        };
      } catch (err) {
        logger.error('Failed to show notification', err);
      }
    }, timeUntilReminder);
  }
};

// --- Stubs for features requiring a backend server ---
// These are planned features. They return safe empty values so callers don't break.

export const getPendingReminders = async (_userId: string): Promise<SmartReminder[]> => {
  return [];
};

export const getUnresolvedConflicts = async (_userId: string): Promise<ConflictDetection[]> => {
  return [];
};

export const resolveConflict = async (_conflictId: string, _resolution: string): Promise<void> => {
  // No-op: backend not yet implemented
};

export const markReminderAsSent = async (_reminderId: string): Promise<void> => {
  // No-op: backend not yet implemented
};

export const detectSchedulingConflicts = async (_userId: string, _activities: Activity[]): Promise<ConflictDetection[]> => {
  return [];
};

export const getNotificationHistory = async (_userId: string): Promise<any[]> => {
  return [];
};

export const getNotificationStats = async (_userId: string): Promise<{ total: number; unread: number }> => {
  return { total: 0, unread: 0 };
};

export const clearOldNotificationLogs = async (): Promise<void> => {
  // No-op: backend not yet implemented
};

export const downloadCalendarFile = async (_userId: string): Promise<void> => {
  throw new Error('Calendar download requires a backend server. Not yet implemented.');
};

export const createMobileCalendarShareUrl = async (_userId: string): Promise<string> => {
  throw new Error('Calendar share URL requires a backend server. Not yet implemented.');
};

export const createSmartReminders = async (_userId: string): Promise<void> => {
  // No-op: backend not yet implemented
};
