import { useState, useEffect, useMemo } from 'react';
import { format } from 'date-fns';
import { Activity } from '../../types/activity';
import { Child } from '../../types/child';
import { getAllAccessibleActivities } from '../../services/activityService';
import { getAllAccessibleChildProfiles } from '../../services/childProfileService';
import { getActivityColor } from './CalendarUtils';

interface AuthUser {
  uid: string;
  [key: string]: any;
}

interface UseCalendarDataParams {
  user: AuthUser | null;
  t: (key: string) => string;
  activeTab: number;
  currentWeekOffset: number;
  selectedChildFilter: string;
}

interface UseCalendarDataResult {
  activities: Activity[];
  setActivities: React.Dispatch<React.SetStateAction<Activity[]>>;
  children: Child[];
  setChildren: React.Dispatch<React.SetStateAction<Child[]>>;
  loading: boolean;
  setLoading: React.Dispatch<React.SetStateAction<boolean>>;
  error: string | null;
  setError: React.Dispatch<React.SetStateAction<string | null>>;
  fetchData: () => Promise<void>;
  calendarActivities: Activity[];
  adjustedActivities: Activity[];
  childFilteredActivities: Activity[];
}

export const useCalendarData = ({
  user,
  t,
  activeTab,
  currentWeekOffset,
  selectedChildFilter,
}: UseCalendarDataParams): UseCalendarDataResult => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [children, setChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Extract fetchData function to be reusable throughout the component
  const fetchData = async () => {
    if (!user) {
      return;
    }

    try {
      setLoading(true);

      const [activitiesData, childrenData] = await Promise.all([
        getAllAccessibleActivities(user.uid),
        getAllAccessibleChildProfiles(user.uid)
      ]);

      // Map child names to activities
      const activitiesWithChildNames = activitiesData.map(activity => {
        const child = childrenData.find(c =>
          c.id === activity.childId ||
          (activity.children && c.id && activity.children.includes(c.id)) // Ensure c.id is defined before using in includes
        );
        return {
          ...activity,
          childName: child?.name || 'Child' // Fallback to 'Child'
        };
      });

      setActivities(activitiesWithChildNames);
      setChildren(childrenData);
    } catch (err) {
      console.error('Error fetching calendar data:', err);
      setError(t('calendar.errorLoading'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Convert Firestore activities to CalendarActivity format
  const calendarActivities: Activity[] = useMemo(() => {
    const result = activities.map(activity => {
      // Find the child for this activity
      const child = children.find(c => c.id === activity.childId);

      // Handle multiple children
      let childName = child?.name || 'Child';
      let colorCode = child?.colorCode || activity.color || '#1976d2';

      // If the activity has children array, use it for multiple children
      if (activity.children && activity.children.length > 0) {
        const childrenNames = activity.children.map(childId => {
          const childObj = children.find(c => c.id === childId);
          return childObj?.name || 'Child';
        });

        if (childrenNames.length > 0) {
          childName = childrenNames.join(', ');
        }

        // Use special color for multi-child activities
        colorCode = getActivityColor(activity, children);
      }

      return {
        ...activity,
        childName: childName,
        colorCode: colorCode
      };
    });

    return result;
  }, [activities, children]);

  // Adjust activities for week offset (ONLY for weekly view)
  const adjustedActivities: Activity[] = useMemo(() => {
    if (activeTab === 1 && currentWeekOffset !== 0) { // Apply week offset only for weekly view when offset is non-zero
      const adjusted = calendarActivities.map(activity => {
        const newDate = new Date(activity.date);
        newDate.setDate(newDate.getDate() + (currentWeekOffset * 7));
        return {
          ...activity,
          date: format(newDate, 'yyyy-MM-dd')
        };
      });
      return adjusted;
    }
    return calendarActivities; // For daily, monthly, or weekly with no offset, use original activities
  }, [activeTab, currentWeekOffset, calendarActivities]);

  // Feature 2: Filter activities by selected child
  const childFilteredActivities: Activity[] = useMemo(() => {
    if (selectedChildFilter === 'all') return adjustedActivities;
    return adjustedActivities.filter(activity => {
      // Check children array first, then childId
      if (activity.children && activity.children.length > 0) {
        return activity.children.includes(selectedChildFilter);
      }
      return activity.childId === selectedChildFilter;
    });
  }, [adjustedActivities, selectedChildFilter]);

  return {
    activities,
    setActivities,
    children,
    setChildren,
    loading,
    setLoading,
    error,
    setError,
    fetchData,
    calendarActivities,
    adjustedActivities,
    childFilteredActivities,
  };
};
