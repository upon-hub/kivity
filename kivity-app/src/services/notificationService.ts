import { 
  db, 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  getDocs, 
  getDoc, 
  setDoc,
  query, 
  where, 
  orderBy, 
  limit,
  serverTimestamp,
  Timestamp
} from '../config/firebase';
import { Activity } from '../types/activity';
import { Child } from '../types/child';

export interface QuietHours {
  enabled: boolean;
  startTime: string; // HH:MM format (e.g., "22:00")
  endTime: string; // HH:MM format (e.g., "08:00")
  days: string[]; // ['monday', 'tuesday', etc.] - empty array means all days
}

export interface NotificationPreferences {
  emailNotifications: boolean;
  pushNotifications: boolean;
  reminderTiming: number; // minutes before activity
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

export interface SmartReminder {
  id?: string;
  userId: string;
  activityId: string;
  activityTitle: string;
  childName: string;
  reminderTime: string; // ISO string
  activityTime: string; // ISO string
  type: 'upcoming' | 'conflict' | 'weekly_digest';
  status: 'pending' | 'sent' | 'dismissed' | 'failed' | 'suppressed';
  message: string;
  createdAt: string;
  sentAt?: string;
  deliveryChannel?: 'email' | 'push' | 'both';
  failureReason?: string;
  suppressedReason?: string; // e.g., "quiet hours"
}

export interface NotificationLog {
  id?: string;
  userId: string;
  type: 'email' | 'push' | 'sms';
  title: string;
  message: string;
  recipient: string;
  status: 'sent' | 'failed' | 'suppressed';
  sentAt: string;
  deliveryTime?: string;
  failureReason?: string;
  activityId?: string;
  metadata?: Record<string, any>;
}

export interface ConflictDetection {
  id?: string;
  userId: string;
  conflictingActivities: {
    activityId: string;
    title: string;
    childName: string;
    startTime: string;
    endTime: string;
    date: string;
  }[];
  detectedAt: string;
  resolved: boolean;
  resolution?: string;
}

const REMINDERS_COLLECTION = 'smartReminders';
const CONFLICTS_COLLECTION = 'activityConflicts';
const PREFERENCES_COLLECTION = 'notificationPreferences';
const NOTIFICATION_LOGS_COLLECTION = 'notificationLogs';

/**
 * Get user's notification preferences
 */
export const getNotificationPreferences = async (userId: string): Promise<NotificationPreferences> => {
  try {
    // Default preferences for fallback
    const defaultPrefs: NotificationPreferences = {
      emailNotifications: true,
      pushNotifications: false,
      reminderTiming: 30, // 30 minutes before
      conflictAlerts: true,
      weeklyDigest: true,
      mobileCalendarIntegration: true,
      autoDownloadICS: false,
      showCalendarActions: true,
      quietHours: {
        enabled: false,
        startTime: '22:00',
        endTime: '08:00',
        days: [] // All days by default
      },
      notificationSounds: true,
      vibration: true,
      badgeCount: true
    };

    const prefsDoc = await getDoc(doc(db, PREFERENCES_COLLECTION, userId));
    
    if (prefsDoc.exists()) {
      const userData = prefsDoc.data();
      
      // Merge existing data with defaults to handle missing properties
      const mergedPrefs: NotificationPreferences = {
        emailNotifications: userData.emailNotifications ?? defaultPrefs.emailNotifications,
        pushNotifications: userData.pushNotifications ?? defaultPrefs.pushNotifications,
        reminderTiming: userData.reminderTiming ?? defaultPrefs.reminderTiming,
        conflictAlerts: userData.conflictAlerts ?? defaultPrefs.conflictAlerts,
        weeklyDigest: userData.weeklyDigest ?? defaultPrefs.weeklyDigest,
        mobileCalendarIntegration: userData.mobileCalendarIntegration ?? defaultPrefs.mobileCalendarIntegration,
        autoDownloadICS: userData.autoDownloadICS ?? defaultPrefs.autoDownloadICS,
        showCalendarActions: userData.showCalendarActions ?? defaultPrefs.showCalendarActions,
        quietHours: userData.quietHours ?? defaultPrefs.quietHours,
        notificationSounds: userData.notificationSounds ?? defaultPrefs.notificationSounds,
        vibration: userData.vibration ?? defaultPrefs.vibration,
        badgeCount: userData.badgeCount ?? defaultPrefs.badgeCount
      };
      
      // Update preferences with missing fields if any were added
      const hasNewFields = Object.keys(defaultPrefs).some(key => !(key in userData));
      if (hasNewFields) {
        await setDoc(doc(db, PREFERENCES_COLLECTION, userId), mergedPrefs);
      }
      
      return mergedPrefs;
    }
    
    // Save default preferences for new users
    await setDoc(doc(db, PREFERENCES_COLLECTION, userId), defaultPrefs);
    return defaultPrefs;
  } catch (error) {
    console.error('Error getting notification preferences:', error);
    
    // Return default preferences if database is unavailable
    return {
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
    };
  }
};

/**
 * Update user's notification preferences
 */
export const updateNotificationPreferences = async (
  userId: string, 
  preferences: Partial<NotificationPreferences>
): Promise<void> => {
  try {
    const prefsRef = doc(db, PREFERENCES_COLLECTION, userId);
    await updateDoc(prefsRef, {
      ...preferences,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error('Error updating notification preferences:', error);
    throw error;
  }
};

/**
 * Create smart reminders for an activity
 */
export const createSmartReminders = async (
  userId: string,
  activity: Activity,
  childName: string
): Promise<void> => {
  try {
    const preferences = await getNotificationPreferences(userId);
    
    if (!preferences.emailNotifications && !preferences.pushNotifications) {
      return; // User has disabled all notifications
    }

    const activityDateTime = new Date(`${activity.date}T${activity.startTime}`);
    const reminderTime = new Date(activityDateTime.getTime() - (preferences.reminderTiming * 60 * 1000));
    
    // Don't create reminders for past activities
    if (reminderTime < new Date()) {
      return;
    }

    const reminder: Omit<SmartReminder, 'id'> = {
      userId,
      activityId: activity.id || '',
      activityTitle: activity.title,
      childName,
      reminderTime: reminderTime.toISOString(),
      activityTime: activityDateTime.toISOString(),
      type: 'upcoming',
      status: 'pending',
      message: `Reminder: ${activity.title} for ${childName} starts in ${preferences.reminderTiming} minutes at ${activity.startTime}`,
      createdAt: new Date().toISOString()
    };

    await addDoc(collection(db, REMINDERS_COLLECTION), reminder);
    console.log('Smart reminder created for activity:', activity.title);
  } catch (error) {
    console.error('Error creating smart reminders:', error);
    throw error;
  }
};

/**
 * Detect scheduling conflicts
 */
export const detectSchedulingConflicts = async (
  userId: string,
  activities: Activity[]
): Promise<ConflictDetection[]> => {
  try {
    const conflicts: ConflictDetection[] = [];
    
    // Group activities by date
    const activitiesByDate = activities.reduce((acc, activity) => {
      if (!acc[activity.date]) {
        acc[activity.date] = [];
      }
      acc[activity.date].push(activity);
      return acc;
    }, {} as Record<string, Activity[]>);

    // Check for conflicts within each date
    Object.entries(activitiesByDate).forEach(([date, dayActivities]) => {
      for (let i = 0; i < dayActivities.length; i++) {
        for (let j = i + 1; j < dayActivities.length; j++) {
          const activity1 = dayActivities[i];
          const activity2 = dayActivities[j];
          
          // Check if activities overlap in time
          const start1 = new Date(`${date}T${activity1.startTime}`);
          const end1 = new Date(`${date}T${activity1.endTime}`);
          const start2 = new Date(`${date}T${activity2.startTime}`);
          const end2 = new Date(`${date}T${activity2.endTime}`);
          
          const hasOverlap = (start1 < end2 && start2 < end1);
          
          if (hasOverlap) {
            // Check if they involve the same child
            const sameChild = activity1.childId === activity2.childId || 
                            (activity1.children && activity2.children && 
                             activity1.children.some(child => activity2.children?.includes(child)));
            
            if (sameChild) {
              const conflict: ConflictDetection = {
                userId,
                conflictingActivities: [
                  {
                    activityId: activity1.id || '',
                    title: activity1.title,
                    childName: activity1.childName || '',
                    startTime: activity1.startTime,
                    endTime: activity1.endTime,
                    date: activity1.date
                  },
                  {
                    activityId: activity2.id || '',
                    title: activity2.title,
                    childName: activity2.childName || '',
                    startTime: activity2.startTime,
                    endTime: activity2.endTime,
                    date: activity2.date
                  }
                ],
                detectedAt: new Date().toISOString(),
                resolved: false
              };
              
              conflicts.push(conflict);
            }
          }
        }
      }
    });

    // Save conflicts to database
    for (const conflict of conflicts) {
      await addDoc(collection(db, CONFLICTS_COLLECTION), conflict);
    }

    return conflicts;
  } catch (error) {
    console.error('Error detecting scheduling conflicts:', error);
    throw error;
  }
};

/**
 * Get pending reminders for a user
 */
export const getPendingReminders = async (userId: string): Promise<SmartReminder[]> => {
  try {
    const q = query(
      collection(db, REMINDERS_COLLECTION),
      where('userId', '==', userId),
      where('status', '==', 'pending'),
      orderBy('reminderTime', 'asc')
    );
    
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data() as any
    } as SmartReminder));
  } catch (error) {
    console.error('Error getting pending reminders:', error);
    // Return empty array on error to prevent dashboard crashes
    return [];
  }
};

/**
 * Get unresolved conflicts for a user
 */
export const getUnresolvedConflicts = async (userId: string): Promise<ConflictDetection[]> => {
  try {
    const q = query(
      collection(db, CONFLICTS_COLLECTION),
      where('userId', '==', userId),
      where('resolved', '==', false),
      orderBy('detectedAt', 'desc')
    );
    
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data() as any
    } as ConflictDetection));
  } catch (error) {
    console.error('Error getting unresolved conflicts:', error);
    // Return empty array on error to prevent dashboard crashes
    return [];
  }
};

/**
 * Mark a reminder as sent
 */
export const markReminderAsSent = async (reminderId: string): Promise<void> => {
  try {
    await updateDoc(doc(db, REMINDERS_COLLECTION, reminderId), {
      status: 'sent',
      sentAt: serverTimestamp()
    });
  } catch (error) {
    console.error('Error marking reminder as sent:', error);
    throw error;
  }
};

/**
 * Resolve a conflict
 */
export const resolveConflict = async (conflictId: string, resolution: string): Promise<void> => {
  try {
    await updateDoc(doc(db, CONFLICTS_COLLECTION, conflictId), {
      resolved: true,
      resolution,
      resolvedAt: serverTimestamp()
    });
  } catch (error) {
    console.error('Error resolving conflict:', error);
    throw error;
  }
};

/**
 * Request browser notification permission
 */
export const requestNotificationPermission = async (): Promise<boolean> => {
  console.log('🔔 Requesting notification permission...');
  
  // Safari/iOS compatibility check
  if (typeof window === 'undefined') {
    console.log('❌ Window not available (server-side rendering)');
    return false;
  }

  if (!window.Notification || typeof window.Notification !== 'function') {
    console.log('❌ This browser does not support notifications or Notification API is not available');
    return false;
  }

  try {
    console.log('🔔 Current permission status:', window.Notification.permission);
    
    if (window.Notification.permission === 'granted') {
      console.log('✅ Notification permission already granted');
      return true;
    }

    if (window.Notification.permission === 'denied') {
      console.log('❌ Notification permission previously denied');
      return false;
    }

    console.log('🔔 Requesting permission from user...');
    
    // Use modern async/await approach, but also handle older callback style for Safari
    let permission: NotificationPermission;
    
    if (window.Notification.requestPermission.length === 0) {
      // Modern browsers - returns a Promise
      permission = await window.Notification.requestPermission();
    } else {
      // Older Safari - uses callback
      permission = await new Promise((resolve) => {
        window.Notification.requestPermission((result: NotificationPermission) => {
          resolve(result);
        });
      });
    }
    
    console.log('🔔 Permission result:', permission);
    
    if (permission === 'granted') {
      console.log('✅ Notification permission granted!');
      
      // Test notification to ensure it works
      try {
        new window.Notification('Kivity Notifications Enabled', {
          body: 'You will now receive reminders for upcoming activities!',
          icon: '/logo.png',
          badge: '/logo.png',
          silent: true,
          tag: 'kivity-permission-test'
        });
        console.log('✅ Test notification sent successfully');
      } catch (testError) {
        console.log('⚠️ Test notification failed, but permission granted:', testError);
      }
      
      return true;
    } else {
      console.log('❌ Notification permission denied');
      return false;
    }
  } catch (error) {
    console.error('❌ Error requesting notification permission:', error);
    return false;
  }
};

/**
 * Show browser notification
 */
export const showBrowserNotification = (title: string, options?: NotificationOptions): void => {
  // Safari/iOS compatibility check
  if (typeof window === 'undefined') {
    console.log('Window not available (server-side rendering)');
    return;
  }

  if (!window.Notification || typeof window.Notification !== 'function') {
    console.log('Notification API not available, skipping browser notification');
    return;
  }

  try {
    if (window.Notification.permission === 'granted') {
      new window.Notification(title, {
        icon: '/logo.png',
        badge: '/logo.png',
        ...options
      });
    } else {
      console.log('Notification permission not granted, skipping browser notification');
    }
  } catch (error) {
    console.log('Error showing browser notification:', error);
  }
};

/**
 * Schedule browser notification for upcoming activities
 */
export const scheduleActivityReminder = (activity: Activity, childName: string, minutesBefore: number = 30): void => {
  const activityDateTime = new Date(`${activity.date}T${activity.startTime}`);
  const reminderTime = new Date(activityDateTime.getTime() - (minutesBefore * 60 * 1000));
  const now = new Date();
  
  if (reminderTime > now) {
    const timeUntilReminder = reminderTime.getTime() - now.getTime();
    
    setTimeout(() => {
      showBrowserNotification(
        `Upcoming Activity: ${activity.title}`,
        {
          body: `${childName}'s ${activity.title} starts in ${minutesBefore} minutes at ${activity.startTime}`,
          tag: `activity-${activity.id}`,
          requireInteraction: true,
          actions: [
            { action: 'view', title: 'View Details' },
            { action: 'dismiss', title: 'Dismiss' },
            { action: 'add-to-calendar', title: 'Add to Calendar' }
          ]
        }
      );
    }, timeUntilReminder);
  }
};

/**
 * Generate calendar download link for mobile devices
 */
export const generateCalendarDownloadLink = (activity: Activity, childName: string): string => {
  const startDateTime = new Date(`${activity.date}T${activity.startTime}`);
  const endDateTime = new Date(`${activity.date}T${activity.endTime}`);
  
  // Format dates for ICS format (YYYYMMDDTHHMMSSZ)
  const formatICSDate = (date: Date): string => {
    return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  };
  
  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kivity App//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:kivity-${activity.id}@kivity.app`,
    `DTSTART:${formatICSDate(startDateTime)}`,
    `DTEND:${formatICSDate(endDateTime)}`,
    `DTSTAMP:${formatICSDate(new Date())}`,
    `SUMMARY:${activity.title} - ${childName}`,
    `DESCRIPTION:Child: ${childName}${activity.location ? `\nLocation: ${activity.location}` : ''}${activity.notes ? `\nNotes: ${activity.notes}` : ''}\n\nCreated by Kivity App`,
    activity.location ? `LOCATION:${activity.location}` : '',
    'STATUS:CONFIRMED',
    'TRANSP:OPAQUE',
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Reminder',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ].filter(line => line.length > 0).join('\r\n');
  
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  return URL.createObjectURL(blob);
};

/**
 * Download ICS file for mobile calendar import
 */
export const downloadCalendarFile = (activity: Activity, childName: string): void => {
  const downloadLink = generateCalendarDownloadLink(activity, childName);
  const link = document.createElement('a');
  link.href = downloadLink;
  link.download = `${activity.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${activity.date}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(downloadLink);
};

/**
 * Create mobile-friendly calendar share URL
 */
export const createMobileCalendarShareUrl = (activity: Activity, childName: string): string => {
  const startDateTime = new Date(`${activity.date}T${activity.startTime}`);
  const endDateTime = new Date(`${activity.date}T${activity.endTime}`);
  
  // Format for Google Calendar URL
  const formatGoogleDate = (date: Date): string => {
    return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  };
  
  const googleCalendarUrl = new URL('https://calendar.google.com/calendar/render');
  googleCalendarUrl.searchParams.set('action', 'TEMPLATE');
  googleCalendarUrl.searchParams.set('text', `${activity.title} - ${childName}`);
  googleCalendarUrl.searchParams.set('dates', `${formatGoogleDate(startDateTime)}/${formatGoogleDate(endDateTime)}`);
  googleCalendarUrl.searchParams.set('details', `Child: ${childName}${activity.location ? `\nLocation: ${activity.location}` : ''}${activity.notes ? `\nNotes: ${activity.notes}` : ''}\n\nCreated by Kivity App`);
  if (activity.location) {
    googleCalendarUrl.searchParams.set('location', activity.location);
  }
  
  return googleCalendarUrl.toString();
};

/**
 * Show mobile-optimized notification with calendar actions
 */
export const showMobileOptimizedNotification = (activity: Activity, childName: string, minutesBefore: number = 30): void => {
  if (typeof window === 'undefined' || !window.Notification) {
    return;
  }

  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

  if (window.Notification.permission === 'granted') {
    const notification = new window.Notification(
      `📅 ${activity.title}`,
      {
        body: `${childName}'s activity starts in ${minutesBefore} minutes at ${activity.startTime}`,
        icon: '/logo.png',
        badge: '/logo.png',
        tag: `activity-${activity.id}`,
        requireInteraction: true,
        data: {
          activityId: activity.id,
          childName,
          calendarUrl: createMobileCalendarShareUrl(activity, childName)
        },
        actions: isMobile ? [
          { action: 'view', title: '👀 View' },
          { action: 'calendar', title: '📅 Add to Calendar' }
        ] : [
          { action: 'view', title: 'View Details' },
          { action: 'calendar', title: 'Add to Calendar' },
          { action: 'dismiss', title: 'Dismiss' }
        ]
      }
    );

    notification.onclick = () => {
      window.focus();
      window.location.href = '/calendar';
      notification.close();
    };
  }
};

/**
 * Check if current time is within quiet hours
 */
export const isWithinQuietHours = (quietHours: QuietHours): boolean => {
  if (!quietHours.enabled) {
    return false;
  }

  const now = new Date();
  const currentDay = now.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
  const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

  // Check if quiet hours apply to today
  if (quietHours.days.length > 0 && !quietHours.days.includes(currentDay)) {
    return false;
  }

  const [startHour, startMin] = quietHours.startTime.split(':').map(Number);
  const [endHour, endMin] = quietHours.endTime.split(':').map(Number);
  const [currentHour, currentMin] = currentTime.split(':').map(Number);

  const startMinutes = startHour * 60 + startMin;
  const endMinutes = endHour * 60 + endMin;
  const currentMinutes = currentHour * 60 + currentMin;

  // Handle overnight quiet hours (e.g., 22:00 to 08:00)
  if (startMinutes > endMinutes) {
    return currentMinutes >= startMinutes || currentMinutes < endMinutes;
  }

  return currentMinutes >= startMinutes && currentMinutes < endMinutes;
};

/**
 * Log notification event
 */
export const logNotification = async (log: Omit<NotificationLog, 'id'>): Promise<void> => {
  try {
    await addDoc(collection(db, NOTIFICATION_LOGS_COLLECTION), {
      ...log,
      sentAt: log.sentAt || new Date().toISOString()
    });
  } catch (error) {
    console.error('Error logging notification:', error);
    // Don't throw - logging failures shouldn't block notifications
  }
};

/**
 * Get notification history for a user
 */
export const getNotificationHistory = async (
  userId: string,
  limitCount: number = 50
): Promise<NotificationLog[]> => {
  try {
    const q = query(
      collection(db, NOTIFICATION_LOGS_COLLECTION),
      where('userId', '==', userId),
      orderBy('sentAt', 'desc'),
      limit(limitCount)
    );

    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data() as any
    } as NotificationLog));
  } catch (error) {
    console.error('Error getting notification history:', error);
    return [];
  }
};

/**
 * Get notification statistics
 */
export const getNotificationStats = async (userId: string): Promise<{
  totalSent: number;
  totalFailed: number;
  totalSuppressed: number;
  byType: Record<string, number>;
  recentActivity: NotificationLog[];
}> => {
  try {
    const logs = await getNotificationHistory(userId, 100);

    const stats = {
      totalSent: logs.filter(l => l.status === 'sent').length,
      totalFailed: logs.filter(l => l.status === 'failed').length,
      totalSuppressed: logs.filter(l => l.status === 'suppressed').length,
      byType: logs.reduce((acc, log) => {
        acc[log.type] = (acc[log.type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
      recentActivity: logs.slice(0, 10)
    };

    return stats;
  } catch (error) {
    console.error('Error getting notification stats:', error);
    return {
      totalSent: 0,
      totalFailed: 0,
      totalSuppressed: 0,
      byType: {},
      recentActivity: []
    };
  }
};

/**
 * Clear old notification logs (keep last 90 days)
 */
export const clearOldNotificationLogs = async (userId: string): Promise<number> => {
  try {
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

    const q = query(
      collection(db, NOTIFICATION_LOGS_COLLECTION),
      where('userId', '==', userId),
      where('sentAt', '<', ninetyDaysAgo.toISOString())
    );

    const snapshot = await getDocs(q);
    let deletedCount = 0;

    for (const docSnapshot of snapshot.docs) {
      await deleteDoc(doc(db, NOTIFICATION_LOGS_COLLECTION, docSnapshot.id));
      deletedCount++;
    }

    return deletedCount;
  } catch (error) {
    console.error('Error clearing old notification logs:', error);
    return 0;
  }
}; 