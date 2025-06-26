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

export interface NotificationPreferences {
  emailNotifications: boolean;
  pushNotifications: boolean;
  reminderTiming: number; // minutes before activity
  conflictAlerts: boolean;
  weeklyDigest: boolean;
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
  status: 'pending' | 'sent' | 'dismissed';
  message: string;
  createdAt: string;
  sentAt?: string;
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

/**
 * Get user's notification preferences
 */
export const getNotificationPreferences = async (userId: string): Promise<NotificationPreferences> => {
  try {
    const prefsDoc = await getDoc(doc(db, PREFERENCES_COLLECTION, userId));
    if (prefsDoc.exists()) {
      return prefsDoc.data() as NotificationPreferences;
    }
    
    // Return default preferences
    const defaultPrefs: NotificationPreferences = {
      emailNotifications: true,
      pushNotifications: false,
      reminderTiming: 30, // 30 minutes before
      conflictAlerts: true,
      weeklyDigest: true
    };
    
    // Save default preferences
    await setDoc(doc(db, PREFERENCES_COLLECTION, userId), defaultPrefs);
    return defaultPrefs;
  } catch (error) {
    console.error('Error getting notification preferences:', error);
    throw error;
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
      ...doc.data()
    } as SmartReminder));
  } catch (error) {
    console.error('Error getting pending reminders:', error);
    throw error;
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
      ...doc.data()
    } as ConflictDetection));
  } catch (error) {
    console.error('Error getting unresolved conflicts:', error);
    throw error;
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
  if (!('Notification' in window)) {
    console.log('This browser does not support notifications');
    return false;
  }

  if (Notification.permission === 'granted') {
    return true;
  }

  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }

  return false;
};

/**
 * Show browser notification
 */
export const showBrowserNotification = (title: string, options?: NotificationOptions): void => {
  if (Notification.permission === 'granted') {
    new Notification(title, {
      icon: '/logo.png',
      badge: '/logo.png',
      ...options
    });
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
            { action: 'dismiss', title: 'Dismiss' }
          ]
        }
      );
    }, timeUntilReminder);
  }
}; 