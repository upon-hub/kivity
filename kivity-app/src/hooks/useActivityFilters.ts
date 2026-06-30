import { useMemo } from 'react';
import { Activity as BaseActivity } from '../types/activity';
import { Child } from '../types/child';
import { logger } from '../utils/logger';

type Activity = BaseActivity & {
  childName: string;
  childColor: string;
};

export const useActivityFilters = (activities: BaseActivity[], children: Child[] = []) => {
  // Convert database activities to UI activities
  const uiActivities = useMemo((): Activity[] => {
    return activities.map(activity => {
      // Find child data by matching childId or children array
      let childInfo = { name: 'Unknown', colorCode: '#2196f3' };

      if (activity.childId) {
        const child = children.find(c => c.id === activity.childId);
        if (child) {
          childInfo = { name: child.name, colorCode: child.colorCode || '#2196f3' };
        }
      } else if (activity.children && activity.children.length > 0) {
        // For multi-child activities, use the first child's info
        const child = children.find(c => c.id && activity.children!.includes(c.id));
        if (child) {
          childInfo = { name: child.name, colorCode: child.colorCode || '#2196f3' };
        }
        // If multiple children, append count
        if (activity.children.length > 1) {
          childInfo.name += ` (+${activity.children.length - 1})`;
        }
      }

      return {
        ...activity,
        childName: childInfo.name,
        childColor: childInfo.colorCode
      };
    });
  }, [activities, children]);

  // Get only today's activities
  const getTodayActivities = useMemo(() => {
    return (activities: Activity[]) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayDateString = today.toISOString().split('T')[0];
      
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      return activities.filter((activity: Activity) => {
        const activityDate = new Date(activity.date);
        activityDate.setHours(0, 0, 0, 0);
        
        let matchesToday = false;
        if (!activity.isRecurring) {
          matchesToday = activityDate.getTime() === today.getTime();
        } else if (activity.isRecurring && activity.recurrence) {
          // Parse recurrence if it's a string
          let recurrence = activity.recurrence;
          if (typeof recurrence === 'string') {
            try {
              recurrence = JSON.parse(recurrence);
            } catch (error) {
              return; // Skip this activity
            }
          }

          if (!recurrence || typeof recurrence !== 'object') {
            return; // Skip this activity
          }
          if (recurrence.pattern === 'daily') {
            matchesToday = true;
          } else if (recurrence.pattern === 'weekly' && Array.isArray(recurrence.days)) {
            const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
            const todayDayIndex = today.getDay();
            const todayDayName = daysOfWeek[todayDayIndex].toLowerCase();
            matchesToday = recurrence.days.some((day: string) => day.toLowerCase() === todayDayName);
          } else if (recurrence.pattern === 'monthly') {
            const originalDate = new Date(activity.date);
            matchesToday = originalDate.getDate() === today.getDate();
          }
        }
        
        return matchesToday;
      });
    };
  }, []);

  // Get upcoming activities (next 14 days, including today if activity hasn't passed yet)
  const getUpcomingActivities = useMemo(() => {
    return (activities: Activity[]) => {
      const now = new Date();
      const today = new Date(now);
      today.setHours(0, 0, 0, 0);
      const todayString = today.toISOString().split('T')[0];

      const twoWeeksOut = new Date(today);
      twoWeeksOut.setDate(twoWeeksOut.getDate() + 14);
      twoWeeksOut.setHours(23, 59, 59, 999);
      const twoWeeksString = twoWeeksOut.toISOString().split('T')[0];

      const upcomingList: Activity[] = [];

      logger.debug('[getUpcomingActivities] Filtering activities:', {
        totalActivities: activities.length,
        todayString,
        twoWeeksString,
        currentTime: now.toISOString()
      });

      activities.forEach((activity: Activity) => {
        // Handle date - could be string or Date object
        let activityDateString: string;
        try {
          if (typeof activity.date === 'string') {
            // Handle both 'yyyy-MM-dd' and ISO string formats
            activityDateString = activity.date.split('T')[0];
          } else {
            // If it's a Date object, convert to string
            const dateObj = new Date(activity.date);
            activityDateString = dateObj.toISOString().split('T')[0];
          }
        } catch (error) {
          logger.error('[getUpcomingActivities] Error parsing date:', activity.date, error);
          return; // Skip this activity
        }

        if (!activity.isRecurring) {
          // For non-recurring activities, include if date is today or in the next 14 days
          if (activityDateString >= todayString && activityDateString <= twoWeeksString) {
            // For today's activities, check if time hasn't passed (if startTime exists)
            if (activityDateString === todayString && activity.startTime) {
              try {
                const [startH, startM] = activity.startTime.split(':').map(Number);
                const activityDateTime = new Date(activity.date);
                activityDateTime.setHours(startH, startM, 0, 0);
                
                // Only include if activity hasn't started yet
                if (activityDateTime > now) {
                  logger.debug('[getUpcomingActivities] Including today activity (future time):', activity.title, activity.startTime);
                  upcomingList.push(activity);
                } else {
                  logger.debug('[getUpcomingActivities] Excluding today activity (past time):', activity.title, activity.startTime);
                }
              } catch (error) {
                // If time parsing fails, include it anyway
                logger.warn('[getUpcomingActivities] Error parsing time, including activity:', activity.title);
                upcomingList.push(activity);
              }
            } else {
              // Future activities or today's activities without time
              logger.debug('[getUpcomingActivities] Including activity:', activity.title, activityDateString);
              upcomingList.push(activity);
            }
          }
        } else if (activity.isRecurring && activity.recurrence) {
          // Parse recurrence if it's a string
          let recurrence = activity.recurrence;
          if (typeof recurrence === 'string') {
            try {
              recurrence = JSON.parse(recurrence);
            } catch (error) {
              return; // Skip this activity
            }
          }

          if (!recurrence || typeof recurrence !== 'object') {
            return; // Skip this activity
          }

          const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
          let hasUpcomingOccurrence = false;

          // Check each day from today to 14 days out
          for (let i = 0; i <= 14; i++) {
            const checkDate = new Date(today);
            checkDate.setDate(checkDate.getDate() + i);
            const checkDateString = checkDate.toISOString().split('T')[0];
            const dayName = daysOfWeek[checkDate.getDay()].toLowerCase();

            if (recurrence.pattern === 'daily') {
              // For today, check if time hasn't passed
              if (i === 0 && activity.startTime) {
                const [startH, startM] = activity.startTime.split(':').map(Number);
                const activityDateTime = new Date(checkDate);
                activityDateTime.setHours(startH, startM, 0, 0);
                if (activityDateTime > now) {
                  hasUpcomingOccurrence = true;
                  break;
                }
              } else {
                hasUpcomingOccurrence = true;
                break;
              }
            } else if (recurrence.pattern === 'weekly' && Array.isArray(recurrence.days)) {
              if (recurrence.days.some((day: string) => day.toLowerCase() === dayName)) {
                // For today, check if time hasn't passed
                if (i === 0 && activity.startTime) {
                  const [startH, startM] = activity.startTime.split(':').map(Number);
                  const activityDateTime = new Date(checkDate);
                  activityDateTime.setHours(startH, startM, 0, 0);
                  if (activityDateTime > now) {
                    hasUpcomingOccurrence = true;
                    break;
                  }
                } else {
                  hasUpcomingOccurrence = true;
                  break;
                }
              }
            } else if (recurrence.pattern === 'monthly') {
              const originalDate = new Date(activity.date);
              if (originalDate.getDate() === checkDate.getDate()) {
                // For today, check if time hasn't passed
                if (i === 0 && activity.startTime) {
                  const [startH, startM] = activity.startTime.split(':').map(Number);
                  const activityDateTime = new Date(checkDate);
                  activityDateTime.setHours(startH, startM, 0, 0);
                  if (activityDateTime > now) {
                    hasUpcomingOccurrence = true;
                    break;
                  }
                } else {
                  hasUpcomingOccurrence = true;
                  break;
                }
              }
            }
          }

          if (hasUpcomingOccurrence) {
            upcomingList.push(activity);
          }
        }
      });

      logger.debug('[getUpcomingActivities] Final result:', {
        totalUpcoming: upcomingList.length,
        activities: upcomingList.map(a => ({ title: a.title, date: a.date, startTime: a.startTime }))
      });

      // Sort by date and time
      return upcomingList.sort((a, b) => {
        let dateA: string;
        let dateB: string;
        
        if (typeof a.date === 'string') {
          dateA = a.date.split('T')[0];
        } else {
          dateA = new Date(a.date).toISOString().split('T')[0];
        }
        
        if (typeof b.date === 'string') {
          dateB = b.date.split('T')[0];
        } else {
          dateB = new Date(b.date).toISOString().split('T')[0];
        }
        
        if (dateA !== dateB) {
          return dateA.localeCompare(dateB);
        }
        // If same date, sort by start time
        if (a.startTime && b.startTime) {
          return a.startTime.localeCompare(b.startTime);
        }
        return 0;
      });
    };
  }, []);

  // Get activity statistics for dashboard
  const getActivityStats = useMemo(() => {
    return (activities: Activity[], children: Child[]) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // This week's range (Sun-Sat) using local date
      const startOfWeek = new Date(today);
      startOfWeek.setDate(today.getDate() - today.getDay());
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);

      // Format dates as YYYY-MM-DD for comparison
      const formatDate = (d: Date) => {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      };

      const startWeekString = formatDate(startOfWeek);
      const endWeekString = formatDate(endOfWeek);

      logger.debug('🔍 [getActivityStats] Debug Info:');
      logger.debug('  Total activities:', activities.length);
      logger.debug('  Week range:', startWeekString, 'to', endWeekString);
      logger.debug('  Today:', formatDate(today));

      // Count activities this week (regardless of status - count all scheduled)
      let thisWeekCount = 0;
      let totalHoursThisWeek = 0;
      const childActivityCount: { [key: string]: number } = {};

      const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

      activities.forEach((activity, index) => {
        logger.debug(`  Activity ${index + 1}:`, {
          title: activity.title,
          date: activity.date,
          isRecurring: activity.isRecurring,
          recurrence: activity.recurrence
        });
        const activityDateString = activity.date.split('T')[0];
        let shouldCountActivity = false;
        let occurrencesThisWeek = 0;

        // Check if activity occurs this week
        if (!activity.isRecurring) {
          // Non-recurring: just check if date is in this week
          if (activityDateString >= startWeekString && activityDateString <= endWeekString) {
            shouldCountActivity = true;
            occurrencesThisWeek = 1;
          }
        } else if (activity.isRecurring && activity.recurrence) {
          // Parse recurrence if it's a string (the database might store it as JSON string)
          let recurrence = activity.recurrence;
          if (typeof recurrence === 'string') {
            try {
              recurrence = JSON.parse(recurrence);
            } catch (error) {
              logger.error('Error parsing recurrence:', error);
              return; // Skip this activity
            }
          }

          // Ensure we have a valid recurrence object
          if (!recurrence || typeof recurrence !== 'object') {
            logger.debug('    → Invalid recurrence object');
            return; // Skip this activity
          }

          logger.debug('    → Parsed recurrence:', recurrence);

          if (recurrence.pattern === 'daily') {
            // Daily recurrence: count each day in the week
            shouldCountActivity = true;
            occurrencesThisWeek = 7; // Occurs every day this week
          } else if (recurrence.pattern === 'weekly' && Array.isArray(recurrence.days)) {
            // Weekly recurrence: count how many times it occurs this week
            for (let dayOffset = 0; dayOffset <= 6; dayOffset++) {
              const checkDate = new Date(startOfWeek);
              checkDate.setDate(startOfWeek.getDate() + dayOffset);
              const dayName = daysOfWeek[checkDate.getDay()].toLowerCase();

              if (recurrence.days.some((day: string) => day.toLowerCase() === dayName)) {
                occurrencesThisWeek++;
              }
            }
            if (occurrencesThisWeek > 0) {
              shouldCountActivity = true;
            }
          } else if (recurrence.pattern === 'monthly') {
            // Monthly recurrence: check if the day-of-month falls in this week
            const originalDate = new Date(activity.date);
            const originalDayOfMonth = originalDate.getDate();

            for (let dayOffset = 0; dayOffset <= 6; dayOffset++) {
              const checkDate = new Date(startOfWeek);
              checkDate.setDate(startOfWeek.getDate() + dayOffset);
              if (checkDate.getDate() === originalDayOfMonth) {
                shouldCountActivity = true;
                occurrencesThisWeek = 1;
                break;
              }
            }
          }
        }

        logger.debug(`    → shouldCount: ${shouldCountActivity}, occurrences: ${occurrencesThisWeek}`);

        if (shouldCountActivity) {
          thisWeekCount += occurrencesThisWeek;

          // Calculate hours for each occurrence
          if (activity.startTime && activity.endTime) {
            const [startH, startM] = activity.startTime.split(':').map(Number);
            const [endH, endM] = activity.endTime.split(':').map(Number);
            const hours = (endH + endM / 60) - (startH + startM / 60);
            if (hours > 0) totalHoursThisWeek += (hours * occurrencesThisWeek);
          }

          // Track by child (count each occurrence)
          if (activity.childId) {
            childActivityCount[activity.childId] = (childActivityCount[activity.childId] || 0) + occurrencesThisWeek;
          } else if (activity.children && activity.children.length > 0) {
            activity.children.forEach(childId => {
              childActivityCount[childId] = (childActivityCount[childId] || 0) + occurrencesThisWeek;
            });
          }
        }
      });

      logger.debug('📊 [getActivityStats] Results:');
      logger.debug('  thisWeekCount:', thisWeekCount);
      logger.debug('  totalHoursThisWeek:', totalHoursThisWeek);
      logger.debug('  childActivityCount:', childActivityCount);

      // Find busiest child
      let busiestChild = null;
      let maxActivities = 0;
      Object.entries(childActivityCount).forEach(([childId, count]) => {
        if (count > maxActivities) {
          maxActivities = count;
          const child = children.find(c => c.id === childId);
          if (child) {
            busiestChild = { name: child.name, count, color: child.colorCode || '#06B6D4' };
          }
        }
      });

      return {
        thisWeekCount,
        totalHoursThisWeek: Math.round(totalHoursThisWeek * 10) / 10,
        busiestChild,
        totalChildren: children.length
      };
    };
  }, []);

  return {
    uiActivities,
    getTodayActivities,
    getUpcomingActivities,
    getActivityStats
  };
};