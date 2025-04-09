import React, { useState, useMemo, useEffect } from 'react';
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
import { AccessTime as TimeIcon, PictureAsPdf as PdfIcon, Close as CloseIcon, GetApp as DownloadIcon } from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { getChildProfiles } from '../services/childProfileService';
import { getActivities } from '../services/activityService';
import { Activity } from '../types/activity';
import { Child } from '../types/child';
import { format, addDays } from 'date-fns';
import { generatePDF } from '../components/Calendar/CalendarPDF';
import ActivityFormDialog from '../components/ActivityFormDialog';
import { updateActivity } from '../services/activityService';

// Time periods for filtering
const timePeriods = [
  { label: "All Day (8AM-9PM)", value: "all", startHour: 8, endHour: 21 },
  { label: "Morning (8AM-12PM)", value: "morning", startHour: 8, endHour: 12 },
  { label: "Afternoon (12PM-5PM)", value: "afternoon", startHour: 12, endHour: 17 },
  { label: "Evening (5PM-9PM)", value: "evening", startHour: 17, endHour: 21 }
];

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
const generateDynamicTimeSlots = (selectedPeriod: string, increment = 30): TimeSlot[] => {
  const period = timePeriods.find(p => p.value === selectedPeriod) || timePeriods[0];
  const slots: TimeSlot[] = [];
  
  for (let hour = period.startHour; hour < period.endHour; hour++) {
    for (let minute = 0; minute < 60; minute += increment) {
      const time24h = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      const hour12 = hour % 12 || 12;
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const formattedMinute = minute.toString().padStart(2, '0');
      const displayTime = `${hour12}:${formattedMinute} ${ampm}`;
      
      slots.push({
        time24h,
        time12h: `${hour12}:${formattedMinute} ${ampm}`,
        displayTime,
        hour,
        minute
      });
    }
  }
  return slots;
};

// 更新 groupActivitiesByDate 函数参数和返回类型
const groupActivitiesByDate = (activities: Activity[]): Record<string, Activity[]> => {
  const grouped: Record<string, Activity[]> = {};
  
  activities.forEach(activity => {
    const dateKey = activity.date;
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
  
  const activityDate = new Date(date);
  activityDate.setHours(0, 0, 0, 0);
  
  // Check if date is today or tomorrow
  if (activityDate.getTime() === today.getTime()) {
    return 'Today';
  } else if (activityDate.getTime() === tomorrow.getTime()) {
    return 'Tomorrow';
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

// Add a new function to handle PDF generation and download
const handlePDFDownload = async (
  activities: Activity[], 
  view: 'daily' | 'weekly' | 'monthly',
  title?: string
): Promise<void> => {
  try {
    // Get the PDF blob
    const blob = await generatePDF(activities, view);
    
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

const Calendar: React.FC = (): React.ReactElement => {
  const { user } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.down('md'));
  const [activeTab, setActiveTab] = useState(0);
  const [timePeriod, setTimePeriod] = useState("all");
  const [collapseEmpty, setCollapseEmpty] = useState(true);
  const [currentWeekOffset, setCurrentWeekOffset] = useState(0);
  const [showPDF, setShowPDF] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] = useState<'success' | 'error'>('success');
  
  const [activities, setActivities] = useState<Activity[]>([]);
  const [children, setChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentActivity, setCurrentActivity] = useState<Activity | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  // Extract fetchData function to be reusable throughout the component
  const fetchData = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const [activitiesData, childrenData] = await Promise.all([
        getActivities(user.uid),
        getChildProfiles(user.uid)
      ]);

      // Map child names to activities
      const activitiesWithChildNames = activitiesData.map(activity => {
        const child = childrenData.find(c => c.id === activity.childId);
        return {
          ...activity,
          childName: child?.name || 'Unknown Child'
        };
      });

      setActivities(activitiesWithChildNames);
      setChildren(childrenData);
    } catch (err) {
      console.error('Error fetching calendar data:', err);
      setError('Failed to load calendar data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  // Convert Firestore activities to CalendarActivity format
  const calendarActivities: Activity[] = useMemo(() => {
    return activities.map(activity => {
      // Find the child for this activity
      const child = children.find(c => c.id === activity.childId);
      
      // Handle multiple children
      let childName = child?.name || 'Unknown Child';
      let colorCode = child?.colorCode || activity.color || '#1976d2';
      
      // If the activity has children array, use it for multiple children
      if (activity.children && activity.children.length > 0) {
        const childrenNames = activity.children.map(childId => {
          const childObj = children.find(c => c.id === childId);
          return childObj?.name || 'Unknown Child';
        });
        
        if (childrenNames.length > 0) {
          childName = childrenNames.join(', ');
        }
      }
      
      return {
        ...activity,
        childName: childName,
        colorCode: colorCode
      };
    });
  }, [activities, children]);

  // Generate time slots based on selected period
  const timeSlots = useMemo(
    () => generateDynamicTimeSlots(timePeriod),
    [timePeriod]
  );

  // Adjust activities for week offset
  const adjustedActivities: Activity[] = useMemo(() => {
    if (currentWeekOffset === 0) return calendarActivities;
    
    return calendarActivities.map(activity => {
      const newDate = new Date(activity.date);
      newDate.setDate(newDate.getDate() + (currentWeekOffset * 7));
      return { 
        ...activity, 
        date: format(newDate, 'yyyy-MM-dd')
      };
    });
  }, [currentWeekOffset, calendarActivities]);

  // Get upcoming activities
  const upcomingActivities = useMemo(() =>
    getUpcomingActivities(adjustedActivities),
    [adjustedActivities]
  );

  // Group upcoming activities by date
  const groupedUpcomingActivities = useMemo(() => 
    groupActivitiesByDate(upcomingActivities),
    [upcomingActivities]
  );

  // Filter slots that have activities if collapseEmpty is enabled
  const visibleTimeSlots = useMemo(() => {
    if (!collapseEmpty) return timeSlots;
    
    return timeSlots.filter(slot => {
      // Check if any day has an activity in this slot
      return daysOfWeek.some(day => {
        const activities = getActivitiesForTimeSlot(day, slot, adjustedActivities);
        return activities.length > 0;
      });
    });
  }, [timeSlots, collapseEmpty, adjustedActivities]);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const handleTimePeriodChange = (period: string) => {
    setTimePeriod(period);
  };

  const navigateWeek = (offset: number) => {
    setCurrentWeekOffset(currentWeekOffset + offset);
  };

  const resetToCurrentWeek = () => {
    setCurrentWeekOffset(0);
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
    if (!activity.childName) return '?';
    return activity.childName.charAt(0).toUpperCase();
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
      
      // Extract the activity ID from the event
      let eventId: string | undefined;
      if (info.event && info.event.id) {
        eventId = info.event.id.split('-')[0]; // Extract the original activity ID
      } else if (typeof info === 'object' && info.id) {
        eventId = info.id.split('-')[0];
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
      setSnackbarMessage('Failed to update activity');
      setSnackbarSeverity('error');
      setSnackbarOpen(true);
    }
  };

  if (loading) {
    return <Typography>Loading calendar...</Typography>;
  }

  if (error) {
    return <Typography color="error">{error}</Typography>;
  }

  return (
    <Box sx={{ 
      height: '100%', 
      display: 'flex', 
      flexDirection: 'column',
      p: 3,
      overflow: 'hidden'
    }}>
      <Typography variant="h5" gutterBottom>Calendar</Typography>
      
      <Box sx={{ 
        display: 'flex', 
        gap: 2, 
        mb: 2,
        alignItems: 'center',
        flexWrap: 'wrap'
      }}>
        <ToggleButtonGroup
          value={activeTab}
          exclusive
          onChange={handleTabChange}
          aria-label="calendar view"
        >
          <ToggleButton value={0} aria-label="daily view">
            DAILY
          </ToggleButton>
          <ToggleButton value={1} aria-label="weekly view">
            WEEKLY
          </ToggleButton>
          <ToggleButton value={2} aria-label="monthly view">
            MONTHLY
          </ToggleButton>
        </ToggleButtonGroup>

        <Box sx={{ flexGrow: 1 }} />
        
        <Button
          variant="outlined"
          startIcon={<PdfIcon />}
          onClick={() => setShowPDF(true)}
        >
          Export PDF
        </Button>
      </Box>

      <Box sx={{ 
        flexGrow: 1, 
        overflow: 'auto',
        minHeight: 0,
        '& .fc': {
          height: '100%'
        },
        '& .fc-view': {
          overflow: 'auto'
        }
      }}>
        {activeTab === 0 && (
          <Paper sx={{ p: isMobile ? 1 : 2, minHeight: '400px' }}>
            <Box sx={{ 
              display: 'flex', 
              flexDirection: isMobile ? 'column' : 'row',
              justifyContent: 'space-between', 
              alignItems: isMobile ? 'flex-start' : 'center', 
              mb: 2,
              gap: 2
            }}>
              <Box>
                <Typography variant="h6" sx={{ mb: 0.5 }}>
                  Upcoming Activities
                </Typography>
                <Typography variant="subtitle2" color="text.secondary">
                  Next 7 days
                </Typography>
              </Box>
              
              <ButtonGroup size="small" variant="outlined">
                <Button onClick={() => navigateWeek(-1)}>Prev Week</Button>
                <Button onClick={() => {
                  setActiveTab(1); // Switch to weekly tab
                  resetToCurrentWeek();
                }}>
                  View This Week
                </Button>
                <Button onClick={() => navigateWeek(1)}>Next Week</Button>
              </ButtonGroup>
            </Box>
            
            {Object.keys(groupedUpcomingActivities).length > 0 ? (
              Object.entries(groupedUpcomingActivities)
                .sort(([dateA], [dateB]) => new Date(dateA).getTime() - new Date(dateB).getTime())
                .map(([dateStr, activities]) => (
                  <Box key={dateStr} sx={{ mb: 3 }}>
                    <Typography 
                      variant="subtitle1" 
                      sx={{ 
                        fontWeight: 'bold', 
                        mb: 1, 
                        pb: 1, 
                        borderBottom: '1px solid',
                        borderColor: 'divider'
                      }}
                    >
                      {formatDate(new Date(dateStr))}
                    </Typography>
                    
                    <List disablePadding>
                      {activities
                        .sort((a, b) => a.startTime.localeCompare(b.startTime))
                        .map(activity => {
                          // 使用外部定义的 formatInnerTime 函数
                          return (
                            <ListItem 
                              key={activity.id} 
                              sx={{ 
                                px: 0, 
                                py: 1,
                                borderLeft: '4px solid',
                                borderColor: activity.childName === 'Emma' ? 'primary.main' : 'secondary.main',
                                pl: 2,
                                my: 1,
                                backgroundColor: 'background.paper',
                                borderRadius: '4px',
                                boxShadow: 1
                              }}
                            >
                              <ListItemIcon sx={{ minWidth: 40 }}>
                                <Avatar 
                                  sx={{ 
                                    width: 32, 
                                    height: 32,
                                    bgcolor: activity.childName === 'Emma' ? 'primary.main' : 'secondary.main'
                                  }}
                                >
                                  {renderChildInitial(activity)}
                                </Avatar>
                              </ListItemIcon>
                              <ListItemText 
                                primary={
                                  <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
                                    {activity.title}
                                  </Typography>
                                }
                                secondary={
                                  <Box sx={{ display: 'flex', alignItems: 'center', mt: 0.5 }}>
                                    <TimeIcon sx={{ fontSize: 14, mr: 0.5, opacity: 0.7 }} />
                                    <Typography variant="body2" color="text.secondary">
                                      {formatInnerTime(activity.startTime)} - {formatInnerTime(activity.endTime)}
                                    </Typography>
                                  </Box>
                                }
                              />
                            </ListItem>
                          );
                        })}
                    </List>
                  </Box>
                ))
            ) : (
              <Box sx={{ 
                display: 'flex', 
                justifyContent: 'center', 
                alignItems: 'center', 
                height: 300, 
                flexDirection: 'column' 
              }}>
                <Typography variant="body1" color="text.secondary">
                  No upcoming activities scheduled.
                </Typography>
                <Button variant="outlined" sx={{ mt: 2 }} onClick={() => navigateWeek(0)}>
                  View This Week
                </Button>
              </Box>
            )}
          </Paper>
        )}

        {activeTab === 1 && (
          <Paper sx={{ p: isMobile ? 1 : 2, minHeight: '400px' }}>
            <Box sx={{ 
              display: 'flex', 
              flexDirection: isMobile ? 'column' : 'row',
              justifyContent: 'space-between', 
              alignItems: isMobile ? 'flex-start' : 'center', 
              mb: 2,
              gap: 2
            }}>
              <Box>
                <Typography variant="h6" sx={{ mb: 0.5 }}>
                  Weekly Schedule
                </Typography>
                <Typography variant="subtitle2" color="text.secondary">
                  {getWeekDateRange()}
                </Typography>
              </Box>
              
              <ButtonGroup size="small" variant="outlined">
                <Button onClick={() => navigateWeek(-1)}>Prev Week</Button>
                <Button onClick={resetToCurrentWeek} disabled={currentWeekOffset === 0}>This Week</Button>
                <Button onClick={() => navigateWeek(1)}>Next Week</Button>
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
                    sx={{ mb: isMobile ? 1 : 0 }}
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
                label="Hide empty slots"
                sx={{ ml: 0 }}
              />
            </Box>
            
            <TableContainer component={Paper} sx={{ 
              maxHeight: 600, 
              overflow: 'auto',
              '& .MuiTableCell-root': {
                padding: isMobile ? '6px 4px' : '8px 16px',
                fontSize: isMobile ? '0.75rem' : '0.875rem'
              }
            }}>
              <Table stickyHeader size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ minWidth: isMobile ? 60 : 80, fontWeight: 'bold' }}>Time</TableCell>
                    {(isMobile ? shortDaysOfWeek : daysOfWeek).map((day) => (
                      <TableCell key={day} sx={{ 
                        minWidth: isMobile ? 80 : 120, 
                        fontWeight: 'bold',
                        textAlign: 'center'
                      }}>
                        {day}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {visibleTimeSlots.length > 0 ? (
                    visibleTimeSlots.map((timeSlot) => (
                      <TableRow key={timeSlot.time24h} sx={{ '&:nth-of-type(even)': { backgroundColor: '#f5f5f5' } }}>
                        <TableCell sx={{ fontWeight: 'medium', whiteSpace: 'nowrap' }}>
                          {timeSlot.displayTime}
                        </TableCell>
                        {daysOfWeek.map((day) => {
                          const activities = getActivitiesForTimeSlot(day, timeSlot, adjustedActivities);
                          return (
                            <TableCell key={`${day}-${timeSlot.time24h}`} align="center">
                              {activities.length > 0 && (
                                <Box sx={{ 
                                  p: isMobile ? 0.5 : 1, 
                                  backgroundColor: activities[0].colorCode || 'primary.light', 
                                  color: '#fff',
                                  borderRadius: 1,
                                  fontSize: isMobile ? '0.65rem' : '0.75rem',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis'
                                }}>
                                  <Typography variant="caption" sx={{ fontWeight: 'bold', display: 'block' }}>
                                    {activities[0].title}
                                  </Typography>
                                  <Typography variant="caption" sx={{ display: isMobile ? 'none' : 'block' }}>
                                    {activities[0].childName} • {formatInnerTime(activities[0].startTime)}-{formatInnerTime(activities[0].endTime)}
                                  </Typography>
                                  {activities.length > 1 && (
                                    <Typography variant="caption" sx={{ 
                                      display: 'block',
                                      mt: 0.5,
                                      fontStyle: 'italic',
                                      fontSize: '0.65rem'
                                    }}>
                                      +{activities.length - 1} more
                                    </Typography>
                                  )}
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
                          No activities scheduled during this time period.
                        </Typography>
                        <Button 
                          size="small" 
                          variant="outlined" 
                          sx={{ mt: 1 }}
                          onClick={() => setCollapseEmpty(false)}
                        >
                          Show all time slots
                        </Button>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        )}

        {activeTab === 2 && (
          <CalendarView 
            activities={adjustedActivities} 
            onEventClick={handleEventClick}
          />
        )}
      </Box>

      {/* Updated PDF Export Dialog */}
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
      >
        <DialogTitle>
          Calendar PDF Export
        </DialogTitle>
        <DialogContent>
          <Box sx={{ py: 2, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {isExporting ? (
              <Box sx={{ textAlign: 'center', my: 3 }}>
                <CircularProgress size={40} />
                <Typography variant="body2" sx={{ mt: 2 }}>
                  Generating PDF...
                </Typography>
              </Box>
            ) : exportError ? (
              <Box sx={{ textAlign: 'center', my: 3 }}>
                <Typography color="error" variant="body1">
                  Error generating PDF: {exportError}
                </Typography>
                <Typography variant="body2" sx={{ mt: 2 }}>
                  Please try again later or contact support.
                </Typography>
              </Box>
            ) : (
              <>
                <Typography variant="body1" paragraph align="center">
                  Export your calendar to PDF to print or share.
                </Typography>
                <Box sx={{ mt: 2, display: 'flex', justifyContent: 'center' }}>
                  <Button
                    variant="contained"
                    color="primary"
                    startIcon={<DownloadIcon />}
                    onClick={async () => {
                      try {
                        setIsExporting(true);
                        await handlePDFDownload(adjustedActivities, activeTab === 0 ? 'daily' : activeTab === 1 ? 'weekly' : 'monthly');
                        setSnackbarMessage('PDF downloaded successfully!');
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
                  >
                    Download PDF
                  </Button>
                </Box>
              </>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => {
              if (!isExporting) {
                setShowPDF(false);
                setExportError(null);
              }
            }}
            disabled={isExporting}
          >
            Close
          </Button>
        </DialogActions>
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
      {dialogOpen && currentActivity && (
        <ActivityFormDialog
          open={dialogOpen}
          onClose={() => {
            setDialogOpen(false);
            setCurrentActivity(null);
          }}
          activity={currentActivity}
          onSubmit={handleEditActivity}
          title="Edit Activity"
          handleInputChange={handleActivityInputChange}
          handleSelectChange={handleActivitySelectChange}
          children={children}
        />
      )}
    </Box>
  );
};

export default Calendar; 