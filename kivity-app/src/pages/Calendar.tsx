import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  useMediaQuery,
  useTheme,
  Divider,
  Button,
  ButtonGroup,
  FormControlLabel,
  Switch,
  Chip,
  Stack,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Avatar,
  Modal,
  IconButton,
  ToggleButtonGroup,
  ToggleButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  CircularProgress,
  Snackbar,
  Alert
} from '@mui/material';
import CalendarView from '../components/Calendar/CalendarView';
import { useCalendarEvents } from '../hooks/useCalendarEvents';
import { AccessTime as TimeIcon, PictureAsPdf as PdfIcon, Close as CloseIcon, GetApp as DownloadIcon, Fullscreen as FullscreenIcon } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { getAllAccessibleChildProfiles } from '../services/childProfileService';
import { getAllAccessibleActivities } from '../services/activityService';
import { Activity, UpdateActivityData } from '../types/activity';
import { Child } from '../types/child';
import { format, addDays } from 'date-fns';
import { generatePDF } from '../components/Calendar/CalendarPDF';
import ActivityFormDialog from '../components/ActivityFormDialog';
import { updateActivity } from '../services/activityService';

// 修复接口冲突问题，更新 Activity 接口，改名为 CalendarActivity 避免冲突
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
interface TimeSlot {
  time12h: string;
  time24h: string;
  displayTime?: string;
  hour?: number;
  minute?: number;
  [key: string]: any;
}

// 修改 generateDynamicTimeSlots 返回类型确保兼容
const generateDynamicTimeSlots = (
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
const groupActivitiesByDate = (activities: Activity[]): Record<string, Activity[]> => {
  console.log('Call to groupActivitiesByDate with activities:', activities.length);
  if (activities.length > 0) {
    console.log('First few activities:', activities.slice(0, 3).map(a => ({
      id: a.id,
      title: a.title,
      date: a.date,
      isRecurring: a.isRecurring
    })));
  }

  const grouped: Record<string, Activity[]> = {};

  activities.forEach(activity => {
    // Ensure activity.date is a string in 'yyyy-MM-dd' format
    let dateKey = activity.date;
    if (typeof dateKey !== 'string') {
      console.error('Non-string date found in activity:', activity.id, activity.title, dateKey);
      try {
        // Try to convert to string format
        dateKey = format(new Date(dateKey), 'yyyy-MM-dd');
      } catch (error) {
        console.error('Error formatting date:', error);
        // Fall back to current date if invalid
        dateKey = format(new Date(), 'yyyy-MM-dd');
      }
    }

    console.log(`Activity "${activity.title}" with date ${dateKey}`);

    if (!grouped[dateKey]) {
      grouped[dateKey] = [];
    }
    grouped[dateKey].push(activity);
  });

  // Sort activities by start time for each date
  Object.keys(grouped).forEach(date => {
    grouped[date].sort((a, b) => a.startTime.localeCompare(b.startTime));
  });

  console.log('Grouped results have these dates:', Object.keys(grouped));
  return grouped;
};

// Modify the getUpcomingActivities function to correctly filter recurring activities
const getUpcomingActivities = (activities: Activity[]): Activity[] => {
  const now = new Date();
  const today = format(now, 'yyyy-MM-dd');
  const nextWeek = format(addDays(now, 7), 'yyyy-MM-dd');

  console.log(`Upcoming activities date range: ${today} to ${nextWeek}`);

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

      console.log(`Non-recurring activity ${activity.title} on ${activityDate}: in range=${isInRange}, in future=${isInFuture}`);
      return isInRange && isInFuture;
    }

    // For recurring activities
    if (activity.isRecurring && activity.recurrence) {
      const recurrence = activity.recurrence;

      // Daily recurrence always shows up in the upcoming week
      if (recurrence.pattern === 'daily') {
        console.log(`Daily recurring activity ${activity.title}: included in upcoming`);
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
            console.log(`Weekly recurring activity ${activity.title} occurs on ${dayName} which is in the next 7 days`);
            return true;
          }
        }

        console.log(`Weekly recurring activity ${activity.title} doesn't occur in the next 7 days`);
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
            console.log(`Monthly recurring activity ${activity.title} occurs on day ${activityDayOfMonth} which is in the next 7 days`);
            return true;
          }
        }

        console.log(`Monthly recurring activity ${activity.title} doesn't occur in the next 7 days`);
        return false;
      }
    }

    return false;
  });
};

const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const shortDaysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// Modify getActivitiesForTimeSlot to handle weekly recurrence correctly
const getActivitiesForTimeSlot = (day: string, timeSlot: TimeSlot, activitiesData: Activity[]): Activity[] => {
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

  //console.log(`Checking activities for ${day} (${dayLower}), date: ${targetDateString}, time: ${timeSlot.time24h}`);

  const matchingActivities = activitiesData.filter(activity => {
    // Check for recurring activities
    if (activity.isRecurring && activity.recurrence) {
      //console.log(`Evaluating recurring activity: ${activity.title}, pattern: ${activity.recurrence.pattern}, days:`, activity.recurrence.days);

      const recurrence = activity.recurrence;

      // For weekly recurrence, check if this day is in the selected days
      if (recurrence.pattern === 'weekly' && Array.isArray(recurrence.days)) {
        // Make case-insensitive comparison
        const normalizedRecurrenceDays = recurrence.days.map(d => d.toLowerCase());
        const isDaySelected = normalizedRecurrenceDays.includes(dayLower);

        //console.log(`Weekly recurrence check for ${dayLower}: selected=${isDaySelected}, all days:`, normalizedRecurrenceDays);

        if (isDaySelected) {
          const isInTimeSlot = timeSlot.time24h >= activity.startTime &&
            timeSlot.time24h < activity.endTime;

          //console.log(`Time slot check for ${activity.title}: ${isInTimeSlot} (${timeSlot.time24h} >= ${activity.startTime} && ${timeSlot.time24h} < ${activity.endTime})`);

          return isInTimeSlot;
        }
        return false;
      }

      // For daily recurrence, include every day
      if (recurrence.pattern === 'daily') {
        const isInTimeSlot = timeSlot.time24h >= activity.startTime &&
          timeSlot.time24h < activity.endTime;

        //console.log(`Daily recurrence check for ${activity.title}: ${isInTimeSlot}`);

        return isInTimeSlot;
      }

      // For monthly recurrence, check if this is the same day of month
      if (recurrence.pattern === 'monthly') {
        const activityDate = new Date(activity.date);
        const isSameDayOfMonth = activityDate.getDate() === targetDate.getDate();
        const isInTimeSlot = timeSlot.time24h >= activity.startTime &&
          timeSlot.time24h < activity.endTime;

        //console.log(`Monthly recurrence check for ${activity.title}: same day=${isSameDayOfMonth}, in time slot=${isInTimeSlot}`);

        return isSameDayOfMonth && isInTimeSlot;
      }
    }

    // For non-recurring activities, check the exact date
    const matchesDate = activity.date === targetDateString;
    const isInTimeSlot = timeSlot.time24h >= activity.startTime &&
      timeSlot.time24h < activity.endTime;

    //console.log(`Non-recurring check for ${activity.title}: matches date=${matchesDate}, in time slot=${isInTimeSlot}`);

    return matchesDate && isInTimeSlot;
  });

  //console.log(`Found ${matchingActivities.length} activities for ${day} at ${timeSlot.time24h}`);
  return matchingActivities;
};

// Format date for display in a user-friendly way
const formatDate = (date: Date, options = {}): string => {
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
    return 'Today';
  } else if (activityDate.getTime() === tomorrow.getTime()) {
    return 'Tomorrow';
  } else if (activityDate.getTime() === yesterday.getTime()) { // Add yesterday condition
    return 'Yesterday';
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

const pdfStyle = {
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
const expandRecurringActivitiesForWeek = (activities: Activity[], weekStart: Date): Activity[] => {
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

  console.log('*** EXPAND RECURRING *** Week start date:', format(weekStart, 'yyyy-MM-dd'));
  console.log('*** EXPAND RECURRING *** Week start day:', format(weekStart, 'EEEE'));

  activities.forEach(activity => {
    if (!activity.isRecurring || !activity.recurrence) {
      // Non-recurring activity - keep as is
      expandedActivities.push(activity);
      console.log('*** EXPAND RECURRING *** Non-recurring activity:', activity.title, 'date:', activity.date);
      return;
    }

    const recurrence = activity.recurrence;
    console.log('*** EXPAND RECURRING *** Processing recurring activity:', activity.title, 'pattern:', recurrence.pattern, 'days:', recurrence.days);

    if (recurrence.pattern === 'daily') {
      // Daily recurrence - create instance for each day of the week
      for (let i = 0; i < 7; i++) {
        const date = new Date(weekStart);
        date.setDate(weekStart.getDate() + i);
        expandedActivities.push({
          ...activity,
          date: format(date, 'yyyy-MM-dd')
        });
        console.log('*** EXPAND RECURRING *** Daily instance:', format(date, 'yyyy-MM-dd'), format(date, 'EEEE'));
      }
    } else if (recurrence.pattern === 'weekly' && Array.isArray(recurrence.days)) {
      // Weekly recurrence - create instance for each selected day
      recurrence.days.forEach(dayName => {
        const dayIndex = dayNameToIndex[dayName.toLowerCase()];
        if (dayIndex !== undefined) {
          const date = new Date(weekStart);
          date.setDate(weekStart.getDate() + dayIndex);
          expandedActivities.push({
            ...activity,
            date: format(date, 'yyyy-MM-dd')
          });
          console.log('*** EXPAND RECURRING *** Weekly instance for', dayName, '(index', dayIndex + '):', format(date, 'yyyy-MM-dd'), format(date, 'EEEE'));
        } else {
          console.log('*** EXPAND RECURRING *** WARNING: Unknown day name:', dayName);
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
          console.log('*** EXPAND RECURRING *** Monthly instance for day', dayOfMonth + ':', format(date, 'yyyy-MM-dd'));
        }
      }
    }
  });

  console.log('*** EXPAND RECURRING *** Input activities:', activities.length);
  console.log('*** EXPAND RECURRING *** Output activities:', expandedActivities.length);
  expandedActivities.forEach(act => {
    console.log('*** EXPAND RECURRING *** Result:', act.title, 'on', act.date, format(new Date(act.date), 'EEEE'));
  });
  return expandedActivities;
};

// Add a new function to handle PDF generation and download
const handlePDFDownload = async (
  activities: Activity[],
  view: 'daily' | 'weekly' | 'monthly',
  title?: string,
  orientation: 'portrait' | 'landscape' = 'portrait',
  layout: 'list' | 'grid' = 'list'
): Promise<void> => {
  try {
    console.log('*** HANDLE PDF DOWNLOAD *** Starting PDF download process');
    console.log('*** HANDLE PDF DOWNLOAD *** View:', view);
    console.log('*** HANDLE PDF DOWNLOAD *** Activities count:', activities.length);
    console.log('*** HANDLE PDF DOWNLOAD *** Activities:', activities);

    if (activities.length === 0) {
      console.log('*** HANDLE PDF DOWNLOAD *** WARNING: No activities provided for PDF generation!');
    }

    // Log each activity in detail
    activities.forEach((activity, index) => {
      console.log(`*** HANDLE PDF DOWNLOAD *** Activity ${index}:`, {
        id: activity.id,
        title: activity.title,
        date: activity.date,
        startTime: activity.startTime,
        endTime: activity.endTime,
        childName: activity.childName,
        isRecurring: activity.isRecurring,
        recurrence: activity.recurrence
      });
    });

    // Get the PDF blob
    console.log('*** HANDLE PDF DOWNLOAD *** Calling generatePDF...');
    // Get the PDF blob
    console.log('*** HANDLE PDF DOWNLOAD *** Calling generatePDF...');
    const blob = await generatePDF(activities, view, title, orientation, layout);
    console.log('*** HANDLE PDF DOWNLOAD *** PDF blob generated, size:', blob.size, 'bytes');

    // Create a URL for the blob
    const url = URL.createObjectURL(blob);

    // Create a temporary anchor element
    const link = document.createElement('a');
    link.href = url;
    const downloadName = title ?
      `${title.toLowerCase().replace(/\s+/g, '-')}-${format(new Date(), 'yyyy-MM-dd')}.pdf` :
      `calendar-${view}-${format(new Date(), 'yyyy-MM-dd')}.pdf`;
    link.download = downloadName;

    console.log('*** HANDLE PDF DOWNLOAD *** Downloading file:', downloadName);

    // Add to the DOM, click it, and remove it
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Clean up the URL object
    URL.revokeObjectURL(url);

    console.log('*** HANDLE PDF DOWNLOAD *** PDF download completed successfully');
    return Promise.resolve();
  } catch (error) {
    console.error('*** HANDLE PDF DOWNLOAD *** Error downloading PDF:', error);
    return Promise.reject(error);
  }
};

// Define weekdays array at the file level
const weekdays = [
  { name: 'Monday', value: 'monday' },
  { name: 'Tuesday', value: 'tuesday' },
  { name: 'Wednesday', value: 'wednesday' },
  { name: 'Thursday', value: 'thursday' },
  { name: 'Friday', value: 'friday' },
  { name: 'Saturday', value: 'saturday' },
  { name: 'Sunday', value: 'sunday' }
];

// Helper function to get activity color based on number of children
const getActivityColor = (activity: Activity, children: Child[]): string => {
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

const Calendar: React.FC = (): React.ReactElement => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.down('md'));
  const [activeTab, setActiveTab] = useState(0);
  const [timePeriod, setTimePeriod] = useState("all");
  const [collapseEmpty, setCollapseEmpty] = useState(true);
  const [currentWeekOffset, setCurrentWeekOffset] = useState(0);
  const [currentDayOffset, setCurrentDayOffset] = useState(0);
  const [showPDF, setShowPDF] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] = useState<'success' | 'error'>('success');
  const [pdfOrientation, setPdfOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [pdfLayout, setPdfLayout] = useState<'list' | 'grid'>('list');

  const [activities, setActivities] = useState<Activity[]>([]);
  const [children, setChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentActivity, setCurrentActivity] = useState<Activity | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);

  // Time periods for filtering - using translations
  const timePeriods = [
    { label: t('calendar.allDay'), value: "all", startHour: 0, endHour: 24 },
    { label: t('calendar.am'), value: "am", startHour: 0, endHour: 12 },
    { label: t('calendar.pm'), value: "pm", startHour: 12, endHour: 24 }
  ];

  // Current date based on the selected view
  const today = new Date();
  const currentDate = useMemo(() => {
    const date = new Date(); // Base today
    if (activeTab === 0) {
      // For daily view - add the day offset
      date.setDate(today.getDate() + currentDayOffset); // Use today.getDate() to ensure offset is from actual today
    } else {
      // For weekly/monthly view - add the week offset
      date.setDate(today.getDate() + (currentWeekOffset * 7)); // Use today.getDate() here as well for consistency
    }
    return date;
  }, [activeTab, currentDayOffset, currentWeekOffset, today]); // Added today to dependencies

  // Extract fetchData function to be reusable throughout the component
  const fetchData = async () => {
    if (!user) {
      console.log('=== FETCH DATA DEBUG: No user, skipping ===');
      return;
    }

    try {
      setLoading(true);
      console.log('=== FETCH DATA DEBUG START ===');
      console.log('Fetching calendar data for user:', user.uid, user.email);
      console.log('User object:', user);

      const [activitiesData, childrenData] = await Promise.all([
        getAllAccessibleActivities(user.uid),
        getAllAccessibleChildProfiles(user.uid)
      ]);

      console.log('=== FETCH DATA RESULTS ===');
      console.log(`Fetched ${childrenData.length} accessible children for calendar`);
      console.log(`Fetched ${activitiesData.length} accessible activities for calendar`);
      console.log('Raw activitiesData:', activitiesData);
      console.log('Raw childrenData:', childrenData);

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

      console.log('Final activitiesWithChildNames:', activitiesWithChildNames);
      console.log('Setting activities state with:', activitiesWithChildNames.length, 'activities');
      console.log('=========================');

      setActivities(activitiesWithChildNames);
      setChildren(childrenData);
    } catch (err) {
      console.error('=== FETCH DATA ERROR ===');
      console.error('Error fetching calendar data:', err);
      setError(t('calendar.errorLoading'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  // REMOVED: generateWeeklyActivitiesForPDF function
  // This function was duplicating logic and causing the PDF export issues.
  // We now use the same data flow as the calendar display for consistency.

  // Convert Firestore activities to CalendarActivity format
  const calendarActivities: Activity[] = useMemo(() => {
    console.log('=== CALENDAR ACTIVITIES DEBUG ===');
    console.log('Raw activities length:', activities.length);
    console.log('Children length:', children.length);
    console.log('Raw activities sample:', activities.slice(0, 2));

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

    console.log('Calendar activities result length:', result.length);
    console.log('Calendar activities sample:', result.slice(0, 2));
    console.log('==================================');
    return result;
  }, [activities, children]);

  // Adjust activities for week offset (ONLY for weekly view)
  const adjustedActivities: Activity[] = useMemo(() => {
    console.log('=== ADJUSTED ACTIVITIES DEBUG ===');
    console.log('activeTab:', activeTab);
    console.log('currentWeekOffset:', currentWeekOffset);
    console.log('calendarActivities length:', calendarActivities.length);
    console.log('calendarActivities sample:', calendarActivities.slice(0, 2));

    if (activeTab === 1 && currentWeekOffset !== 0) { // Apply week offset only for weekly view when offset is non-zero
      const adjusted = calendarActivities.map(activity => {
        const newDate = new Date(activity.date);
        newDate.setDate(newDate.getDate() + (currentWeekOffset * 7));
        return {
          ...activity,
          date: format(newDate, 'yyyy-MM-dd')
        };
      });
      console.log('Returning adjusted activities:', adjusted.length);
      return adjusted;
    }
    console.log('Returning original calendarActivities:', calendarActivities.length);
    console.log('===================================');
    return calendarActivities; // For daily, monthly, or weekly with no offset, use original activities
  }, [activeTab, currentWeekOffset, calendarActivities]);

  // Generate time slots based on selected period (needed for weekly view)
  const timeSlots = useMemo(
    () => generateDynamicTimeSlots(timePeriod, timePeriods),
    [timePeriod, timePeriods]
  );

  // Get upcoming activities based on the active tab
  const upcomingActivities = useMemo(() => {
    if (activeTab === 0) {
      // For daily view, filter against the specific currentDate
      const targetDateString = format(currentDate, 'yyyy-MM-dd');
      console.log(`[Calendar DailyView] Target date for filtering: ${targetDateString}`);
      console.log(`[Calendar DailyView] Current date object:`, currentDate);
      console.log(`[Calendar DailyView] Current day offset: ${currentDayOffset}`);
      console.log(`[Calendar DailyView] Total calendarActivities to filter: ${calendarActivities.length}`);

      // Log the first few activities for debugging
      if (calendarActivities.length > 0) {
        console.log(`[Calendar DailyView] Sample activities:`,
          calendarActivities.slice(0, 3).map(a => ({
            id: a.id,
            title: a.title,
            date: a.date,
            isRecurring: a.isRecurring
          }))
        );
      }

      // Special case - if we have recurring activities, we need to include them
      // based on the day of week that matches the current date
      const currentDayOfWeek = currentDate.getDay(); // 0 = Sunday, 1 = Monday, ...
      const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
      const targetDayName = dayNames[currentDayOfWeek];

      console.log(`[Calendar DailyView] Current day of week: ${currentDayOfWeek} (${targetDayName})`);
      console.log(`[Calendar DailyView] Current date for recurrence matching: ${currentDate.toISOString()}`);

      // Dump ALL recurring activities to check if any exist
      const allRecurringActivities = calendarActivities.filter(a => a.isRecurring);
      console.log(`[Calendar DailyView] Total recurring activities found: ${allRecurringActivities.length}`);
      if (allRecurringActivities.length > 0) {
        console.log(`[Calendar DailyView] First few recurring activities:`,
          allRecurringActivities.slice(0, 3).map(a => ({
            id: a.id,
            title: a.title,
            recurrencePattern: a.recurrence?.pattern,
            recurrenceDays: a.recurrence?.days
          }))
        );
      }

      const filtered = calendarActivities.filter(activity => {
        // Check for recurring activities first
        if (activity.isRecurring) {
          console.log(`[Calendar DailyView] Evaluating recurring activity: ${activity.title}`);

          if (!activity.recurrence) {
            console.log(`[Calendar DailyView] Activity marked as recurring but has no recurrence data: ${activity.title}`);
            return false;
          }

          const recurrence = activity.recurrence;
          console.log(`[Calendar DailyView] Recurrence pattern: ${recurrence.pattern}, days:`, recurrence.days);

          // For daily recurrence, always include
          if (recurrence.pattern === 'daily') {
            console.log(`[Calendar DailyView] Including daily recurring activity: ${activity.title}`);
            return true;
          }

          // For weekly recurrence, check if the current day of week is in the selected days
          if (recurrence.pattern === 'weekly' && Array.isArray(recurrence.days)) {
            // Convert days to lowercase for case-insensitive comparison
            const normalizedDays = recurrence.days.map(day => day.toLowerCase());
            console.log(`[Calendar DailyView] Weekly activity days:`, normalizedDays);
            console.log(`[Calendar DailyView] Checking if ${targetDayName} is in the selected days`);

            const isDaySelected = normalizedDays.includes(targetDayName);

            if (isDaySelected) {
              console.log(`[Calendar DailyView] Including weekly recurring activity for ${targetDayName}: ${activity.title}`);
              return true;
            } else {
              console.log(`[Calendar DailyView] Excluding weekly activity ${activity.title} because ${targetDayName} not in`, normalizedDays);
            }
          }

          // For monthly recurrence, check if this is the same day of month
          if (recurrence.pattern === 'monthly') {
            const activityDate = new Date(activity.date);
            const activityDayOfMonth = activityDate.getDate();
            const currentDayOfMonth = currentDate.getDate();

            console.log(`[Calendar DailyView] Monthly recurrence: Activity day ${activityDayOfMonth}, current day ${currentDayOfMonth}`);

            const isSameDayOfMonth = activityDayOfMonth === currentDayOfMonth;

            if (isSameDayOfMonth) {
              console.log(`[Calendar DailyView] Including monthly recurring activity for day ${currentDayOfMonth}: ${activity.title}`);
              return true;
            }
          }

          console.log(`[Calendar DailyView] Recurring activity did not match current day: ${activity.title}`);
          return false;
        }

        // For non-recurring activities, compare the dates
        // Make sure we're comparing string to string for consistency
        const activityDateString = typeof activity.date === 'string' ? activity.date : format(new Date(activity.date), 'yyyy-MM-dd');
        const match = activityDateString === targetDateString;

        console.log(`[Calendar DailyView] Checking activity "${activity.title}": ${activityDateString} === ${targetDateString} = ${match}`);

        if (match) {
          console.log(`[Calendar DailyView] MATCH FOUND: Activity "${activity.title}" on ${activityDateString}`);
        }
        return match;
      });

      // Now update the date field for recurring activities that matched
      const activitiesWithUpdatedDates = filtered.map(activity => {
        if (activity.isRecurring && activity.recurrence) {
          console.log(`[Calendar DailyView] Updating recurring activity "${activity.title}" date from ${activity.date} to ${targetDateString}`);
          return {
            ...activity,
            date: targetDateString // Update date to current day for grouping
          };
        }
        return activity;
      });

      console.log(`[Calendar DailyView] Filtered to ${activitiesWithUpdatedDates.length} activities for ${targetDateString}`);
      return activitiesWithUpdatedDates;
    } else {
      // For weekly/monthly view, use existing logic
      return getUpcomingActivities(adjustedActivities);
    }
  }, [activeTab, calendarActivities, currentDate, adjustedActivities, currentDayOffset]); // Added currentDayOffset here just to be safe if currentDate memoization changes

  // Group upcoming activities by date
  const groupedUpcomingActivities = useMemo(() => {
    const grouped = groupActivitiesByDate(upcomingActivities);
    console.log('Grouped activities:', JSON.stringify(grouped, null, 2));
    console.log('Current date for comparison:', format(currentDate, 'yyyy-MM-dd'));

    // Log all keys to verify what dates are present
    const keys = Object.keys(grouped);
    console.log('Available date keys in groupedUpcomingActivities:', keys);

    if (keys.length > 0 && activeTab === 0) {
      const currentDateStr = format(currentDate, 'yyyy-MM-dd');
      console.log(`Looking for exact match with ${currentDateStr} in available keys:`,
        keys.includes(currentDateStr) ? 'FOUND!' : 'NOT FOUND');

      if (!keys.includes(currentDateStr)) {
        console.log('Date comparison issue: keys in different format?');
        // Try to find a close match
        keys.forEach(key => {
          console.log(`Comparing ${key} with ${currentDateStr}:`,
            key === currentDateStr ? 'EXACT MATCH' : 'NO MATCH');
        });
      }
    }

    return grouped;
  }, [upcomingActivities, currentDate, activeTab]);

  // Show all time slots or filter based on collapseEmpty setting
  const visibleTimeSlots = useMemo(() => {
    // Always return all time slots unless explicitly hiding empty ones
    if (!collapseEmpty) {
      console.log('Showing all time slots:', timeSlots.length);
      return timeSlots;
    }

    // Only filter when collapseEmpty is true
    if (activeTab === 0) { // Daily View logic
      const filtered = timeSlots.filter(slot => {
        const activitiesInSlot = upcomingActivities.filter(activity => {
          if (typeof activity.startTime === 'string' && typeof activity.endTime === 'string') {
            const slotHour = parseInt(slot.time24h.split(':')[0]);
            const activityStartHour = parseInt(activity.startTime.split(':')[0]);
            const activityEndHour = parseInt(activity.endTime.split(':')[0]);
            return slotHour >= activityStartHour && slotHour < activityEndHour;
          }
          return false;
        });
        return activitiesInSlot.length > 0;
      });
      console.log('Daily view filtered slots:', filtered.length);
      return filtered;
    } else { // Weekly View logic
      const filtered = timeSlots.filter(slot => {
        return daysOfWeek.some(day => {
          const activities = getActivitiesForTimeSlot(day, slot, adjustedActivities);
          return activities.length > 0;
        });
      });
      console.log('Weekly view filtered slots:', filtered.length);
      return filtered;
    }
  }, [timeSlots, collapseEmpty, activeTab, upcomingActivities, adjustedActivities, daysOfWeek]);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const handleTimePeriodChange = (period: string) => {
    setTimePeriod(period);
  };

  const navigateWeek = (offset: number) => {
    if (activeTab === 0) {
      // For daily view, update day offset
      setCurrentDayOffset(currentDayOffset + offset);
    } else {
      // For weekly/monthly view, update week offset
      setCurrentWeekOffset(currentWeekOffset + offset);
    }
  };

  const resetToCurrentWeek = () => {
    if (activeTab === 0) {
      // Reset to today for daily view
      setCurrentDayOffset(0);
    } else {
      // Reset to current week for weekly/monthly view
      setCurrentWeekOffset(0);
    }
  };

  // Get week date range for display
  const getWeekDateRange = () => {
    const today = new Date();
    const currentDayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, ...
    const adjustedCurrentDay = currentDayOfWeek === 0 ? 6 : currentDayOfWeek - 1;

    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - adjustedCurrentDay + (currentWeekOffset * 7));

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);

    const startDateStr = startOfWeek.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const endDateStr = endOfWeek.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

    return `${startDateStr} - ${endDateStr}`;
  };

  // 处理 childName 可能为 undefined 的问题
  const renderChildInitial = (activity: Activity): string => {
    const child = children.find(c => c.id === activity.childId);
    if (child && child.name) return child.name.charAt(0).toUpperCase();
    if (activity.childName) return activity.childName.charAt(0).toUpperCase();
    return '?';
  };

  // 修复时间格式化函数的类型
  const formatInnerTime = (time24h: string): string => {
    const [hours, minutes] = time24h.split(':');
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  // Handle event click
  const handleEventClick = (info: any) => {
    try {
      console.log('Raw event click info:', info);

      // Extract the activity ID from the event via extendedProps (set by useCalendarEvents)
      let eventId: string | undefined;
      if (info.event?.extendedProps?.originalId) {
        eventId = info.event.extendedProps.originalId as string;
      } else if (info.event && info.event.id) {
        eventId = info.event.id.split('_')[0]; // Fallback: recurring suffix uses '_' separator
      } else {
        console.warn('Unable to extract activity ID from event:', info);
        return;
      }

      // Find the corresponding activity
      const activity = activities.find(a => a.id === eventId);

      if (activity) {
        console.log('Activity clicked:', JSON.stringify(activity, null, 2));

        // Make a deep copy of the activity to avoid reference issues
        const activityCopy = JSON.parse(JSON.stringify(activity));

        // Ensure recurrence data is properly formatted
        if (activityCopy.isRecurring && activityCopy.recurrence) {
          // Make sure we have endDate as a property even if it's empty
          if (!('endDate' in activityCopy.recurrence)) {
            activityCopy.recurrence.endDate = '';
          }

          console.log('Recurrence data before opening dialog:', activityCopy.recurrence);
        }

        // Set current activity and open dialog
        setCurrentActivity(activityCopy);
        setDialogOpen(true);
      } else {
        console.warn('Activity not found with ID:', eventId);
      }
    } catch (error) {
      console.error('Error handling event click:', error);
    }
  };

  // Handle event drag and drop for rescheduling
  const handleEventDrop = async (info: any) => {
    try {
      console.log('Event dropped:', info);

      // Extract the activity ID from the event via extendedProps (set by useCalendarEvents)
      let eventId: string | undefined;
      if (info.event?.extendedProps?.originalId) {
        eventId = info.event.extendedProps.originalId as string;
      } else if (info.event && info.event.id) {
        eventId = info.event.id.split('_')[0]; // Fallback: recurring suffix uses '_' separator
      }

      if (!eventId) {
        console.warn('Unable to extract activity ID from dropped event');
        info.revert(); // Revert the drag if we can't identify the activity
        return;
      }

      // Get the new date from the dropped event
      const newDate = info.event.start;
      if (!newDate) {
        console.warn('No new date found for dropped event');
        info.revert();
        return;
      }

      // Format the new date
      const year = newDate.getFullYear();
      const month = String(newDate.getMonth() + 1).padStart(2, '0');
      const day = String(newDate.getDate()).padStart(2, '0');
      const formattedDate = `${year}-${month}-${day}`;

      console.log(`Rescheduling activity ${eventId} to ${formattedDate}`);

      // Update the activity in Firestore
      await updateActivity(eventId, { date: formattedDate });

      // Update local state
      setActivities(prev =>
        prev.map(activity =>
          activity.id === eventId
            ? { ...activity, date: formattedDate }
            : activity
        )
      );

      // Show success message
      setSnackbarMessage(`Activity rescheduled to ${format(newDate, 'MMM d, yyyy')}`);
      setSnackbarSeverity('success');
      setSnackbarOpen(true);
    } catch (error) {
      console.error('Error handling event drop:', error);
      info.revert(); // Revert the drag on error
      setSnackbarMessage('Failed to reschedule activity. Please try again.');
      setSnackbarSeverity('error');
      setSnackbarOpen(true);
    }
  };

  // Handle input changes in the activity form
  const handleActivityInputChange = (name: string, value: string) => {
    if (!currentActivity) return;

    console.log(`Updating ${name} to:`, value);

    // Special handling for 'recurrence' to ensure endDate is preserved
    if (name === 'recurrence') {
      try {
        const recurrenceObj = JSON.parse(value);
        console.log('Parsed recurrence object:', recurrenceObj);

        // Make sure endDate is preserved and in the right format
        if (recurrenceObj) {
          // Always set an endDate property, even if empty
          if (!('endDate' in recurrenceObj)) {
            recurrenceObj.endDate = '';
          }

          // Log for debugging
          console.log('endDate after parsing:', recurrenceObj.endDate);

          // Ensure days are present and properly formatted
          if (!Array.isArray(recurrenceObj.days) || recurrenceObj.days.length === 0) {
            recurrenceObj.days = ['monday'];
          }

          // Ensure pattern is valid
          if (!recurrenceObj.pattern || !['daily', 'weekly', 'monthly'].includes(recurrenceObj.pattern)) {
            recurrenceObj.pattern = 'weekly';
          }
        }

        setCurrentActivity({
          ...currentActivity,
          recurrence: recurrenceObj
        });
      } catch (e) {
        console.error('Error parsing recurrence JSON:', e);
        // For type safety, set a default recurrence object with empty endDate
        setCurrentActivity({
          ...currentActivity,
          recurrence: {
            pattern: 'weekly',
            days: ['monday'],
            interval: 1,
            endDate: ''
          }
        });
      }
    } else {
      setCurrentActivity({
        ...currentActivity,
        [name]: value
      });
    }
  };

  // Handle select changes in the activity form
  const handleActivitySelectChange = (name: string, value: any) => {
    if (!currentActivity) return;

    console.log(`Updating ${name} to:`, value);

    setCurrentActivity({
      ...currentActivity,
      [name]: value
    });
  };

  // Handler to open activity details when clicking
  const handleActivityClick = (activity: Activity) => {
    console.log('Activity clicked:', activity);
    setCurrentActivity(activity);
    setIsEditMode(true);
    setDialogOpen(true);
  };

  // Add the ActivityFormDialog to edit activities
  const handleEditActivity = async () => {
    try {
      if (!currentActivity) return;

      console.log('Preparing to save activity:', JSON.stringify(currentActivity, null, 2));

      // Ensure recurrence data is properly structured before saving
      let activityToUpdate: any = { ...currentActivity };

      // Convert recurrence from string to object if needed
      if (typeof activityToUpdate.recurrence === 'string') {
        try {
          activityToUpdate.recurrence = JSON.parse(activityToUpdate.recurrence);
          console.log('Parsed recurrence from string:', activityToUpdate.recurrence);
        } catch (e) {
          console.error('Error parsing recurrence JSON:', e);
          // If parsing fails, set a default object
          activityToUpdate.recurrence = {
            pattern: 'weekly',
            days: ['monday'],
            interval: 1,
            endDate: ''
          };
        }
      }

      // Make sure recurrence is properly initialized
      if (activityToUpdate.isRecurring && !activityToUpdate.recurrence) {
        activityToUpdate.recurrence = {
          pattern: 'weekly',
          days: ['monday'],
          interval: 1,
          endDate: ''
        };
      }

      // Ensure endDate is explicitly set in the recurrence object
      if (activityToUpdate.isRecurring && activityToUpdate.recurrence) {
        console.log('Recurrence object before endDate processing:', activityToUpdate.recurrence);

        // Make sure endDate is explicitly set (even if empty)
        if (!('endDate' in activityToUpdate.recurrence)) {
          console.log('Adding missing endDate property');
          activityToUpdate.recurrence.endDate = '';
        } else if (activityToUpdate.recurrence.endDate === null || activityToUpdate.recurrence.endDate === undefined) {
          console.log('Setting null/undefined endDate to empty string');
          activityToUpdate.recurrence.endDate = '';
        }

        console.log('Final recurrence object with endDate:', activityToUpdate.recurrence);
      }

      // Convert isRecurring to boolean if it's a string (can happen from form input)
      if (typeof activityToUpdate.isRecurring === 'string') {
        activityToUpdate.isRecurring = activityToUpdate.isRecurring === 'true';
      }

      console.log('Sending activity data to updateActivity:', JSON.stringify(activityToUpdate, null, 2));

      await updateActivity(activityToUpdate.id, activityToUpdate);

      // Update local state
      setActivities(activities.map(a =>
        a.id === activityToUpdate.id ? activityToUpdate : a
      ));

      // Close dialog and show success message
      setDialogOpen(false);
      setCurrentActivity(null);
      setSnackbarMessage('Activity updated successfully!');
      setSnackbarSeverity('success');
      setSnackbarOpen(true);

      // Refresh data
      fetchData();
    } catch (error) {
      console.error('Error updating activity:', error);
      setSnackbarMessage(t('calendar.errorUpdating'));
      setSnackbarSeverity('error');
      setSnackbarOpen(true);
    }
  };

  // Add the missing handler functions
  const handleRecurrencePatternChange = (pattern: 'daily' | 'weekly' | 'monthly') => {
    if (!currentActivity) return;

    const updatedRecurrence = {
      ...(currentActivity.recurrence || {}),
      pattern,
      days: pattern === 'weekly' ? ['monday'] : [],
      interval: 1 // Explicitly set interval to 1 to satisfy type requirements
    };

    setCurrentActivity({
      ...currentActivity,
      recurrence: updatedRecurrence
    });
  };

  const handleToggleDay = (day: string) => {
    if (!currentActivity || !currentActivity.recurrence) return;

    const currentDays = currentActivity.recurrence.days || [];
    const newDays = currentDays.includes(day)
      ? currentDays.filter(d => d !== day)
      : [...currentDays, day];

    setCurrentActivity({
      ...currentActivity,
      recurrence: {
        ...currentActivity.recurrence,
        days: newDays
      }
    });
  };

  if (loading) {
    return <Typography>{t('calendar.loading')}</Typography>;
  }

  if (error) {
    return <Typography color="error">{error}</Typography>;
  }

  return (
    <Box sx={{
      p: isMobile ? 1.5 : 3,
      backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#f5f5f5',
      minHeight: '100vh',
      color: theme.palette.mode === 'dark' ? '#EAEAEA' : '#333333',
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Enhanced Header */}
      <Box sx={{ mb: 3 }}>
        <Typography
          variant={isMobile ? "h5" : "h4"}
          sx={{
            fontWeight: 800,
            mb: 1,
            fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
            background: theme.palette.mode === 'dark'
              ? 'linear-gradient(135deg, #ffffff 0%, #e0e0e0 50%, #ffffff 100%)'
              : 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 50%, #EC4899 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            letterSpacing: '-0.02em',
          }}
        >
          📅 {t('calendar.title')}
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
          Manage and view all your family activities in one place
        </Typography>
      </Box>

      {/* Enhanced Controls Bar */}
      <Paper
        elevation={0}
        sx={{
          p: 2,
          mb: 3,
          backgroundColor: theme.palette.mode === 'dark' ? '#1e1e1e' : '#ffffff',
          borderRadius: 3,
          boxShadow: theme.palette.mode === 'dark'
            ? '0 2px 8px rgba(0, 0, 0, 0.3)'
            : '0 2px 8px rgba(0, 0, 0, 0.08)'
        }}
      >
        <Box sx={{
          display: 'flex',
          gap: 2,
          alignItems: 'center',
          flexWrap: 'wrap'
        }}>
          <ToggleButtonGroup
            value={activeTab}
            exclusive
            onChange={handleTabChange}
            aria-label="calendar view"
            sx={{
              backgroundColor: theme.palette.mode === 'dark' ? 'rgba(102, 126, 234, 0.15)' : 'rgba(102, 126, 234, 0.08)',
              borderRadius: '12px',
              padding: '4px',
              '& .MuiToggleButton-root': {
                color: theme.palette.mode === 'dark' ? '#EAEAEA' : 'text.primary',
                borderColor: 'transparent',
                borderRadius: '8px !important',
                fontWeight: 600,
                textTransform: 'none',
                fontSize: { xs: '0.8rem', sm: '0.875rem' },
                padding: { xs: '6px 12px', sm: '8px 16px' },
                margin: '2px',
                transition: 'all 0.2s ease',
                '&:hover': {
                  backgroundColor: theme.palette.mode === 'dark'
                    ? 'rgba(102, 126, 234, 0.25)'
                    : 'rgba(102, 126, 234, 0.15)',
                  borderColor: 'transparent',
                  transform: 'translateY(-1px)'
                },
                '&.Mui-selected': {
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  borderColor: 'transparent',
                  boxShadow: '0 2px 8px rgba(102, 126, 234, 0.4)',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                    boxShadow: '0 4px 12px rgba(102, 126, 234, 0.5)',
                  }
                }
              }
            }}
          >
            <ToggleButton value={0} aria-label="daily view">
              {t('calendar.daily')}
            </ToggleButton>
            <ToggleButton value={1} aria-label="weekly view">
              {t('calendar.weekly')}
            </ToggleButton>
            <ToggleButton value={2} aria-label="monthly view">
              {t('calendar.monthly')}
            </ToggleButton>
          </ToggleButtonGroup>

          <Box sx={{ flexGrow: 1 }} />

          <Button
            variant="outlined"
            startIcon={<FullscreenIcon sx={{ fontSize: isMobile ? 18 : 20 }} />}
            onClick={() => navigate('/calendar/fullscreen')}
            size={isMobile ? 'small' : 'medium'}
            sx={{
              borderRadius: 2,
              fontWeight: 600,
              textTransform: 'none',
              fontSize: isMobile ? '0.8rem' : '0.875rem',
              px: isMobile ? 2 : 2.5,
              py: isMobile ? 0.75 : 1,
              mr: 1,
              borderColor: 'primary.main',
              color: 'primary.main',
              '&:hover': {
                borderColor: 'primary.dark',
                backgroundColor: 'rgba(33, 150, 243, 0.1)',
                transform: 'translateY(-1px)',
              },
              transition: 'all 0.2s ease'
            }}
          >
            {isMobile ? 'Full' : 'Full Screen'}
          </Button>

          <Button
            variant="contained"
            startIcon={<PdfIcon sx={{ fontSize: isMobile ? 18 : 20 }} />}
            onClick={() => setShowPDF(true)}
            size={isMobile ? 'small' : 'medium'}
            sx={{
              borderRadius: 2,
              fontWeight: 600,
              textTransform: 'none',
              fontSize: isMobile ? '0.8rem' : '0.875rem',
              px: isMobile ? 2 : 2.5,
              py: isMobile ? 0.75 : 1,
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              whiteSpace: 'nowrap',
              boxShadow: '0 2px 8px rgba(102, 126, 234, 0.3)',
              '&:hover': {
                background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                boxShadow: '0 4px 12px rgba(102, 126, 234, 0.4)',
                transform: 'translateY(-1px)',
              },
              transition: 'all 0.2s ease'
            }}
          >
            {isMobile ? 'PDF' : t('calendar.exportPDF')}
          </Button>
        </Box>
      </Paper>

      <Box sx={{
        flexGrow: 1,
        minHeight: 0,
        '& .fc': {
          height: 'auto'
        }
      }}>
        {activeTab === 0 && (
          <Paper sx={{
            p: isMobile ? 2 : 3,
            minHeight: '500px',
            backgroundColor: theme.palette.mode === 'dark' ? '#1e1e1e' : '#ffffff',
            borderRadius: 3,
            boxShadow: theme.palette.mode === 'dark'
              ? '0 4px 20px rgba(0, 0, 0, 0.3)'
              : '0 4px 20px rgba(0, 0, 0, 0.08)',
            border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`
          }}>
            {/* Header: Date and Navigation */}
            <Box sx={{
              display: 'flex',
              flexDirection: isMobile ? 'column' : 'row',
              justifyContent: 'space-between',
              alignItems: isMobile ? 'flex-start' : 'center',
              mb: 2,
              gap: 2
            }}>
              <Box>
                <Typography variant="h6" sx={{ mb: 0.5, fontWeight: 600, color: 'primary.main' }}>
                  {t('calendar.activitiesFor')}: {formatDate(currentDate)}
                </Typography>
              </Box>
              <ButtonGroup
                size="small"
                variant="outlined"
                sx={{
                  '& .MuiButton-root': {
                    borderRadius: '6px',
                    fontWeight: 500,
                    textTransform: 'none',
                    fontSize: '0.75rem',
                    padding: '4px 8px',
                    minWidth: '32px',
                    borderColor: 'primary.main',
                    color: 'primary.main',
                    '&:hover': {
                      backgroundColor: 'rgba(33, 150, 243, 0.08)',
                      borderColor: 'primary.main',
                    },
                    '&:not(:last-child)': {
                      borderRightColor: 'primary.main',
                    }
                  }
                }}
              >
                <Button onClick={() => navigateWeek(-1)}>‹</Button>
                <Button onClick={() => resetToCurrentWeek()}>{t('calendar.today')}</Button>
                <Button onClick={() => navigateWeek(1)}>›</Button>
              </ButtonGroup>
            </Box>

            {/* Filters: Time Period Chips and Hide Empty Slots Switch */}
            <Box sx={{
              display: 'flex',
              flexDirection: isMobile ? 'column' : 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              mb: 2,
              gap: 1,
              flexWrap: 'wrap'
            }}>
              <Stack direction="row" spacing={1} sx={{ mb: isMobile ? 1 : 0, flexWrap: 'wrap', gap: 1 }}>
                {timePeriods.map(period => (
                  <Chip
                    key={period.value}
                    label={period.label}
                    onClick={() => handleTimePeriodChange(period.value)}
                    color={timePeriod === period.value ? "primary" : "default"}
                    variant={timePeriod === period.value ? "filled" : "outlined"}
                    sx={{
                      mb: isMobile ? 1 : 0,
                      borderRadius: '8px',
                      fontWeight: 500,
                      fontSize: '0.8rem',
                      '&.MuiChip-filled': {
                        backgroundColor: 'primary.main',
                        color: 'white',
                        '&:hover': {
                          backgroundColor: 'primary.dark',
                        }
                      },
                      '&.MuiChip-outlined': {
                        borderColor: 'primary.main',
                        color: 'primary.main',
                        '&:hover': {
                          backgroundColor: 'rgba(33, 150, 243, 0.1)',
                        }
                      }
                    }}
                  />
                ))}
              </Stack>
              <FormControlLabel
                control={
                  <Switch
                    checked={collapseEmpty}
                    onChange={(e) => setCollapseEmpty(e.target.checked)}
                    color="primary"
                    size="small"
                  />
                }
                label={t('calendar.hideEmptySlots')}
                sx={{ ml: 0 }}
              />
            </Box>

            {/* Daily Schedule Table */}
            <TableContainer component={Paper} sx={{
              '& .MuiTableCell-root': {
                padding: isMobile ? '6px 4px' : '8px 16px',
                fontSize: isMobile ? '0.75rem' : '0.875rem'
              },
              backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff'
            }}>
              <Table stickyHeader size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{
                      minWidth: isMobile ? 60 : 80,
                      fontWeight: 'bold',
                      backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff'
                    }}>{t('calendar.time')}</TableCell>
                    <TableCell sx={{
                      minWidth: isMobile ? 80 : 120,
                      fontWeight: 'bold',
                      textAlign: 'center',
                      backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff'
                    }}>
                      {format(currentDate, 'eeee, MMM d')}
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {visibleTimeSlots.length > 0 ? (
                    visibleTimeSlots.map((timeSlot) => {
                      // upcomingActivities are already filtered for the current day
                      const activitiesInSlot = upcomingActivities.filter(activity => {
                        if (typeof activity.startTime === 'string' && typeof activity.endTime === 'string') {
                          // Extract hour from activity start/end times and time slot
                          const slotHour = parseInt(timeSlot.time24h.split(':')[0]);
                          const activityStartHour = parseInt(activity.startTime.split(':')[0]);
                          const activityEndHour = parseInt(activity.endTime.split(':')[0]);

                          // Check if this time slot falls within the activity's time range
                          return slotHour >= activityStartHour && slotHour < activityEndHour;
                        }
                        return false;
                      });

                      return (
                        <TableRow key={timeSlot.time24h} sx={{
                          '&:nth-of-type(even)': {
                            backgroundColor: theme.palette.mode === 'dark' ? '#1a1a1a' : '#f5f5f5'
                          },
                          backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff'
                        }}>
                          <TableCell sx={{
                            fontWeight: 'medium',
                            whiteSpace: 'nowrap',
                            backgroundColor: 'transparent'
                          }}>
                            {timeSlot.displayTime}
                          </TableCell>
                          <TableCell align="center" sx={{
                            backgroundColor: 'transparent',
                            padding: 1,
                            minHeight: '80px',
                            verticalAlign: 'top',
                            border: '1px solid',
                            borderColor: theme.palette.mode === 'dark' ? '#555' : '#ddd'
                          }}>
                            {activitiesInSlot.length > 0 ? (
                              <Box sx={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 0.5,
                                width: '100%',
                                maxHeight: '250px',
                                overflowY: activitiesInSlot.length > 3 ? 'auto' : 'visible',
                                '&::-webkit-scrollbar': {
                                  width: '4px',
                                },
                                '&::-webkit-scrollbar-thumb': {
                                  backgroundColor: 'rgba(0,0,0,0.3)',
                                  borderRadius: '2px',
                                }
                              }}>
                                {activitiesInSlot.map((activity, idx) => {
                                  const activityColor = getActivityColor(activity, children);
                                  const isGradient = activityColor.includes('gradient');

                                  return (
                                    <Box
                                      key={`${activity.id}-${idx}`}
                                      onClick={() => handleActivityClick(activity)}
                                      sx={{
                                        p: 1.5,
                                        background: isGradient ? activityColor : 'none',
                                        backgroundColor: isGradient ? 'transparent' : (activity.colorCode || activity.color || theme.palette.primary.main),
                                        color: '#ffffff',
                                        borderRadius: 2,
                                        cursor: 'pointer',
                                        minHeight: '50px',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        justifyContent: 'center',
                                        border: isGradient ? '2px solid rgba(255,255,255,0.4)' : 'none',
                                        boxShadow: isGradient ? '0 3px 10px rgba(102,126,234,0.4)' : '0 2px 8px rgba(0,0,0,0.15)',
                                        transition: 'all 0.2s ease',
                                        '&:hover': {
                                          transform: 'translateY(-2px)',
                                          boxShadow: isGradient ? '0 5px 15px rgba(102,126,234,0.6)' : '0 4px 12px rgba(0,0,0,0.25)',
                                          filter: 'brightness(1.1)',
                                        }
                                      }}
                                    >
                                      <Typography variant="body2" sx={{
                                        fontWeight: 'bold',
                                        fontSize: '0.9rem',
                                        lineHeight: 1.2,
                                        marginBottom: 0.5
                                      }}>
                                        {activity.title}
                                      </Typography>
                                      <Typography variant="caption" sx={{
                                        fontSize: '0.75rem',
                                        opacity: 0.9
                                      }}>
                                        {activity.childName}
                                      </Typography>
                                      <Typography variant="caption" sx={{
                                        fontSize: '0.7rem',
                                        opacity: 0.8,
                                        marginTop: 0.5
                                      }}>
                                        {formatInnerTime(activity.startTime)}-{formatInnerTime(activity.endTime)}
                                      </Typography>
                                    </Box>
                                  );
                                })}
                              </Box>
                            ) : null}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={2} align="center" sx={{ py: 4 }}>
                        <Typography variant="body2" color="text.secondary">
                          {t('calendar.noActivitiesScheduledFor')} {formatDate(currentDate)}
                          {collapseEmpty && ` ${t('calendar.duringThisPeriod')}`}.
                        </Typography>
                        {collapseEmpty && (
                          <Button
                            size="small"
                            variant="contained"
                            sx={{
                              mt: 1,
                              borderRadius: '8px',
                              fontWeight: 500,
                              textTransform: 'none',
                              boxShadow: 'none',
                              backgroundColor: 'primary.main',
                              color: 'white',
                              '&:hover': {
                                backgroundColor: 'primary.dark',
                                boxShadow: '0 2px 8px rgba(33, 150, 243, 0.3)',
                              }
                            }}
                            onClick={() => setCollapseEmpty(false)}
                          >
                            {t('calendar.showAllTimeSlots')}
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        )}

        {activeTab === 1 && (
          <Paper sx={{
            p: isMobile ? 1 : 2,
            minHeight: '400px',
            backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff',
            boxShadow: theme.palette.mode === 'dark'
              ? '0 4px 20px rgba(0, 0, 0, 0.25)'
              : '0 4px 20px rgba(0, 0, 0, 0.05)'
          }}>
            <Box sx={{
              display: 'flex',
              flexDirection: isMobile ? 'column' : 'row',
              justifyContent: 'space-between',
              alignItems: isMobile ? 'flex-start' : 'center',
              mb: 2,
              gap: 2
            }}>
              <Box>
                <Typography variant="h6" sx={{ mb: 0.5, fontWeight: 600, color: 'primary.main' }}>
                  {t('calendar.weeklySchedule')}
                </Typography>
                <Typography variant="subtitle2" color="text.secondary" sx={{ fontWeight: 500 }}>
                  {getWeekDateRange()}
                </Typography>
              </Box>

              <ButtonGroup
                size="small"
                variant="outlined"
                sx={{
                  '& .MuiButton-root': {
                    borderRadius: '6px',
                    fontWeight: 500,
                    textTransform: 'none',
                    fontSize: '0.75rem',
                    padding: '4px 12px',
                    minWidth: '36px',
                    borderColor: 'primary.main',
                    color: 'primary.main',
                    '&:hover': {
                      backgroundColor: 'rgba(33, 150, 243, 0.08)',
                      borderColor: 'primary.main',
                    },
                    '&:disabled': {
                      borderColor: 'rgba(33, 150, 243, 0.3)',
                      color: 'rgba(33, 150, 243, 0.5)',
                      backgroundColor: 'transparent'
                    },
                    '&:not(:last-child)': {
                      borderRightColor: 'primary.main',
                    }
                  }
                }}
              >
                <Button onClick={() => navigateWeek(-1)}>‹ {t('calendar.prev')}</Button>
                <Button onClick={resetToCurrentWeek} disabled={currentWeekOffset === 0}>{t('calendar.thisWeek')}</Button>
                <Button onClick={() => navigateWeek(1)}>{t('calendar.next')} ›</Button>
              </ButtonGroup>
            </Box>

            <Box sx={{
              display: 'flex',
              flexDirection: isMobile ? 'column' : 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              mb: 2,
              gap: 1,
              flexWrap: 'wrap'
            }}>
              <Stack direction="row" spacing={1} sx={{ mb: isMobile ? 1 : 0, flexWrap: 'wrap', gap: 1 }}>
                {timePeriods.map(period => (
                  <Chip
                    key={period.value}
                    label={period.label}
                    onClick={() => handleTimePeriodChange(period.value)}
                    color={timePeriod === period.value ? "primary" : "default"}
                    variant={timePeriod === period.value ? "filled" : "outlined"}
                    sx={{
                      mb: isMobile ? 1 : 0,
                      borderRadius: '8px',
                      fontWeight: 500,
                      fontSize: '0.8rem',
                      '&.MuiChip-filled': {
                        backgroundColor: 'primary.main',
                        color: 'white',
                        '&:hover': {
                          backgroundColor: 'primary.dark',
                        }
                      },
                      '&.MuiChip-outlined': {
                        borderColor: 'primary.main',
                        color: 'primary.main',
                        '&:hover': {
                          backgroundColor: 'rgba(33, 150, 243, 0.1)',
                        }
                      }
                    }}
                  />
                ))}
              </Stack>

              <FormControlLabel
                control={
                  <Switch
                    checked={collapseEmpty}
                    onChange={(e) => setCollapseEmpty(e.target.checked)}
                    color="primary"
                    size="small"
                  />
                }
                label={t('calendar.hideEmptySlots')}
                sx={{ ml: 0 }}
              />
            </Box>

            <TableContainer component={Paper} sx={{
              '& .MuiTableCell-root': {
                padding: isMobile ? '6px 4px' : '8px 16px',
                fontSize: isMobile ? '0.75rem' : '0.875rem'
              },
              backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff'
            }}>
              <Table stickyHeader size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{
                      minWidth: isMobile ? 60 : 80,
                      fontWeight: 'bold',
                      backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff'
                    }}>{t('calendar.time')}</TableCell>
                    {(isMobile ? shortDaysOfWeek : daysOfWeek).map((day) => (
                      <TableCell key={day} sx={{
                        minWidth: isMobile ? 80 : 120,
                        fontWeight: 'bold',
                        textAlign: 'center',
                        backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff'
                      }}>
                        {day}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {visibleTimeSlots.length > 0 ? (
                    visibleTimeSlots.map((timeSlot) => (
                      <TableRow key={timeSlot.time24h} sx={{
                        '&:nth-of-type(even)': {
                          backgroundColor: theme.palette.mode === 'dark' ? '#1a1a1a' : '#f5f5f5'
                        },
                        backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff'
                      }}>
                        <TableCell sx={{
                          fontWeight: 'medium',
                          whiteSpace: 'nowrap',
                          backgroundColor: 'transparent'
                        }}>
                          {timeSlot.displayTime}
                        </TableCell>
                        {daysOfWeek.map((day) => {
                          const activities = getActivitiesForTimeSlot(day, timeSlot, adjustedActivities);
                          return (
                            <TableCell key={`${day}-${timeSlot.time24h}`}
                              align="center"
                              sx={{
                                backgroundColor: 'transparent',
                                position: 'relative',
                                minHeight: '50px',
                                border: '1px solid',
                                borderColor: theme.palette.mode === 'dark' ? '#333' : '#e0e0e0',
                                padding: 0.5
                              }}
                            >
                              {activities.length > 0 ? (
                                <Box sx={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: 0.5,
                                  width: '100%',
                                  maxHeight: '200px',
                                  overflowY: activities.length > 3 ? 'auto' : 'visible',
                                  '&::-webkit-scrollbar': {
                                    width: '4px',
                                  },
                                  '&::-webkit-scrollbar-thumb': {
                                    backgroundColor: 'rgba(0,0,0,0.3)',
                                    borderRadius: '2px',
                                  }
                                }}>
                                  {activities.map((activity, idx) => {
                                    const activityColor = getActivityColor(activity, children);
                                    const isGradient = activityColor.includes('gradient');

                                    return (
                                      <Box
                                        key={`${activity.id}-${idx}`}
                                        onClick={() => handleActivityClick(activity)}
                                        sx={{
                                          p: 0.8,
                                          background: isGradient ? activityColor : 'none',
                                          backgroundColor: isGradient ? 'transparent' : (activity.colorCode || activity.color || theme.palette.primary.main),
                                          color: '#ffffff',
                                          borderRadius: 1.5,
                                          fontSize: isMobile ? '0.6rem' : '0.7rem',
                                          cursor: 'pointer',
                                          minHeight: '35px',
                                          display: 'flex',
                                          flexDirection: 'column',
                                          justifyContent: 'center',
                                          border: isGradient ? '2px solid rgba(255,255,255,0.4)' : '1px solid rgba(255,255,255,0.2)',
                                          boxShadow: isGradient ? '0 2px 8px rgba(102,126,234,0.4)' : '0 1px 3px rgba(0,0,0,0.1)',
                                          transition: 'all 0.2s ease',
                                          '&:hover': {
                                            transform: 'scale(1.02)',
                                            boxShadow: isGradient ? '0 4px 12px rgba(102,126,234,0.6)' : '0 2px 6px rgba(0,0,0,0.2)',
                                            filter: 'brightness(1.1)',
                                          }
                                        }}
                                      >
                                        <Typography variant="caption" sx={{
                                          fontWeight: 'bold',
                                          display: 'block',
                                          lineHeight: 1.1,
                                          marginBottom: 0.2
                                        }}>
                                          {activity.title}
                                        </Typography>
                                        {!isMobile && (
                                          <Typography variant="caption" sx={{
                                            display: 'block',
                                            opacity: 0.8,
                                            fontSize: '0.55rem'
                                          }}>
                                            {activity.childName}
                                          </Typography>
                                        )}
                                        <Typography variant="caption" sx={{
                                          display: 'block',
                                          opacity: 0.9,
                                          fontSize: '0.55rem',
                                          mt: 0.2
                                        }}>
                                          {activity.startTime} - {activity.endTime}
                                        </Typography>
                                      </Box>
                                    );
                                  })}
                                </Box>
                              ) : (
                                <Box sx={{
                                  minHeight: '35px',
                                  backgroundColor: theme.palette.mode === 'dark' ? '#1a1a1a' : '#f9f9f9',
                                  borderRadius: 1,
                                  border: '1px dashed',
                                  borderColor: theme.palette.mode === 'dark' ? '#333' : '#ddd',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center'
                                }}>
                                  <Typography variant="caption" sx={{
                                    color: theme.palette.mode === 'dark' ? '#666' : '#999',
                                    fontSize: '0.5rem'
                                  }}>
                                    -
                                  </Typography>
                                </Box>
                              )}
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                        <Typography variant="body2" color="text.secondary">
                          {t('calendar.noActivitiesDuringPeriod')}
                        </Typography>
                        <Button
                          size="small"
                          variant="contained"
                          sx={{
                            mt: 1,
                            borderRadius: '8px',
                            fontWeight: 500,
                            textTransform: 'none',
                            boxShadow: 'none',
                            backgroundColor: 'primary.main',
                            color: 'white',
                            '&:hover': {
                              backgroundColor: 'primary.dark',
                              boxShadow: '0 2px 8px rgba(33, 150, 243, 0.3)',
                            }
                          }}
                          onClick={() => setCollapseEmpty(false)}
                        >
                          {t('calendar.showAllTimeSlots')}
                        </Button>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        )}

        {activeTab === 2 && (() => {
          console.log('[Calendar] Monthly view - passing calendarActivities:', calendarActivities.length, calendarActivities);
          return (
            <Paper sx={{
              p: isMobile ? 2 : 3,
              minHeight: '600px',
              backgroundColor: theme.palette.mode === 'dark' ? '#1e1e1e' : '#ffffff',
              borderRadius: 3,
              boxShadow: theme.palette.mode === 'dark'
                ? '0 4px 20px rgba(0, 0, 0, 0.3)'
                : '0 4px 20px rgba(0, 0, 0, 0.08)',
              border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
              '& .fc-theme-standard .fc-scrollgrid, & .fc-theme-standard td, & .fc-theme-standard th': {
                borderColor: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.12)'
              },
              '& .fc-day': {
                backgroundColor: theme.palette.mode === 'dark' ? '#1e1e1e' : '#ffffff',
                transition: 'background-color 0.2s ease',
                '&:hover': {
                  backgroundColor: theme.palette.mode === 'dark' ? '#2a2a2a' : '#f5f5f5'
                }
              },
              '& .fc-day-other': {
                backgroundColor: theme.palette.mode === 'dark' ? '#1a1a1a' : '#fafafa'
              },
              '& .fc-event': {
                borderRadius: '6px',
                border: 'none',
                padding: '2px 4px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                '&:hover': {
                  transform: 'scale(1.02)',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)'
                }
              }
            }}>
              <CalendarView
                activities={calendarActivities}
                childProfiles={children}
                onEventClick={handleEventClick}
                onEventDrop={handleEventDrop}
              />
            </Paper>
          );
        })()}
      </Box>

      {/* Modern PDF Export Dialog */}
      <Dialog
        open={showPDF}
        onClose={() => {
          if (!isExporting) {
            setShowPDF(false);
            setExportError(null);
          }
        }}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: isMobile ? 2 : 3,
            m: isMobile ? 1 : 2,
            maxWidth: isMobile ? '95%' : '500px'
          }
        }}
      >
        <DialogTitle sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          pb: 1,
          borderBottom: `1px solid ${theme.palette.divider}`
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <PdfIcon color="primary" sx={{ fontSize: isMobile ? 24 : 28 }} />
            <Typography variant={isMobile ? 'h6' : 'h5'} sx={{ fontWeight: 600 }}>
              {t('calendar.pdfExportTitle')}
            </Typography>
          </Box>
          {!isExporting && (
            <IconButton
              onClick={() => {
                setShowPDF(false);
                setExportError(null);
              }}
              size="small"
              sx={{
                color: 'text.secondary',
                '&:hover': { backgroundColor: 'action.hover' }
              }}
            >
              <CloseIcon />
            </IconButton>
          )}
        </DialogTitle>

        <DialogContent sx={{ pt: 3, pb: 2 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
            {isExporting ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <CircularProgress size={isMobile ? 48 : 56} thickness={4} />
                <Typography variant="body1" sx={{ mt: 3, fontWeight: 500, color: 'primary.main' }}>
                  {t('calendar.generatingPDF')}
                </Typography>
                <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
                  This may take a few seconds...
                </Typography>
              </Box>
            ) : exportError ? (
              <Box sx={{ textAlign: 'center', py: 3 }}>
                <Box sx={{
                  width: 64,
                  height: 64,
                  borderRadius: '50%',
                  backgroundColor: 'error.light',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mx: 'auto',
                  mb: 2
                }}>
                  <Typography sx={{ fontSize: 32 }}>⚠️</Typography>
                </Box>
                <Typography color="error" variant="h6" sx={{ mb: 1, fontWeight: 600 }}>
                  {t('calendar.pdfError')}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  {exportError}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Please try again later or contact support if the issue persists.
                </Typography>
              </Box>
            ) : (
              <>
                <Box sx={{
                  width: '100%',
                  p: isMobile ? 2 : 3,
                  backgroundColor: theme.palette.mode === 'dark' ? 'rgba(33, 150, 243, 0.1)' : 'rgba(33, 150, 243, 0.05)',
                  borderRadius: 2,
                  border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(33, 150, 243, 0.2)' : 'rgba(33, 150, 243, 0.1)'}`
                }}>
                  <Typography variant="body1" align="center" sx={{ mb: 2, fontWeight: 500 }}>
                    {t('calendar.pdfExportDesc')}
                  </Typography>

                  <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {/* Orientation Selection */}
                    <Box>
                      <Typography variant="subtitle2" gutterBottom>Orientation</Typography>
                      <ToggleButtonGroup
                        value={pdfOrientation}
                        exclusive
                        onChange={(e, val) => val && setPdfOrientation(val)}
                        fullWidth
                        size="small"
                      >
                        <ToggleButton value="portrait">Portrait (A4)</ToggleButton>
                        <ToggleButton value="landscape">Landscape (16:9)</ToggleButton>
                      </ToggleButtonGroup>
                    </Box>

                    {/* Layout Selection */}
                    <Box>
                      <Typography variant="subtitle2" gutterBottom>Layout Style</Typography>
                      <ToggleButtonGroup
                        value={pdfLayout}
                        exclusive
                        onChange={(e, val) => val && setPdfLayout(val)}
                        fullWidth
                        size="small"
                      >
                        <ToggleButton value="list">List View</ToggleButton>
                        <ToggleButton value="grid">Timetable Grid</ToggleButton>
                      </ToggleButtonGroup>
                    </Box>
                  </Box>

                  <Box sx={{

                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1.5,
                    mt: 2
                  }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Box sx={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        backgroundColor: 'primary.main'
                      }} />
                      <Typography variant="body2" color="text.secondary">
                        Optimized A4 layout for printing
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Box sx={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        backgroundColor: 'primary.main'
                      }} />
                      <Typography variant="body2" color="text.secondary">
                        Organized by day with clear time slots
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Box sx={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        backgroundColor: 'primary.main'
                      }} />
                      <Typography variant="body2" color="text.secondary">
                        Includes all activity details and locations
                      </Typography>
                    </Box>
                  </Box>
                </Box>

                <Button
                  variant="contained"
                  color="primary"
                  size={isMobile ? 'medium' : 'large'}
                  startIcon={<DownloadIcon />}
                  fullWidth={isMobile}
                  onClick={async () => {
                    try {
                      setIsExporting(true);
                      console.log('=== PDF EXPORT DEBUG ===');
                      console.log('activeTab:', activeTab);
                      console.log('view mode:', activeTab === 0 ? 'daily' : activeTab === 1 ? 'weekly' : 'monthly');

                      // UNIFIED DATA FLOW: Use the same activities that the calendar display uses
                      // This ensures PDF export shows exactly what the user sees in the calendar
                      let activitiesForPDF: Activity[];

                      if (activeTab === 0) {
                        // Daily view: Use upcomingActivities (same as calendar display)
                        activitiesForPDF = upcomingActivities;
                        console.log('PDF DAILY: Using upcomingActivities:', activitiesForPDF.length, 'activities');
                      } else if (activeTab === 1) {
                        // Weekly view: Expand recurring activities for the current week
                        const today = new Date();
                        const currentDayOfWeek = today.getDay(); // 0=Sunday, 1=Monday, ..., 6=Saturday

                        console.log('PDF WEEKLY: Today is:', format(today, 'yyyy-MM-dd EEEE'));
                        console.log('PDF WEEKLY: Today getDay():', currentDayOfWeek);

                        // Calculate Monday of current week (considering week offset)
                        // If today is Sunday (0), we want to go back 6 days to get Monday
                        // If today is Monday (1), we want to go back 0 days
                        // If today is Saturday (6), we want to go back 5 days
                        const daysFromMonday = currentDayOfWeek === 0 ? 6 : currentDayOfWeek - 1;
                        const weekStart = new Date(today);
                        weekStart.setDate(today.getDate() - daysFromMonday + (currentWeekOffset * 7));
                        weekStart.setHours(0, 0, 0, 0);

                        console.log('PDF WEEKLY: Days from Monday:', daysFromMonday);
                        console.log('PDF WEEKLY: Current week offset:', currentWeekOffset);
                        console.log('PDF WEEKLY: Week start (Monday):', format(weekStart, 'yyyy-MM-dd EEEE'));
                        console.log('PDF WEEKLY: Week start getDay():', weekStart.getDay());
                        console.log('PDF WEEKLY: Before expansion:', adjustedActivities.length, 'activities');

                        // Log what we're passing in
                        adjustedActivities.forEach((act, i) => {
                          console.log(`PDF WEEKLY: Input activity ${i}:`, act.title, 'isRecurring:', act.isRecurring, 'days:', act.recurrence?.days);
                        });

                        activitiesForPDF = expandRecurringActivitiesForWeek(adjustedActivities, weekStart);
                        console.log('PDF WEEKLY: After expansion:', activitiesForPDF.length, 'activities');

                        // Log what we got back
                        activitiesForPDF.forEach((act, i) => {
                          const actDate = new Date(act.date);
                          console.log(`PDF WEEKLY: Output activity ${i}:`, act.title, 'date:', act.date, 'day:', format(actDate, 'EEEE'), 'getDay():', actDate.getDay());
                        });
                      } else {
                        // Monthly view: Use adjustedActivities (same as calendar display)
                        activitiesForPDF = adjustedActivities;
                        console.log('PDF MONTHLY: Using adjustedActivities:', activitiesForPDF.length, 'activities');
                      }

                      console.log('Final PDF activities count:', activitiesForPDF.length);
                      console.log('Final PDF activities:', activitiesForPDF);
                      console.log('=========================');
                      await handlePDFDownload(activitiesForPDF, activeTab === 0 ? 'daily' : activeTab === 1 ? 'weekly' : 'monthly');
                      setSnackbarMessage(t('calendar.pdfDownloadSuccess'));
                      setSnackbarSeverity('success');
                      setSnackbarOpen(true);
                      setShowPDF(false);
                    } catch (error) {
                      console.error('Failed to generate PDF:', error);
                      setExportError(error instanceof Error ? error.message : 'Unknown error');
                    } finally {
                      setIsExporting(false);
                    }
                  }}
                  sx={{
                    mt: 2,
                    py: isMobile ? 1.5 : 1.8,
                    px: isMobile ? 3 : 4,
                    borderRadius: 2,
                    fontWeight: 600,
                    fontSize: isMobile ? '0.95rem' : '1rem',
                    textTransform: 'none',
                    boxShadow: '0 4px 12px rgba(33, 150, 243, 0.3)',
                    '&:hover': {
                      boxShadow: '0 6px 16px rgba(33, 150, 243, 0.4)',
                      transform: 'translateY(-1px)',
                    },
                    transition: 'all 0.2s ease'
                  }}
                >
                  {t('calendar.downloadPDF')}
                </Button>
              </>
            )}
          </Box>
        </DialogContent>

        {!isExporting && !exportError && (
          <DialogActions sx={{
            px: isMobile ? 2 : 3,
            py: isMobile ? 1.5 : 2,
            borderTop: `1px solid ${theme.palette.divider}`
          }}>
            <Button
              onClick={() => {
                setShowPDF(false);
                setExportError(null);
              }}
              sx={{
                textTransform: 'none',
                fontWeight: 500,
                color: 'text.secondary',
                '&:hover': {
                  backgroundColor: 'action.hover'
                }
              }}
            >
              {t('calendar.close')}
            </Button>
          </DialogActions>
        )}
      </Dialog>

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbarOpen}
        autoHideDuration={5000}
        onClose={() => setSnackbarOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSnackbarOpen(false)}
          severity={snackbarSeverity}
          variant="filled"
        >
          {snackbarMessage}
        </Alert>
      </Snackbar>

      {/* Render the activity form dialog if needed */}
      {
        dialogOpen && currentActivity && (
          <ActivityFormDialog
            open={dialogOpen}
            onClose={() => {
              setDialogOpen(false);
              setCurrentActivity(null);
            }}
            activity={currentActivity}
            onSubmit={handleEditActivity}
            title={isEditMode ? t('calendar.editActivity') : t('calendar.addActivity')}
            handleInputChange={handleActivityInputChange}
            handleSelectChange={handleActivitySelectChange}
            children={children}
            onRecurrencePatternChange={handleRecurrencePatternChange}
            onToggleDay={handleToggleDay}
            weekdays={weekdays}
            isAdd={!isEditMode}
          />
        )
      }
    </Box >
  );
};

export default Calendar; 