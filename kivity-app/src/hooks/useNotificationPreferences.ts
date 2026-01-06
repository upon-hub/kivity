import { useState, useEffect, useCallback } from 'react';
import {
  getNotificationPreferences,
  updateNotificationPreferences,
  requestNotificationPermission,
  showMobileOptimizedNotification,
  downloadCalendarFile,
  type NotificationPreferences
} from '../services/notificationService';
import { Activity } from '../types/activity';
import { Child } from '../types/child';

interface UseNotificationPreferencesReturn {
  preferences: NotificationPreferences;
  loading: boolean;
  saving: boolean;
  error: string | null;
  updatePreference: (key: keyof NotificationPreferences, value: any) => Promise<void>;
  requestBrowserPermission: () => Promise<boolean>;
  showActivityNotification: (activity: Activity, childName: string, minutesBefore?: number) => void;
  exportToMobileCalendar: (activity: Activity, child: Child) => void;
  canShowNotifications: boolean;
  isMobileDevice: boolean;
}

export const useNotificationPreferences = (userId: string | undefined): UseNotificationPreferencesReturn => {
  const [preferences, setPreferences] = useState<NotificationPreferences>({
    emailNotifications: true,
    pushNotifications: false,
    reminderTiming: 30,
    conflictAlerts: true,
    weeklyDigest: true,
    mobileCalendarIntegration: true,
    autoDownloadICS: false,
    showCalendarActions: true,
    quietHours: {
      enabled: false,
      startTime: '22:00',
      endTime: '08:00',
      days: []
    },
    notificationSounds: true,
    vibration: true,
    badgeCount: true
  });
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Detect mobile device
  const isMobileDevice = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  
  // Check if browser notifications are available and granted
  const canShowNotifications = typeof window !== 'undefined' && 
    window.Notification && 
    window.Notification.permission === 'granted';

  // Load preferences on mount
  useEffect(() => {
    const loadPreferences = async () => {
      if (!userId) {
        setLoading(false);
        return;
      }
      
      try {
        setLoading(true);
        setError(null);
        const userPrefs = await getNotificationPreferences(userId);
        setPreferences(userPrefs);
      } catch (err) {
        console.error('Error loading notification preferences:', err);
        setError('Failed to load notification settings');
      } finally {
        setLoading(false);
      }
    };

    loadPreferences();
  }, [userId]);

  const updatePreference = useCallback(async (key: keyof NotificationPreferences, value: any) => {
    if (!userId) return;

    try {
      setSaving(true);
      setError(null);
      
      const updatedPreferences = { ...preferences, [key]: value };
      setPreferences(updatedPreferences);
      
      await updateNotificationPreferences(userId, { [key]: value });
    } catch (err) {
      console.error('Error updating preferences:', err);
      setError('Failed to update settings');
      // Revert the change
      setPreferences(prev => ({ ...prev, [key]: !value }));
    } finally {
      setSaving(false);
    }
  }, [userId, preferences]);

  const requestBrowserPermission = useCallback(async (): Promise<boolean> => {
    try {
      const granted = await requestNotificationPermission();
      
      if (granted && userId) {
        await updatePreference('pushNotifications', true);
      }
      
      return granted;
    } catch (err) {
      console.error('Error requesting notification permission:', err);
      setError('Failed to enable browser notifications');
      return false;
    }
  }, [userId, updatePreference]);

  const showActivityNotification = useCallback((
    activity: Activity, 
    childName: string, 
    minutesBefore: number = preferences.reminderTiming
  ) => {
    if (!preferences.pushNotifications || !canShowNotifications) {
      return;
    }

    if (preferences.showCalendarActions && isMobileDevice) {
      showMobileOptimizedNotification(activity, childName, minutesBefore);
    } else {
      // Show standard notification
      if (window.Notification && window.Notification.permission === 'granted') {
        new window.Notification(
          `📅 ${activity.title}`,
          {
            body: `${childName}'s activity starts in ${minutesBefore} minutes at ${activity.startTime}`,
            icon: '/logo.png',
            badge: '/logo.png',
            tag: `activity-${activity.id}`,
            requireInteraction: true
          }
        );
      }
    }
  }, [preferences.pushNotifications, preferences.reminderTiming, preferences.showCalendarActions, canShowNotifications, isMobileDevice]);

  const exportToMobileCalendar = useCallback((activity: Activity, child: Child) => {
    if (!preferences.mobileCalendarIntegration) {
      return;
    }

    if (preferences.autoDownloadICS) {
      // Automatically download ICS file
      downloadCalendarFile(activity, child.name);
    } else {
      // Show manual export options (handled by MobileCalendarExport component)
      console.log('Manual export options should be shown');
    }
  }, [preferences.mobileCalendarIntegration, preferences.autoDownloadICS]);

  return {
    preferences,
    loading,
    saving,
    error,
    updatePreference,
    requestBrowserPermission,
    showActivityNotification,
    exportToMobileCalendar,
    canShowNotifications,
    isMobileDevice
  };
};