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
import PageHeader from '../components/common/PageHeader';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { createActivity, updateActivity } from '../services/activityService';
import { useOptimisticMutation } from '../hooks/useOptimisticMutation';
import { Activity, UpdateActivityData, CreateActivityData } from '../types/activity';
import { Child } from '../types/child';
import { format } from 'date-fns';
import { formatDateForInput, getCurrentDate } from '../utils/dateUtils';
import { createSmartReminders, scheduleActivityReminder } from '../services/notificationService';
import ActivityFormDialog from '../components/ActivityFormDialog';
import {
  CalendarActivity,
  TimeSlot,
  generateDynamicTimeSlots,
  groupActivitiesByDate,
  getUpcomingActivities,
  daysOfWeek,
  shortDaysOfWeek,
  getActivitiesForTimeSlot,
  formatDate,
  pdfStyle,
  expandRecurringActivitiesForWeek,
  handlePDFDownload,
  weekdays,
  getActivityColor,
  createBlankActivity,
} from '../components/Calendar/CalendarUtils';
import { useCalendarData } from '../components/Calendar/useCalendarData';
import { useConflictDetection } from '../components/Calendar/useConflictDetection';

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

  // REMOVED: generateWeeklyActivitiesForPDF function
  // This function was duplicating logic and causing the PDF export issues.
  // We now use the same data flow as the calendar display for consistency.

  const {
    activities,
    setActivities,
    children,
    loading,
    error,
    fetchData,
    calendarActivities,
    adjustedActivities,
    childFilteredActivities,
  } = useCalendarData({ user, t, activeTab, currentWeekOffset, selectedChildFilter });

  const calendarFeedback = React.useCallback((message: string, severity: 'success' | 'error') => {
    setSnackbarMessage(message);
    setSnackbarSeverity(severity);
    setSnackbarOpen(true);
  }, []);

  const { optimisticCreate, optimisticUpdate } = useOptimisticMutation<Activity>({
    items: activities,
    setItems: setActivities,
    getId: (a) => a.id,
    onFeedback: calendarFeedback,
  });

  // Feature 1: Conflict detection — split into same-child (true conflict) vs cross-child (travel warning)
  const { conflictIds, travelWarningIds, travelWarningTooltips } = useConflictDetection({
    activities: childFilteredActivities,
    activeTab,
    currentDate,
    t,
  });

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
        setIsEditMode(true);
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

  // Handler to open activity details when clicking (daily/weekly views)
  const handleActivityClick = (activity: Activity) => {
    // Deep copy to avoid reference mutations (matches handleEventClick pattern)
    const activityCopy = JSON.parse(JSON.stringify(activity));

    // Ensure recurrence data is properly formatted
    if (activityCopy.isRecurring && activityCopy.recurrence) {
      if (!('endDate' in activityCopy.recurrence)) {
        activityCopy.recurrence.endDate = '';
      }
    }

    setCurrentActivity(activityCopy);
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

        const tempId = `temp_${crypto.randomUUID()}`;
        const tempActivity: Activity = {
          id: tempId,
          title: createData.title,
          description: createData.description || '',
          parentId: createData.parentId,
          childId: createData.childId || '',
          children: createData.children,
          date: createData.date,
          startTime: createData.startTime,
          endTime: createData.endTime || '',
          location: createData.location || '',
          notes: createData.notes || '',
          color: createData.color || '#1976d2',
          colorCode: createData.color || '#1976d2',
          status: createData.status || 'pending',
          isRecurring: createData.isRecurring,
          recurrence: createData.recurrence || null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        setDialogOpen(false);
        setCurrentActivity(null);

        await optimisticCreate(
          tempActivity,
          () => createActivity(createData, user.uid),
          'Activity created successfully!'
        );
        return;
      }

      // Existing activity (edit path) — construct clean UpdateActivityData
      const formattedDate = formatDateForInput(currentActivity.date || getCurrentDate());

      let recurrenceData: { pattern: 'daily' | 'weekly' | 'monthly'; days: string[]; interval: number; endDate: string } | null = null;
      if (currentActivity.isRecurring) {
        let recurrenceSource = currentActivity.recurrence;
        if (typeof recurrenceSource === 'string') {
          try {
            recurrenceSource = JSON.parse(recurrenceSource);
          } catch (e) {
            recurrenceSource = null;
          }
        }

        recurrenceData = {
          pattern: (recurrenceSource?.pattern || 'weekly') as 'daily' | 'weekly' | 'monthly',
          days: Array.isArray(recurrenceSource?.days)
            ? recurrenceSource!.days.map((day: string) => day.toLowerCase())
            : [],
          interval: 1,
          endDate: recurrenceSource?.endDate || ''
        };
      }

      const activityChildrenUpdated = Array.isArray(currentActivity.children) ? currentActivity.children : [];
      const derivedChildIdUpdated = activityChildrenUpdated.length > 0 ? activityChildrenUpdated[0] : '';

      const activityData: UpdateActivityData = {
        title: currentActivity.title,
        location: currentActivity.location || '',
        date: formattedDate,
        startTime: currentActivity.startTime,
        endTime: currentActivity.endTime,
        notes: currentActivity.notes || '',
        childId: derivedChildIdUpdated,
        children: activityChildrenUpdated,
        color: currentActivity.color || '#2196f3',
        isRecurring: Boolean(currentActivity.isRecurring),
        recurrence: recurrenceData
      };

      setDialogOpen(false);
      setCurrentActivity(null);
      setIsEditMode(false);

      const serverActivity = await optimisticUpdate(
        currentActivity.id,
        activityData as unknown as Partial<Activity>,
        () => updateActivity(currentActivity.id, activityData),
        'Activity updated successfully!'
      );

      // Schedule notifications after successful server update
      if (serverActivity) {
        try {
          const childName = activityChildrenUpdated.length > 0
            ? children.find((child: Child) => child.id === activityChildrenUpdated[0])?.name || 'Unknown Child'
            : 'Unknown Child';
          await createSmartReminders(user!.uid);
          scheduleActivityReminder({ ...currentActivity, ...activityData }, childName);
        } catch (notificationError) {
          // Don't fail the activity update if notifications fail
        }
      }
    } catch (error) {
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
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Enhanced Header */}
      <PageHeader
        icon={<CalendarMonthIcon />}
        title={t('calendar.title')}
      />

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

                      const pdfViewType = activeTab === 0 ? 'daily' : activeTab === 1 ? 'weekly' : 'monthly';
                      const pdfTitle = selectedChildFilter === 'all'
                        ? 'Family Calendar'
                        : (children.find(c => c.id === selectedChildFilter)?.name + "'s Calendar") || 'Family Calendar';
                      await handlePDFDownload(activitiesForPDF, pdfViewType, pdfTitle, pdfOrientation, pdfLayout);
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
              setIsEditMode(false);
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
