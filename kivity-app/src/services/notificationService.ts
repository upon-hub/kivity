import api from './api';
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

const ENDPOINT = '/notifications';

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

export const getPendingReminders = async (userId: string): Promise<SmartReminder[]> => {
  try {
    const response = await api.get(`${ENDPOINT}/reminders/${userId}?status=pending`);
    return response.data;
  } catch (error) {
    logger.error('Error getting pending reminders', error);
    return [];
  }
};

export const getUnresolvedConflicts = async (userId: string): Promise<ConflictDetection[]> => {
  try {
    const response = await api.get(`${ENDPOINT}/conflicts/${userId}?resolved=false`);
    return response.data;
  } catch (error) {
    logger.error('Error getting unresolved conflicts', error);
    return [];
  }
};

export const resolveConflict = async (conflictId: string, resolution: string): Promise<void> => {
  try {
    await api.post(`${ENDPOINT}/conflicts/${conflictId}/resolve`, { resolution });
  } catch (error) {
    logger.error('Error resolving conflict', error);
    throw error;
  }
};

export const markReminderAsSent = async (reminderId: string): Promise<void> => {
  try {
    await api.post(`${ENDPOINT}/reminders/${reminderId}/sent`);
  } catch (error) {
    logger.error('Error marking reminder as sent:', error);
    throw error;
  }
};

export const requestNotificationPermission = async (): Promise<boolean> => {
  if (typeof window === 'undefined' || !window.Notification) return false;

  if (window.Notification.permission === 'granted') return true;
  if (window.Notification.permission === 'denied') return false;

  const permission = await window.Notification.requestPermission();
  return permission === 'granted';
};

export const scheduleActivityReminder = (activity: Activity, childName: string, minutesBefore: number = 30): void => {
  // Client-side local notification scheduling logic remains
  // This is purely browser-side and doesn't necessarily need the backend API
  // unless we want to persist the schedule.
  // For now, keeping the lightweight browser implementation.
  const activityDateTime = new Date(`${activity.date}T${activity.startTime}`);
  const reminderTime = new Date(activityDateTime.getTime() - (minutesBefore * 60 * 1000));
  const now = new Date();

  if (reminderTime > now) {
    const timeUntilReminder = reminderTime.getTime() - now.getTime();
    setTimeout(() => {
      if (window.Notification && window.Notification.permission === 'granted') {
        new window.Notification(`Upcoming Activity: ${activity.title}`, {
          body: `${childName}'s ${activity.title} starts in ${minutesBefore} minutes.`,
          icon: '/logo.png'
        });
      }
    }, timeUntilReminder);
  }
};

export const detectSchedulingConflicts = async (userId: string, activities: Activity[]): Promise<ConflictDetection[]> => {
  // Simplified stub - this logic should ideally move to backend
  // But for immediate compatibility, we can keep using a simplified local version 
  // or rely on the backend to push conflicts.
  // For this refactor, let's assume the backend 'detects' them async
  // and we just fetch them.
  // However, if the UI relies on immediate detection (e.g. before save), 
  // we might need a specific 'check-conflict' endpoint.
  try {
    const response = await api.post(`${ENDPOINT}/detect-conflicts`, { userId, activities });
    return response.data;
  } catch (error) {
    logger.error('Conflict detection failed', error);
    return [];
  }
};

export const getNotificationHistory = async (userId: string): Promise<any[]> => {
  try {
    const response = await api.get(`${ENDPOINT}/history/${userId}`);
    return response.data;
  } catch (error) {
    logger.error('Error fetching notification history', error);
    return [];
  }
};

export const getNotificationStats = async (userId: string): Promise<any> => {
  try {
    const response = await api.get(`${ENDPOINT}/stats/${userId}`);
    return response.data;
  } catch (error) {
    logger.error('Error fetching notification stats', error);
    return { total: 0, unread: 0 };
  }
};

export const clearOldNotificationLogs = async (): Promise<void> => {
  // Stub for cleaning up old logs locally or on server
  try {
    await api.delete(`${ENDPOINT}/logs/cleanup`);
  } catch (error) {
    // logs are low priority
    console.warn('Failed to clear old logs', error);
  }
};

export const downloadCalendarFile = async (userId: string): Promise<void> => {
  try {
    const response = await api.get(`${ENDPOINT}/calendar/${userId}/download`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'kivity-calendar.ics');
    document.body.appendChild(link);
    link.click();
    link.remove();
  } catch (error) {
    logger.error('Error downloading calendar', error);
    throw error;
  }
};

export const createMobileCalendarShareUrl = async (userId: string): Promise<string> => {
  try {
    const response = await api.post(`${ENDPOINT}/calendar/${userId}/share`);
    return response.data.url;
  } catch (error) {
    logger.error('Error creating share URL', error);
    throw error; // Let UI handle it
  }
};

export const createSmartReminders = async (userId: string): Promise<void> => {
  try {
    await api.post(`${ENDPOINT}/reminders/${userId}/smart-generate`);
  } catch (error) {
    logger.error('Error generating smart reminders', error);
    // Do not throw, just log
  }
};