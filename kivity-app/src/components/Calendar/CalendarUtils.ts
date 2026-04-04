import { format, addDays } from 'date-fns';
import { Activity } from '../../types/activity';
import { Child } from '../../types/child';
import { generatePDF } from './CalendarPDF';

// 修复接口冲突问题，更新 Activity 接口，改名为 CalendarActivity 避免冲突
// Note: the [key: string]: any index signature is intentional — cannot be unified
// with types/activity.ts until that type is loosened.
export interface CalendarActivity {
  id: string;
  title: string;
  date: Date;
  startTime: string;
  endTime: string;
  children: string[];
  childName?: string;
  location?: string;
  notes?: string;
  [key: string]: any;
}

// 定义时间槽类型
export interface TimeSlot {
  time12h: string;
  time24h: string;
  displayTime?: string;
  hour?: number;
  minute?: number;
  [key: string]: any;
}

// 修改 generateDynamicTimeSlots 返回类型确保兼容
export const generateDynamicTimeSlots = (
  selectedPeriod: string,
  timePeriods: Array<{ label: string; value: string; startHour: number; endHour: number }>,
  increment = 60
): TimeSlot[] => {
  const period = timePeriods.find((p: any) => p.value === selectedPeriod) || timePeriods[0];
  const slots: TimeSlot[] = [];

  // Use hourly slots for better visibility
  for (let hour = period.startHour; hour < period.endHour; hour++) {
    const time24h = `${hour.toString().padStart(2, '0')}:00`;
    const hour12 = hour % 12 || 12;
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayTime = `${hour12}:00 ${ampm}`;

    slots.push({
      time24h,
      time12h: `${hour12}:00 ${ampm}`,
      displayTime,
      hour,
      minute: 0
    });
  }
  return slots;
};

// 更新 groupActivitiesByDate 函数参数和返回类型
export const groupActivitiesByDate = (activities: Activity[]): Record<string, Activity[]> => {
  const grouped: Record<string, Activity[]> = {};

  activities.forEach(activity => {
    // Ensure activity.date is a string in 'yyyy-MM-dd' format
    let dateKey = activity.date;
    if (typeof dateKey !== 'string') {
      try {
        // Try to convert to string format
        dateKey = format(new Date(dateKey), 'yyyy-MM-dd');
      } catch (error) {
        // Fall back to current date if invalid
        dateKey = format(new Date(), 'yyyy-MM-dd');
      }
    }

    if (!grouped[dateKey]) {
      grouped[dateKey] = [];
    }
    grouped[dateKey].push(activity);
  });

  // Sort activities by start time for each date
  Object.keys(grouped).forEach(date => {
    grouped[date].sort((a, b) => a.startTime.localeCompare(b.startTime));
  });

  return grouped;
};

// Modify the getUpcomingActivities function to correctly filter recurring activities
export const getUpcomingActivities = (activities: Activity[]): Activity[] => {
  const now = new Date();
  const today = format(now, 'yyyy-MM-dd');
  const nextWeek = format(addDays(now, 7), 'yyyy-MM-dd');

  // Filter activities that should appear in the upcoming section
  return activities.filter(activity => {
    // For non-recurring activities, check if the date is in the range
    if (!activity.isRecurring) {
      const activityDate = activity.date;
      const activityDateTime = new Date(activityDate);
      const nowTime = now.getTime();

      // Only include activities that haven't already passed
      const isInFuture = activityDateTime.getTime() >= nowTime - (24 * 60 * 60 * 1000); // Include today
      const isInRange = activityDate >= today && activityDate <= nextWeek;

      return isInRange && isInFuture;
    }

    // For recurring activities
    if (activity.isRecurring && activity.recurrence) {
      const recurrence = activity.recurrence;

      // Daily recurrence always shows up in the upcoming week
      if (recurrence.pattern === 'daily') {
        return true;
      }

      // Weekly recurrence - check if any of the days overlap with the next 7 days
      if (recurrence.pattern === 'weekly' && Array.isArray(recurrence.days)) {
        const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

        // Check each of the next 7 days
        for (let i = 0; i < 7; i++) {
          const checkDate = addDays(now, i);
          const dayIndex = checkDate.getDay(); // 0 = Sunday, 1 = Monday, etc.
          const dayName = daysOfWeek[dayIndex].toLowerCase();

          // If this day is in the recurrence days, the activity is upcoming
          if (recurrence.days.some((day: string) => day.toLowerCase() === dayName)) {
            return true;
          }
        }

        return false;
      }

      // Monthly recurrence - check if the day of month falls within the next 7 days
      if (recurrence.pattern === 'monthly') {
        const activityDate = new Date(activity.date);
        const activityDayOfMonth = activityDate.getDate();

        // Check each of the next 7 days
        for (let i = 0; i < 7; i++) {
          const checkDate = addDays(now, i);
          if (checkDate.getDate() === activityDayOfMonth) {
            return true;
          }
        }

        return false;
      }
    }

    return false;
  });
};

export const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const shortDaysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// Modify getActivitiesForTimeSlot to handle weekly recurrence correctly
export const getActivitiesForTimeSlot = (day: string, timeSlot: TimeSlot, activitiesData: Activity[]): Activity[] => {
  const dayNumber = daysOfWeek.indexOf(day);
  const today = new Date();
  const currentDayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, ...

  // Convert to our format where Monday is 0
  const adjustedCurrentDay = currentDayOfWeek === 0 ? 6 : currentDayOfWeek - 1;

  // Calculate the date for the given day in the current week
  const targetDate = new Date(today);
  targetDate.setDate(today.getDate() - adjustedCurrentDay + dayNumber);

  // Format the target date for comparison
  const targetDateString = format(targetDate, 'yyyy-MM-dd');

  // Day of week in lowercase for recurrence comparison
  const dayLower = day.toLowerCase();

  const matchingActivities = activitiesData.filter(activity => {
    // Check for recurring activities
    if (activity.isRecurring && activity.recurrence) {
      const recurrence = activity.recurrence;

      // For weekly recurrence, check if this day is in the selected days
      if (recurrence.pattern === 'weekly' && Array.isArray(recurrence.days)) {
        // Make case-insensitive comparison
        const normalizedRecurrenceDays = recurrence.days.map((d: string) => d.toLowerCase());
        const isDaySelected = normalizedRecurrenceDays.includes(dayLower);

        if (isDaySelected) {
          const isInTimeSlot = timeSlot.time24h >= activity.startTime &&
            timeSlot.time24h < activity.endTime;

          return isInTimeSlot;
        }
        return false;
      }

      // For daily recurrence, include every day
      if (recurrence.pattern === 'daily') {
        const isInTimeSlot = timeSlot.time24h >= activity.startTime &&
          timeSlot.time24h < activity.endTime;

        return isInTimeSlot;
      }

      // For monthly recurrence, check if this is the same day of month
      if (recurrence.pattern === 'monthly') {
        const activityDate = new Date(activity.date);
        const isSameDayOfMonth = activityDate.getDate() === targetDate.getDate();
        const isInTimeSlot = timeSlot.time24h >= activity.startTime &&
          timeSlot.time24h < activity.endTime;

        return isSameDayOfMonth && isInTimeSlot;
      }
    }

    // For non-recurring activities, check the exact date
    const matchesDate = activity.date === targetDateString;
    const isInTimeSlot = timeSlot.time24h >= activity.startTime &&
      timeSlot.time24h < activity.endTime;

    return matchesDate && isInTimeSlot;
  });

  return matchingActivities;
};

// Format date for display in a user-friendly way
export const formatDate = (date: Date, t: (key: string) => string, options = {}): string => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const yesterday = new Date(today); // Add yesterday
  yesterday.setDate(today.getDate() - 1);

  const activityDate = new Date(date);
  activityDate.setHours(0, 0, 0, 0);

  // Check if date is today, tomorrow or yesterday
  if (activityDate.getTime() === today.getTime()) {
    return t('calendar.today');
  } else if (activityDate.getTime() === tomorrow.getTime()) {
    return t('calendar.tomorrow');
  } else if (activityDate.getTime() === yesterday.getTime()) { // Add yesterday condition
    return t('calendar.yesterday');
  } else {
    // Default formatting
    return activityDate.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      ...options
    });
  }
};

export const pdfStyle = {
  position: 'absolute' as 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: '90%',
  maxWidth: 1000,
  height: '85vh',
  bgcolor: 'background.paper',
  boxShadow: 24,
  p: 0, // Remove padding to maximize space for PDF
  display: 'flex',
  flexDirection: 'column'
};

// Function to expand recurring activities into individual date instances for the current week
export const expandRecurringActivitiesForWeek = (activities: Activity[], weekStart: Date): Activity[] => {
  const expandedActivities: Activity[] = [];
  // Day mapping: weekStart is Monday, so Monday=0, Tuesday=1, ..., Sunday=6
  const dayNameToIndex: Record<string, number> = {
    'monday': 0,
    'tuesday': 1,
    'wednesday': 2,
    'thursday': 3,
    'friday': 4,
    'saturday': 5,
    'sunday': 6
  };

  activities.forEach(activity => {
    if (!activity.isRecurring || !activity.recurrence) {
      // Non-recurring activity - keep as is
      expandedActivities.push(activity);
      return;
    }

    const recurrence = activity.recurrence;

    if (recurrence.pattern === 'daily') {
      // Daily recurrence - create instance for each day of the week
      for (let i = 0; i < 7; i++) {
        const date = new Date(weekStart);
        date.setDate(weekStart.getDate() + i);
        expandedActivities.push({
          ...activity,
          date: format(date, 'yyyy-MM-dd')
        });
      }
    } else if (recurrence.pattern === 'weekly' && Array.isArray(recurrence.days)) {
      // Weekly recurrence - create instance for each selected day
      recurrence.days.forEach((dayName: string) => {
        const dayIndex = dayNameToIndex[dayName.toLowerCase()];
        if (dayIndex !== undefined) {
          const date = new Date(weekStart);
          date.setDate(weekStart.getDate() + dayIndex);
          expandedActivities.push({
            ...activity,
            date: format(date, 'yyyy-MM-dd')
          });
        }
      });
    } else if (recurrence.pattern === 'monthly') {
      // Monthly recurrence - check if the day of month falls in this week
      const activityDate = new Date(activity.date);
      const dayOfMonth = activityDate.getDate();

      for (let i = 0; i < 7; i++) {
        const date = new Date(weekStart);
        date.setDate(weekStart.getDate() + i);
        if (date.getDate() === dayOfMonth) {
          expandedActivities.push({
            ...activity,
            date: format(date, 'yyyy-MM-dd')
          });
        }
      }
    }
  });

  return expandedActivities;
};

// Add a new function to handle PDF generation and download
export const handlePDFDownload = async (
  activities: Activity[],
  view: 'daily' | 'weekly' | 'monthly',
  title?: string,
  orientation: 'portrait' | 'landscape' = 'portrait',
  layout: 'list' | 'grid' = 'list'
): Promise<void> => {
  try {
    if (activities.length === 0) {
      console.warn('No activities provided for PDF generation');
    }

    // Get the PDF blob
    const blob = await generatePDF(activities, view, title, orientation, layout);

    // Create a URL for the blob
    const url = URL.createObjectURL(blob);

    // Create a temporary anchor element
    const link = document.createElement('a');
    link.href = url;
    const downloadName = title ?
      `${title.toLowerCase().replace(/\s+/g, '-')}-${format(new Date(), 'yyyy-MM-dd')}.pdf` :
      `calendar-${view}-${format(new Date(), 'yyyy-MM-dd')}.pdf`;
    link.download = downloadName;

    // Add to the DOM, click it, and remove it
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Clean up the URL object
    URL.revokeObjectURL(url);

    return Promise.resolve();
  } catch (error) {
    console.error('Error downloading PDF:', error);
    return Promise.reject(error);
  }
};

// Define weekdays array at the file level
export const weekdays = [
  { name: 'Monday', value: 'monday' },
  { name: 'Tuesday', value: 'tuesday' },
  { name: 'Wednesday', value: 'wednesday' },
  { name: 'Thursday', value: 'thursday' },
  { name: 'Friday', value: 'friday' },
  { name: 'Saturday', value: 'saturday' },
  { name: 'Sunday', value: 'sunday' }
];

// Helper function to get activity color based on number of children
export const getActivityColor = (activity: Activity, children: Child[]): string => {
  // If activity has multiple children assigned, use a gradient or special color
  const activityChildren = activity.children || [];

  if (activityChildren.length > 1) {
    // Multi-child activity - use an amber gradient to indicate shared activity
    return 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)';
  } else if (activityChildren.length === 1) {
    // Single child - use that child's color
    const childObj = children.find(c => c.id === activityChildren[0]);
    return childObj?.colorCode || '#1976d2';
  } else if (activity.childId) {
    // Fallback to childId if children array is empty
    const childObj = children.find(c => c.id === activity.childId);
    return childObj?.colorCode || '#1976d2';
  }

  // Default color
  return activity.color || '#1976d2';
};

// Create a blank activity stub for quick-add
export const createBlankActivity = (date: string, userId: string): Activity => ({
  id: '',
  title: '',
  description: '',
  parentId: userId,
  childId: '',
  children: [],
  startTime: '09:00',
  endTime: '10:00',
  date,
  status: 'pending',
  colorCode: '#1976d2',
  color: '#1976d2',
  isRecurring: false,
  recurrence: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});
