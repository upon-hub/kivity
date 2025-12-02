import { useMemo } from 'react';
import { Activity as FirestoreActivity } from '../types/activity';
import { Child } from '../types/child';

type Activity = FirestoreActivity & {
  childName: string;
  childColor: string;
};

export const useActivityFilters = (activities: FirestoreActivity[], children: Child[] = []) => {
  // Convert Firestore activities to UI activities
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

  // Get upcoming activities (next 14 days excluding today)
  const getUpcomingActivities = useMemo(() => {
    return (activities: Activity[]) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayString = today.toISOString().split('T')[0];

      const twoWeeksOut = new Date(today);
      twoWeeksOut.setDate(twoWeeksOut.getDate() + 14);
      const twoWeeksString = twoWeeksOut.toISOString().split('T')[0];

      const upcomingList: Activity[] = [];

      activities.forEach((activity: Activity) => {
        // Use string comparison to avoid timezone issues
        const activityDateString = activity.date.split('T')[0];

        if (!activity.isRecurring) {
          // Compare as strings: YYYY-MM-DD format sorts correctly
          if (activityDateString > todayString && activityDateString <= twoWeeksString) {
            upcomingList.push(activity);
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

          if (recurrence.pattern === 'daily') {
            upcomingList.push(activity); // Will have occurrences in the next 14 days
          } else if (recurrence.pattern === 'weekly' && Array.isArray(recurrence.days)) {
            const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

            // Check each day in the next 14 days
            for (let i = 1; i <= 14; i++) {
              const checkDate = new Date(today);
              checkDate.setDate(checkDate.getDate() + i);
              const dayName = daysOfWeek[checkDate.getDay()].toLowerCase();

              if (recurrence.days.some((day: string) => day.toLowerCase() === dayName)) {
                upcomingList.push(activity);
                break; // Found at least one occurrence
              }
            }
          } else if (recurrence.pattern === 'monthly') {
            // Check if the monthly date falls within next 14 days
            const originalDate = new Date(activity.date);
            for (let i = 1; i <= 14; i++) {
              const checkDate = new Date(today);
              checkDate.setDate(checkDate.getDate() + i);
              if (originalDate.getDate() === checkDate.getDate()) {
                upcomingList.push(activity);
                break;
              }
            }
          }
        }
      });

      // Sort by date
      return upcomingList.sort((a, b) => {
        const dateA = a.date.split('T')[0];
        const dateB = b.date.split('T')[0];
        return dateA.localeCompare(dateB);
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

      console.log('🔍 [getActivityStats] Debug Info:');
      console.log('  Total activities:', activities.length);
      console.log('  Week range:', startWeekString, 'to', endWeekString);
      console.log('  Today:', formatDate(today));

      // Count activities this week (regardless of status - count all scheduled)
      let thisWeekCount = 0;
      let totalHoursThisWeek = 0;
      const childActivityCount: { [key: string]: number } = {};

      const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

      activities.forEach((activity, index) => {
        console.log(`  Activity ${index + 1}:`, {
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
          // Parse recurrence if it's a string (Firestore might store it as JSON string)
          let recurrence = activity.recurrence;
          if (typeof recurrence === 'string') {
            try {
              recurrence = JSON.parse(recurrence);
            } catch (error) {
              console.error('Error parsing recurrence:', error);
              return; // Skip this activity
            }
          }

          // Ensure we have a valid recurrence object
          if (!recurrence || typeof recurrence !== 'object') {
            console.log('    → Invalid recurrence object');
            return; // Skip this activity
          }

          console.log('    → Parsed recurrence:', recurrence);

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

        console.log(`    → shouldCount: ${shouldCountActivity}, occurrences: ${occurrencesThisWeek}`);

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

      console.log('📊 [getActivityStats] Results:');
      console.log('  thisWeekCount:', thisWeekCount);
      console.log('  totalHoursThisWeek:', totalHoursThisWeek);
      console.log('  childActivityCount:', childActivityCount);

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