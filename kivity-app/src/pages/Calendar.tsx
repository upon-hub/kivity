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
  Alert,
  Tooltip,
  Fab
} from '@mui/material';
import CalendarView from '../components/Calendar/CalendarView';
import { useCalendarEvents } from '../hooks/useCalendarEvents';
import { AccessTime as TimeIcon, PictureAsPdf as PdfIcon, Close as CloseIcon, GetApp as DownloadIcon, Fullscreen as FullscreenIcon, Add as AddIcon, CalendarMonth as CalendarMonthIcon } from '@mui/icons-material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { getAllAccessibleChildProfiles } from '../services/childProfileService';
import { getAllAccessibleActivities, createActivity } from '../services/activityService';
import { Activity, UpdateActivityData, CreateActivityData } from '../types/activity';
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
const getUpcomingActivities = (activities: Activity[]): Activity[] => {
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

  const matchingActivities = activitiesData.filter(activity => {
    // Check for recurring activities
    if (activity.isRecurring && activity.recurrence) {
      const recurrence = activity.recurrence;

      // For weekly recurrence, check if this day is in the selected days
      if (recurrence.pattern === 'weekly' && Array.isArray(recurrence.days)) {
        // Make case-insensitive comparison
        const normalizedRecurrenceDays = recurrence.days.map(d => d.toLowerCase());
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
const formatDate = (date: Date, t: (key: string) => string, options = {}): string => {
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
      recurrence.days.forEach(dayName => {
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
const handlePDFDownload = async (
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

// Create a blank activity stub for quick-add
const createBlankActivity = (date: string, userId: string): Activity => ({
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

  // Feature 2: Child filter state
  const [selectedChildFilter, setSelectedChildFilter] = useState<string>('all');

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
  }, [user]);

  // REMOVED: generateWeeklyActivitiesForPDF function
  // This function was duplicating logic and causing the PDF export issues.
  // We now use the same data flow as the calendar display for consistency.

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

  // Feature 1: Conflict detection — split into same-child (true conflict) vs cross-child (travel warning)
  const { conflictIds, travelWarningIds, travelWarningTooltips } = useMemo(() => {
    const conflicts = new Set<string>();
    const travelWarnings = new Set<string>();
    const warningTooltips = new Map<string, string>();

    const getChildIds = (activity: Activity): string[] => {
      if (activity.children && activity.children.length > 0) return activity.children;
      if (activity.childId) return [activity.childId];
      return [];
    };

    // Determine the visible date range so recurring activities are expanded
    // to their actual occurrence dates before conflict comparison.
    let rangeStart: Date;
    let rangeEnd: Date;
    if (activeTab === 0) {
      rangeStart = new Date(currentDate);
      rangeEnd = new Date(currentDate);
    } else if (activeTab === 1) {
      const dow = currentDate.getDay(); // 0 = Sunday
      const mondayOffset = dow === 0 ? -6 : 1 - dow;
      rangeStart = new Date(currentDate);
      rangeStart.setDate(currentDate.getDate() + mondayOffset);
      rangeEnd = new Date(rangeStart);
      rangeEnd.setDate(rangeStart.getDate() + 6);
    } else {
      rangeStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      rangeEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
    }
    rangeStart.setHours(0, 0, 0, 0);
    rangeEnd.setHours(0, 0, 0, 0);

    // Expand recurring activities into concrete date instances within the visible range.
    // Non-recurring activities are kept as-is (their date is already concrete).
    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const expanded: Activity[] = [];
    for (const activity of childFilteredActivities) {
      if (!activity.isRecurring || !activity.recurrence) {
        expanded.push(activity);
        continue;
      }
      const { pattern, days, endDate: recEnd } = activity.recurrence;
      const recEndDate = recEnd ? (() => { const d = new Date(recEnd); d.setHours(0, 0, 0, 0); return d; })() : null;
      const cursor = new Date(rangeStart);
      while (cursor <= rangeEnd) {
        if (recEndDate && cursor > recEndDate) break;
        let matches = false;
        if (pattern === 'daily') {
          matches = true;
        } else if (pattern === 'weekly' && Array.isArray(days)) {
          const cursorDayName = dayNames[cursor.getDay()];
          matches = days.map((d: string) => d.toLowerCase()).includes(cursorDayName);
        } else if (pattern === 'monthly') {
          const origDate = new Date(activity.date);
          matches = cursor.getDate() === origDate.getDate();
        }
        if (matches) {
          expanded.push({ ...activity, date: format(cursor, 'yyyy-MM-dd') });
        }
        cursor.setDate(cursor.getDate() + 1);
      }
    }

    // Deduplicate co-parent copies: same date + times + sorted children + title = same logical activity
    const dedupMap = new Map<string, Activity>();
    for (const activity of expanded) {
      const childIds = [...getChildIds(activity)].sort().join(',');
      const key = `${activity.date}|${activity.startTime}|${activity.endTime}|${childIds}|${activity.title}`;
      if (!dedupMap.has(key)) {
        dedupMap.set(key, activity);
      }
    }
    const list = Array.from(dedupMap.values());

    list.forEach((a, i) => {
      list.forEach((b, j) => {
        if (i >= j) return;
        if (a.date !== b.date) return;
        if (!a.startTime || !b.startTime || !a.endTime || !b.endTime) return;
        // Check time overlap
        if (!(a.startTime < b.endTime && a.endTime > b.startTime)) return;

        const aChildren = getChildIds(a);
        const bChildren = getChildIds(b);
        const sharesChild = aChildren.some(id => bChildren.includes(id));

        if (sharesChild) {
          // Same child double-booked — hard conflict
          if (a.id) conflicts.add(a.id);
          if (b.id) conflicts.add(b.id);
        } else if (aChildren.length > 0 && bChildren.length > 0) {
          // Different children at same time — travel warning only if both are onsite
          if (!a.isOnline && !b.isOnline) {
            const aLoc = a.location || '';
            const bLoc = b.location || '';
            const tooltip = (aLoc && bLoc)
              ? `Travel notice: ${aLoc} \u2192 ${bLoc}`
              : t('calendar.travelNoticeTwoPlaces');
            if (a.id) { travelWarnings.add(a.id); warningTooltips.set(a.id, tooltip); }
            if (b.id) { travelWarnings.add(b.id); warningTooltips.set(b.id, tooltip); }
          }
        }
      });
    });
    return { conflictIds: conflicts, travelWarningIds: travelWarnings, travelWarningTooltips: warningTooltips };
  }, [childFilteredActivities, activeTab, currentDate]);

  // Generate time slots based on selected period (needed for weekly view)
  const timeSlots = useMemo(
    () => generateDynamicTimeSlots(timePeriod, timePeriods),
    [timePeriod, timePeriods]
  );

  // Get upcoming activities based on the active tab (now using child-filtered)
  const upcomingActivities = useMemo(() => {
    if (activeTab === 0) {
      // For daily view, filter against the specific currentDate
      const targetDateString = format(currentDate, 'yyyy-MM-dd');

      // Special case - if we have recurring activities, we need to include them
      // based on the day of week that matches the current date
      const currentDayOfWeek = currentDate.getDay(); // 0 = Sunday, 1 = Monday, ...
      const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
      const targetDayName = dayNames[currentDayOfWeek];

      const filtered = childFilteredActivities.filter(activity => {
        // Check for recurring activities first
        if (activity.isRecurring) {
          if (!activity.recurrence) {
            return false;
          }

          const recurrence = activity.recurrence;

          // For daily recurrence, always include
          if (recurrence.pattern === 'daily') {
            return true;
          }

          // For weekly recurrence, check if the current day of week is in the selected days
          if (recurrence.pattern === 'weekly' && Array.isArray(recurrence.days)) {
            // Convert days to lowercase for case-insensitive comparison
            const normalizedDays = recurrence.days.map(day => day.toLowerCase());
            const isDaySelected = normalizedDays.includes(targetDayName);

            if (isDaySelected) {
              return true;
            }
          }

          // For monthly recurrence, check if this is the same day of month
          if (recurrence.pattern === 'monthly') {
            const activityDate = new Date(activity.date);
            const activityDayOfMonth = activityDate.getDate();
            const currentDayOfMonth = currentDate.getDate();
            const isSameDayOfMonth = activityDayOfMonth === currentDayOfMonth;

            if (isSameDayOfMonth) {
              return true;
            }
          }

          return false;
        }

        // For non-recurring activities, compare the dates
        const activityDateString = typeof activity.date === 'string' ? activity.date : format(new Date(activity.date), 'yyyy-MM-dd');
        return activityDateString === targetDateString;
      });

      // Now update the date field for recurring activities that matched
      const activitiesWithUpdatedDates = filtered.map(activity => {
        if (activity.isRecurring && activity.recurrence) {
          return {
            ...activity,
            date: format(currentDate, 'yyyy-MM-dd') // Update date to current day for grouping
          };
        }
        return activity;
      });

      return activitiesWithUpdatedDates;
    } else {
      // For weekly/monthly view, use existing logic
      return getUpcomingActivities(childFilteredActivities);
    }
  }, [activeTab, childFilteredActivities, currentDate, currentDayOffset]); // Added currentDayOffset here just to be safe if currentDate memoization changes

  // Group upcoming activities by date
  const groupedUpcomingActivities = useMemo(() => {
    return groupActivitiesByDate(upcomingActivities);
  }, [upcomingActivities, currentDate, activeTab]);

  // Show all time slots or filter based on collapseEmpty setting
  const visibleTimeSlots = useMemo(() => {
    // Always return all time slots unless explicitly hiding empty ones
    if (!collapseEmpty) {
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
      return filtered;
    } else { // Weekly View logic
      const filtered = timeSlots.filter(slot => {
        return daysOfWeek.some(day => {
          const slotActivities = getActivitiesForTimeSlot(day, slot, childFilteredActivities);
          return slotActivities.length > 0;
        });
      });
      return filtered;
    }
  }, [timeSlots, collapseEmpty, activeTab, upcomingActivities, childFilteredActivities, daysOfWeek]);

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

  // Feature 3: Quick-add handler — opens dialog with the given date pre-filled
  const handleQuickAdd = (date: string) => {
    if (!user) return;
    const blank = createBlankActivity(date, user.uid);
    setCurrentActivity(blank);
    setIsEditMode(false);
    setDialogOpen(true);
  };

  // Handle FullCalendar dateClick — open quick-add dialog pre-filled with clicked date/time
  const handleCalendarDateClick = (dateInfo: { date: Date; allDay: boolean }) => {
    if (!user) return;
    const dateStr = format(dateInfo.date, 'yyyy-MM-dd');
    const timeStr = dateInfo.allDay ? '09:00' : format(dateInfo.date, 'HH:mm');
    const blank = createBlankActivity(dateStr, user.uid);
    blank.startTime = timeStr;
    blank.endTime = format(
      new Date(dateInfo.date.getTime() + 60 * 60 * 1000),
      dateInfo.allDay ? '10:00' : 'HH:mm'
    );
    setCurrentActivity(blank);
    setIsEditMode(false);
    setDialogOpen(true);
  };

  // Handle event click
  const handleEventClick = (info: any) => {
    try {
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
        // Make a deep copy of the activity to avoid reference issues
        const activityCopy = JSON.parse(JSON.stringify(activity));

        // Ensure recurrence data is properly formatted
        if (activityCopy.isRecurring && activityCopy.recurrence) {
          // Make sure we have endDate as a property even if it's empty
          if (!('endDate' in activityCopy.recurrence)) {
            activityCopy.recurrence.endDate = '';
          }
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

    // Special handling for 'recurrence' to ensure endDate is preserved
    if (name === 'recurrence') {
      try {
        const recurrenceObj = JSON.parse(value);

        // Make sure endDate is preserved and in the right format
        if (recurrenceObj) {
          // Always set an endDate property, even if empty
          if (!('endDate' in recurrenceObj)) {
            recurrenceObj.endDate = '';
          }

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

    setCurrentActivity({
      ...currentActivity,
      [name]: value
    });
  };

  // Handler to open activity details when clicking
  const handleActivityClick = (activity: Activity) => {
    setCurrentActivity(activity);
    setIsEditMode(true);
    setDialogOpen(true);
  };

  // Add the ActivityFormDialog to edit activities
  const handleEditActivity = async () => {
    try {
      if (!currentActivity) return;

      // New activity (quick-add path): id is empty
      if (!currentActivity.id) {
        if (!user) return;

        const createData: CreateActivityData = {
          title: currentActivity.title,
          description: currentActivity.description || '',
          parentId: user.uid,
          childId: currentActivity.childId || '',
          children: currentActivity.children || [],
          startTime: currentActivity.startTime,
          endTime: currentActivity.endTime,
          date: currentActivity.date,
          status: (currentActivity.status as 'pending' | 'completed' | 'cancelled') || 'pending',
          color: currentActivity.color || currentActivity.colorCode || '#1976d2',
          isRecurring: currentActivity.isRecurring || false,
          recurrence: currentActivity.recurrence || null,
          isCompleted: false,
          notes: currentActivity.notes || '',
          location: currentActivity.location || '',
        };

        await createActivity(createData, user.uid);

        setDialogOpen(false);
        setCurrentActivity(null);
        setSnackbarMessage('Activity created successfully!');
        setSnackbarSeverity('success');
        setSnackbarOpen(true);

        fetchData();
        return;
      }

      // Existing activity (edit path)
      let activityToUpdate: any = { ...currentActivity };

      // Convert recurrence from string to object if needed
      if (typeof activityToUpdate.recurrence === 'string') {
        try {
          activityToUpdate.recurrence = JSON.parse(activityToUpdate.recurrence);
        } catch (e) {
          console.error('Error parsing recurrence JSON:', e);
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
        if (!('endDate' in activityToUpdate.recurrence)) {
          activityToUpdate.recurrence.endDate = '';
        } else if (activityToUpdate.recurrence.endDate === null || activityToUpdate.recurrence.endDate === undefined) {
          activityToUpdate.recurrence.endDate = '';
        }
      }

      // Convert isRecurring to boolean if it's a string (can happen from form input)
      if (typeof activityToUpdate.isRecurring === 'string') {
        activityToUpdate.isRecurring = activityToUpdate.isRecurring === 'true';
      }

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
      console.error('Error saving activity:', error);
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

  // Compute date string for each weekday column header (for quick-add in weekly view)
  const getWeekDayDate = (dayIndex: number): string => {
    const todayDate = new Date();
    const currentDayOfWeek = todayDate.getDay();
    const adjustedCurrentDay = currentDayOfWeek === 0 ? 6 : currentDayOfWeek - 1;
    const targetDate = new Date(todayDate);
    targetDate.setDate(todayDate.getDate() - adjustedCurrentDay + dayIndex + (currentWeekOffset * 7));
    return format(targetDate, 'yyyy-MM-dd');
  };

  if (loading) {
    return <Typography>{t('calendar.loading')}</Typography>;
  }

  if (error) {
    return <Typography color="error">{error}</Typography>;
  }

  return (
    <Box sx={{
      p: 0,
      maxWidth: '1200px',
      mx: 'auto',
      minHeight: '100vh',
      color: theme.palette.mode === 'dark' ? '#EAEAEA' : '#333333',
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Enhanced Header */}
      <Box sx={{ mb: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography
          variant="h6"
          sx={{
            fontWeight: 700,
            fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
            background: theme.palette.mode === 'dark'
              ? 'linear-gradient(135deg, #ffffff 0%, #e0e0e0 50%, #ffffff 100%)'
              : 'linear-gradient(135deg, #06B6D4 0%, #3B82F6 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            letterSpacing: '-0.02em',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <CalendarMonthIcon sx={{ mr: 0.75, fontSize: '1.1em', WebkitTextFillColor: theme.palette.mode === 'dark' ? '#e0e0e0' : '#06B6D4' }} />
          {t('calendar.title')}
        </Typography>
      </Box>

      {/* Enhanced Controls Bar — 2-tier layout */}
      <Paper
        elevation={0}
        sx={{
          p: 1.5,
          mb: 1.5,
          backgroundColor: theme.palette.mode === 'dark' ? '#1e1e1e' : '#ffffff',
          borderRadius: 2,
          boxShadow: theme.palette.mode === 'dark'
            ? '0 1px 4px rgba(0, 0, 0, 0.3)'
            : '0 1px 3px rgba(0, 0, 0, 0.08)'
        }}
      >
        <Stack spacing={1}>
          {/* Row 1: Navigation + view label + view toggle + utility buttons */}
          {isMobile ? (
            <Stack spacing={1}>
              {/* Mobile Row A: ‹ › + date label + icon-only utility buttons */}
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <ButtonGroup
                  size="small"
                  variant="outlined"
                  sx={{
                    '& .MuiButton-root': {
                      borderRadius: '6px',
                      fontWeight: 500,
                      textTransform: 'none',
                      fontSize: '0.75rem',
                      padding: '4px 10px',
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
                  <Button onClick={() => navigateWeek(1)}>›</Button>
                </ButtonGroup>

                <Typography
                  variant="subtitle2"
                  sx={{ fontWeight: 600, color: 'primary.main', flexGrow: 1, textAlign: 'center', px: 1 }}
                >
                  {activeTab === 0
                    ? formatDate(currentDate, t)
                    : activeTab === 1
                      ? getWeekDateRange()
                      : format(currentDate, 'MMMM yyyy')}
                </Typography>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Tooltip title={t('calendar.fullScreen')}>
                    <IconButton
                      size="small"
                      onClick={() => navigate('/calendar/fullscreen')}
                      sx={{ color: 'primary.main', border: '1px solid', borderColor: 'primary.main', borderRadius: '6px', p: '4px' }}
                    >
                      <FullscreenIcon sx={{ fontSize: 18 }} />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Export PDF">
                    <IconButton
                      size="small"
                      onClick={() => setShowPDF(true)}
                      sx={{ color: 'white', backgroundColor: 'primary.main', borderRadius: '6px', p: '4px', '&:hover': { backgroundColor: 'primary.dark' } }}
                    >
                      <PdfIcon sx={{ fontSize: 18 }} />
                    </IconButton>
                  </Tooltip>
                </Box>
              </Box>

              {/* Mobile Row B: Day/Week/Month toggle full width */}
              <ToggleButtonGroup
                value={activeTab}
                exclusive
                onChange={handleTabChange}
                aria-label="calendar view"
                sx={{
                  width: '100%',
                  backgroundColor: theme.palette.mode === 'dark' ? 'rgba(102, 126, 234, 0.15)' : 'rgba(102, 126, 234, 0.08)',
                  borderRadius: '12px',
                  padding: '4px',
                  '& .MuiToggleButtonGroup-grouped': { flex: 1 },
                  '& .MuiToggleButton-root': {
                    color: theme.palette.mode === 'dark' ? '#EAEAEA' : 'text.primary',
                    borderColor: 'transparent',
                    borderRadius: '8px !important',
                    fontWeight: 600,
                    textTransform: 'none',
                    fontSize: '0.8rem',
                    padding: '6px 4px',
                    margin: '2px',
                    transition: 'all 0.2s ease',
                    '&:hover': {
                      backgroundColor: theme.palette.mode === 'dark'
                        ? 'rgba(102, 126, 234, 0.25)'
                        : 'rgba(102, 126, 234, 0.15)',
                      borderColor: 'transparent',
                    },
                    '&.Mui-selected': {
                      background: theme.palette.primary.main,
                      color: '#fff',
                      borderColor: 'transparent',
                      boxShadow: '0 2px 8px rgba(102, 126, 234, 0.4)',
                      '&:hover': {
                        background: theme.palette.primary.dark,
                        boxShadow: '0 4px 12px rgba(102, 126, 234, 0.5)',
                      }
                    }
                  }
                }}
              >
                <ToggleButton value={0} aria-label="daily view">{t('calendar.daily')}</ToggleButton>
                <ToggleButton value={1} aria-label="weekly view">{t('calendar.weekly')}</ToggleButton>
                <ToggleButton value={2} aria-label="monthly view">{t('calendar.monthly')}</ToggleButton>
              </ToggleButtonGroup>
            </Stack>
          ) : (
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
              {/* Left: prev/today/next navigation */}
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

              {/* Center: current view label */}
              <Typography
                variant="subtitle2"
                sx={{ fontWeight: 600, color: 'primary.main', flexGrow: 1, textAlign: 'center' }}
              >
                {activeTab === 0
                  ? formatDate(currentDate, t)
                  : activeTab === 1
                    ? getWeekDateRange()
                    : format(currentDate, 'MMMM yyyy')}
              </Typography>

              {/* Right: Day/Week/Month toggle + utility buttons */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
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
                      fontSize: '0.875rem',
                      padding: '8px 16px',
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
                        background: theme.palette.primary.main,
                        color: '#fff',
                        borderColor: 'transparent',
                        boxShadow: '0 2px 8px rgba(102, 126, 234, 0.4)',
                        '&:hover': {
                          background: theme.palette.primary.dark,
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

                <Button
                  variant="outlined"
                  startIcon={<FullscreenIcon sx={{ fontSize: 20 }} />}
                  onClick={() => navigate('/calendar/fullscreen')}
                  size="medium"
                  sx={{
                    borderRadius: 2,
                    fontWeight: 600,
                    textTransform: 'none',
                    fontSize: '0.875rem',
                    px: 2.5,
                    py: 1,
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
                  {t('calendar.fullScreen')}
                </Button>

                <Button
                  variant="contained"
                  startIcon={<PdfIcon sx={{ fontSize: 20 }} />}
                  onClick={() => setShowPDF(true)}
                  size="medium"
                  sx={{
                    borderRadius: 2,
                    fontWeight: 600,
                    textTransform: 'none',
                    fontSize: '0.875rem',
                    px: 2.5,
                    py: 1,
                    background: theme.palette.primary.main,
                    color: 'white',
                    whiteSpace: 'nowrap',
                    boxShadow: '0 2px 8px rgba(102, 126, 234, 0.3)',
                    '&:hover': {
                      background: theme.palette.primary.dark,
                      boxShadow: '0 4px 12px rgba(102, 126, 234, 0.4)',
                      transform: 'translateY(-1px)',
                    },
                    transition: 'all 0.2s ease'
                  }}
                >
                  {t('calendar.exportPDF')}
                </Button>
              </Box>
            </Box>
          )}

          {/* Row 2: Child filter chips + time period chips + hide empty slots */}
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1, flex: 1 }}>
              {/* Child filter chips */}
              {children.length > 0 && (
                <>
                  <Chip
                    label={t('calendar.allDay')}
                    onClick={() => setSelectedChildFilter('all')}
                    color={selectedChildFilter === 'all' ? 'primary' : 'default'}
                    variant={selectedChildFilter === 'all' ? 'filled' : 'outlined'}
                    size="small"
                    sx={{ borderRadius: '8px', fontWeight: 500, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
                  />
                  {children.map(child => (
                    <Chip
                      key={child.id}
                      label={isMobile ? child.name.split(' ')[0] : child.name}
                      onClick={() => setSelectedChildFilter(child.id || 'all')}
                      variant={selectedChildFilter === child.id ? 'filled' : 'outlined'}
                      size="small"
                      sx={{
                        borderRadius: '8px',
                        fontWeight: 500,
                        fontSize: { xs: '0.75rem', sm: '0.875rem' },
                        backgroundColor: selectedChildFilter === child.id
                          ? (child.colorCode || '#1976d2')
                          : 'transparent',
                        color: selectedChildFilter === child.id ? '#ffffff' : 'inherit',
                        borderColor: child.colorCode || '#1976d2',
                        '&:hover': {
                          backgroundColor: selectedChildFilter === child.id
                            ? (child.colorCode || '#1976d2')
                            : `${child.colorCode || '#1976d2'}22`,
                        }
                      }}
                    />
                  ))}
                  <Box sx={{ width: '1px', height: '24px', backgroundColor: theme.palette.divider, alignSelf: 'center', mx: 0.5 }} />
                </>
              )}

              {/* Time period chips */}
              {timePeriods.map(period => (
                <Chip
                  key={period.value}
                  label={period.label}
                  onClick={() => handleTimePeriodChange(period.value)}
                  color={timePeriod === period.value ? 'primary' : 'default'}
                  variant={timePeriod === period.value ? 'filled' : 'outlined'}
                  size="small"
                  sx={{
                    borderRadius: '4px',
                    fontWeight: 500,
                    fontSize: { xs: '0.75rem', sm: '0.875rem' },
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

            {/* Hide empty slots toggle */}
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
              sx={{ ml: 0, '& .MuiFormControlLabel-label': { display: { xs: 'none', sm: 'inline' } } }}
            />
          </Box>
        </Stack>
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
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="h6" sx={{ mb: 0.5, fontWeight: 600, color: 'primary.main' }}>
                  {t('calendar.activitiesFor')}: {formatDate(currentDate, t)}
                </Typography>
                {/* Feature 3: Quick-add button for daily view date */}
                <Tooltip title={`Add activity for ${formatDate(currentDate, t)}`}>
                  <IconButton
                    size="small"
                    aria-label="Add activity"
                    onClick={() => handleQuickAdd(format(currentDate, 'yyyy-MM-dd'))}
                    sx={{
                      color: 'primary.main',
                      '&:hover': { backgroundColor: 'rgba(33, 150, 243, 0.1)' }
                    }}
                  >
                    <AddIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>
              <ButtonGroup
                size="small"
                variant="outlined"
                sx={{
                  display: { xs: 'none', sm: 'flex' },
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
                                  const hasConflict = activity.id ? conflictIds.has(activity.id) : false;
                                  const hasTravelWarning = !hasConflict && (activity.id ? travelWarningIds.has(activity.id) : false);

                                  const cardContent = (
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
                                        border: hasConflict
                                          ? `2px solid ${theme.palette.error.main}`
                                          : hasTravelWarning
                                            ? `2px dashed ${theme.palette.warning.main}`
                                            : isGradient ? '2px solid rgba(255,255,255,0.4)' : 'none',
                                        boxShadow: isGradient ? '0 3px 10px rgba(102,126,234,0.4)' : '0 2px 8px rgba(0,0,0,0.15)',
                                        transition: 'all 0.2s ease',
                                        '&:hover': {
                                          transform: 'translateY(-2px)',
                                          boxShadow: isGradient ? '0 5px 15px rgba(102,126,234,0.6)' : '0 4px 12px rgba(0,0,0,0.25)',
                                          filter: 'brightness(1.1)',
                                        }
                                      }}
                                    >
                                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                                        {hasConflict && (
                                          <WarningAmberIcon
                                            sx={{ fontSize: 14, color: 'warning.main', mr: 0.5 }}
                                            role="img"
                                            aria-label="Schedule conflict"
                                          />
                                        )}
                                        {hasTravelWarning && (
                                          <DirectionsCarIcon
                                            sx={{ fontSize: 14, color: 'warning.main', mr: 0.5 }}
                                            role="img"
                                            aria-label="Travel notice"
                                          />
                                        )}
                                        <Typography variant="body2" sx={{
                                          fontWeight: 'bold',
                                          fontSize: '0.9rem',
                                          lineHeight: 1.2,
                                        }}>
                                          {activity.title}
                                        </Typography>
                                      </Box>
                                      <Typography variant="caption" sx={{
                                        fontSize: '0.75rem',
                                        opacity: 0.9
                                      }}>
                                        {activity.childName ? (
                                          <>
                                            <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
                                              {activity.childName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)}
                                            </Box>
                                            <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                                              {activity.childName}
                                            </Box>
                                          </>
                                        ) : null}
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

                                  if (hasConflict) {
                                    return (
                                      <Tooltip key={`${activity.id}-${idx}`} title="Conflict: same child is double-booked">
                                        {cardContent}
                                      </Tooltip>
                                    );
                                  }
                                  if (hasTravelWarning) {
                                    return (
                                      <Tooltip key={`${activity.id}-${idx}`} title={travelWarningTooltips.get(activity.id || '') ?? t('calendar.travelNoticeTwoPlaces')}>
                                        {cardContent}
                                      </Tooltip>
                                    );
                                  }
                                  return (
                                    <React.Fragment key={`${activity.id}-${idx}`}>
                                      {cardContent}
                                    </React.Fragment>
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
                          {t('calendar.noActivitiesScheduledFor')} {formatDate(currentDate, t)}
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
                    {daysOfWeek.map((day, dayIdx) => (
                      <TableCell key={day} sx={{
                        minWidth: isMobile ? 80 : 120,
                        fontWeight: 'bold',
                        textAlign: 'center',
                        backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff'
                      }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                          {/* Show abbreviated name on mobile */}
                          <span>{isMobile ? shortDaysOfWeek[dayIdx] : day}</span>
                          {/* Feature 3: Quick-add button per weekday column */}
                          <Tooltip title={`Add activity on ${day}`}>
                            <IconButton
                              size="small"
                              aria-label="Add activity"
                              onClick={() => handleQuickAdd(getWeekDayDate(dayIdx))}
                              sx={{
                                p: 0.25,
                                color: 'primary.main',
                                '&:hover': { backgroundColor: 'rgba(33, 150, 243, 0.1)' }
                              }}
                            >
                              <AddIcon sx={{ fontSize: '0.85rem' }} />
                            </IconButton>
                          </Tooltip>
                        </Box>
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
                          const slotActivities = getActivitiesForTimeSlot(day, timeSlot, childFilteredActivities);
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
                              {slotActivities.length > 0 ? (
                                <Box sx={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: 0.5,
                                  width: '100%',
                                  maxHeight: '200px',
                                  overflowY: slotActivities.length > 3 ? 'auto' : 'visible',
                                  '&::-webkit-scrollbar': {
                                    width: '4px',
                                  },
                                  '&::-webkit-scrollbar-thumb': {
                                    backgroundColor: 'rgba(0,0,0,0.3)',
                                    borderRadius: '2px',
                                  }
                                }}>
                                  {slotActivities.map((activity, idx) => {
                                    const activityColor = getActivityColor(activity, children);
                                    const isGradient = activityColor.includes('gradient');
                                    const hasConflict = activity.id ? conflictIds.has(activity.id) : false;
                                    const hasTravelWarning = !hasConflict && (activity.id ? travelWarningIds.has(activity.id) : false);

                                    const cardContent = (
                                      <Box
                                        key={`${activity.id}-${idx}`}
                                        onClick={() => handleActivityClick(activity)}
                                        sx={{
                                          p: 0.8,
                                          background: isGradient ? activityColor : 'none',
                                          backgroundColor: isGradient ? 'transparent' : (activity.colorCode || activity.color || theme.palette.primary.main),
                                          color: '#ffffff',
                                          borderRadius: 1.5,
                                          fontSize: isMobile ? '0.7rem' : '0.8rem',
                                          cursor: 'pointer',
                                          minHeight: '44px',
                                          display: 'flex',
                                          flexDirection: 'column',
                                          justifyContent: 'center',
                                          border: hasConflict
                                            ? `2px solid ${theme.palette.error.main}`
                                            : hasTravelWarning
                                              ? `2px dashed ${theme.palette.warning.main}`
                                              : isGradient ? '2px solid rgba(255,255,255,0.4)' : '1px solid rgba(255,255,255,0.2)',
                                          boxShadow: isGradient ? '0 2px 8px rgba(102,126,234,0.4)' : '0 1px 3px rgba(0,0,0,0.1)',
                                          transition: 'all 0.2s ease',
                                          '&:hover': {
                                            transform: 'scale(1.02)',
                                            boxShadow: isGradient ? '0 4px 12px rgba(102,126,234,0.6)' : '0 2px 6px rgba(0,0,0,0.2)',
                                            filter: 'brightness(1.1)',
                                          }
                                        }}
                                      >
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3, mb: 0.2 }}>
                                          {hasConflict && (
                                            <WarningAmberIcon
                                              sx={{ fontSize: 14, color: 'warning.main', mr: 0.5 }}
                                              role="img"
                                              aria-label="Schedule conflict"
                                            />
                                          )}
                                          {hasTravelWarning && (
                                            <DirectionsCarIcon
                                              sx={{ fontSize: 14, color: 'warning.main', mr: 0.5 }}
                                              role="img"
                                              aria-label="Travel notice"
                                            />
                                          )}
                                          <Typography variant="caption" sx={{
                                            fontWeight: 'bold',
                                            fontSize: '0.8rem',
                                            display: '-webkit-box',
                                            WebkitLineClamp: 1,
                                            WebkitBoxOrient: 'vertical',
                                            overflow: 'hidden',
                                            lineHeight: 1.1,
                                          }}>
                                            {activity.title}
                                          </Typography>
                                        </Box>
                                        {!isMobile && (
                                          <Typography variant="caption" sx={{
                                            display: 'block',
                                            opacity: 0.8,
                                            fontSize: '0.75rem'
                                          }}>
                                            {activity.childName}
                                          </Typography>
                                        )}
                                        <Typography variant="caption" sx={{
                                          display: 'block',
                                          opacity: 0.9,
                                          fontSize: '0.75rem',
                                          mt: 0.2
                                        }}>
                                          {activity.startTime} - {activity.endTime}
                                        </Typography>
                                      </Box>
                                    );

                                    if (hasConflict) {
                                      return (
                                        <Tooltip key={`${activity.id}-${idx}`} title={t('calendar.conflictDoubleBooked')}>
                                          {cardContent}
                                        </Tooltip>
                                      );
                                    }
                                    if (hasTravelWarning) {
                                      return (
                                        <Tooltip key={`${activity.id}-${idx}`} title={travelWarningTooltips.get(activity.id || '') ?? t('calendar.travelNoticeTwoPlaces')}>
                                          {cardContent}
                                        </Tooltip>
                                      );
                                    }
                                    return (
                                      <React.Fragment key={`${activity.id}-${idx}`}>
                                        {cardContent}
                                      </React.Fragment>
                                    );
                                  })}
                                </Box>
                              ) : (
                                <Box sx={{
                                  minHeight: '44px',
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
                activities={childFilteredActivities}
                childProfiles={children}
                onEventClick={handleEventClick}
                onEventDrop={handleEventDrop}
                onDateClick={handleCalendarDateClick}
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
                  {t('calendar.exportProgress')}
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
                  {t('calendar.exportErrorDetails')}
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
                      <Typography variant="subtitle2" gutterBottom>{t('calendar.pdfOrientation')}</Typography>
                      <ToggleButtonGroup
                        value={pdfOrientation}
                        exclusive
                        onChange={(e, val) => val && setPdfOrientation(val)}
                        fullWidth
                        size="small"
                      >
                        <ToggleButton value="portrait">{t('calendar.pdfPortrait')}</ToggleButton>
                        <ToggleButton value="landscape">{t('calendar.pdfLandscape')}</ToggleButton>
                      </ToggleButtonGroup>
                    </Box>

                    {/* Layout Selection */}
                    <Box>
                      <Typography variant="subtitle2" gutterBottom>{t('calendar.pdfLayoutStyle')}</Typography>
                      <ToggleButtonGroup
                        value={pdfLayout}
                        exclusive
                        onChange={(e, val) => val && setPdfLayout(val)}
                        fullWidth
                        size="small"
                      >
                        <ToggleButton value="list">{t('calendar.pdfListView')}</ToggleButton>
                        <ToggleButton value="grid">{t('calendar.pdfTimetableGrid')}</ToggleButton>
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
                        {t('calendar.pdfFeatureOptimized')}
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
                        {t('calendar.pdfFeatureDailyOrg')}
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
                        {t('calendar.pdfFeatureDetails')}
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

                      // UNIFIED DATA FLOW: Use the same activities that the calendar display uses
                      // This ensures PDF export shows exactly what the user sees in the calendar
                      let activitiesForPDF: Activity[];

                      if (activeTab === 0) {
                        // Daily view: Use upcomingActivities (same as calendar display)
                        activitiesForPDF = upcomingActivities;
                      } else if (activeTab === 1) {
                        // Weekly view: Expand recurring activities for the current week
                        const today = new Date();
                        const currentDayOfWeek = today.getDay(); // 0=Sunday, 1=Monday, ..., 6=Saturday

                        // Calculate Monday of current week (considering week offset)
                        const daysFromMonday = currentDayOfWeek === 0 ? 6 : currentDayOfWeek - 1;
                        const weekStart = new Date(today);
                        weekStart.setDate(today.getDate() - daysFromMonday + (currentWeekOffset * 7));
                        weekStart.setHours(0, 0, 0, 0);

                        activitiesForPDF = expandRecurringActivitiesForWeek(childFilteredActivities, weekStart);
                      } else {
                        // Monthly view: Use childFilteredActivities (same as calendar display)
                        activitiesForPDF = childFilteredActivities;
                      }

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

      {/* FAB: Add activity — fixed bottom-right, all calendar views */}
      <Fab
        color="primary"
        aria-label="Add activity"
        sx={{
          position: 'fixed',
          bottom: { xs: 80, sm: 24 },
          right: 24,
          zIndex: 1200,
          background: 'linear-gradient(135deg, #06B6D4, #3B82F6)',
          '&:hover': {
            background: 'linear-gradient(135deg, #0891B2, #2563EB)',
          },
        }}
        onClick={() => {
          setCurrentActivity({
            id: '',
            title: '',
            description: '',
            parentId: user?.uid || '',
            childId: '',
            children: [],
            startTime: '09:00',
            endTime: '10:00',
            date: new Date().toISOString().split('T')[0],
            status: 'pending',
            colorCode: '#1976d2',
            color: '#1976d2',
            isRecurring: false,
            recurrence: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
          setIsEditMode(false);
          setDialogOpen(true);
        }}
      >
        <AddIcon />
      </Fab>
    </Box>
  );
};

export default Calendar;
