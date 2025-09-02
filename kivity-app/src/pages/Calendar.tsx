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
import { AccessTime as TimeIcon, PictureAsPdf as PdfIcon, Close as CloseIcon, GetApp as DownloadIcon } from '@mui/icons-material';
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

// Time periods for filtering
const timePeriods = [
  { label: "All Day", value: "all", startHour: 0, endHour: 24 },
  { label: "AM (12AM-12PM)", value: "am", startHour: 0, endHour: 12 },
  { label: "PM (12PM-12AM)", value: "pm", startHour: 12, endHour: 24 }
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

const Calendar: React.FC = (): React.ReactElement => {
  const { user } = useAuth();
  const { t } = useLanguage();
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
  
  const [activities, setActivities] = useState<Activity[]>([]);
  const [children, setChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentActivity, setCurrentActivity] = useState<Activity | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);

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
    if (!user) return;

    try {
      setLoading(true);
      console.log('Fetching calendar data for user:', user.uid, user.email);
      
      const [activitiesData, childrenData] = await Promise.all([
        getAllAccessibleActivities(user.uid),
        getAllAccessibleChildProfiles(user.uid)
      ]);
      
      console.log(`Fetched ${childrenData.length} accessible children for calendar`);
      console.log(`Fetched ${activitiesData.length} accessible activities for calendar`);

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

  // Convert Firestore activities to CalendarActivity format
  const calendarActivities: Activity[] = useMemo(() => {
    return activities.map(activity => {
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
      }
      
      return {
        ...activity,
        childName: childName,
        colorCode: colorCode
      };
    });
  }, [activities, children]);

  // Adjust activities for week offset (ONLY for weekly view)
  const adjustedActivities: Activity[] = useMemo(() => {
    if (activeTab === 1 && currentWeekOffset !== 0) { // Apply week offset only for weekly view when offset is non-zero
      return calendarActivities.map(activity => {
        const newDate = new Date(activity.date);
        newDate.setDate(newDate.getDate() + (currentWeekOffset * 7));
        return { 
          ...activity, 
          date: format(newDate, 'yyyy-MM-dd')
        };
      });
    }
    return calendarActivities; // For daily, monthly, or weekly with no offset, use original activities
  }, [activeTab, currentWeekOffset, calendarActivities]);

  // Generate time slots based on selected period (needed for weekly view)
  const timeSlots = useMemo(
    () => generateDynamicTimeSlots(timePeriod),
    [timePeriod]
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
      
      console.log(`[Calendar DailyView] Filtered to ${filtered.length} activities for ${targetDateString}`);
      return filtered;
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

  // Filter slots that have activities if collapseEmpty is enabled
  const visibleTimeSlots = useMemo(() => {
    if (!collapseEmpty) return timeSlots;

    if (activeTab === 0) { // Daily View logic
      return timeSlots.filter(slot => {
        // upcomingActivities are already filtered for the current day
        const activitiesInSlot = upcomingActivities.filter(activity => {
          if (typeof activity.startTime === 'string' && typeof activity.endTime === 'string') {
            return slot.time24h >= activity.startTime && slot.time24h < activity.endTime;
          }
          return false;
        });
        return activitiesInSlot.length > 0;
      });
    } else { // Weekly View logic (activeTab === 1 or others if any)
      return timeSlots.filter(slot => {
        // Check if any day has an activity in this slot using adjustedActivities
        return daysOfWeek.some(day => { // daysOfWeek is ['Monday', 'Tuesday', ...]
          const activities = getActivitiesForTimeSlot(day, slot, adjustedActivities);
          return activities.length > 0;
        });
      });
    }
  }, [timeSlots, collapseEmpty, activeTab, upcomingActivities, adjustedActivities, daysOfWeek]); // Added activeTab, upcomingActivities, daysOfWeek for correct dependencies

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
      p: isMobile ? 1 : 2, 
      backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#f5f5f5', 
      minHeight: '100vh',
      color: theme.palette.mode === 'dark' ? '#EAEAEA' : '#333333',
      display: 'flex', 
      flexDirection: 'column', 
      height: '100vh'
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
          sx={{
            backgroundColor: theme.palette.mode === 'dark' ? 'rgba(33, 150, 243, 0.1)' : 'rgba(33, 150, 243, 0.05)',
            borderRadius: '12px',
            padding: '4px',
            '& .MuiToggleButton-root': {
              color: theme.palette.mode === 'dark' ? '#EAEAEA' : 'text.primary',
              borderColor: 'transparent',
              borderRadius: '8px !important',
              fontWeight: 500,
              textTransform: 'none',
              fontSize: '0.875rem',
              padding: '8px 16px',
              margin: '2px',
              '&:hover': {
                backgroundColor: theme.palette.mode === 'dark' 
                  ? 'rgba(33, 150, 243, 0.2)' 
                  : 'rgba(33, 150, 243, 0.1)',
                borderColor: 'transparent'
              },
              '&.Mui-selected': {
                backgroundColor: theme.palette.primary.main,
                color: 'white',
                borderColor: 'transparent',
                '&:hover': {
                  backgroundColor: theme.palette.primary.dark,
                  borderColor: 'transparent'
                }
              }
            }
          }}
        >
          <ToggleButton value={0} aria-label="daily view">
            Daily
          </ToggleButton>
          <ToggleButton value={1} aria-label="weekly view">
            Weekly
          </ToggleButton>
          <ToggleButton value={2} aria-label="monthly view">
            Monthly
          </ToggleButton>
        </ToggleButtonGroup>

        <Box sx={{ flexGrow: 1 }} />
        
        <Button
          variant="contained"
          startIcon={<PdfIcon />}
          onClick={() => setShowPDF(true)}
          sx={{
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
          <Paper sx={{ 
            p: isMobile ? 1 : 2, 
            minHeight: '400px',
            backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff',
            boxShadow: theme.palette.mode === 'dark' 
              ? '0 4px 20px rgba(0, 0, 0, 0.25)'
              : '0 4px 20px rgba(0, 0, 0, 0.05)'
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
                  Activities for: {formatDate(currentDate)}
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
                <Button onClick={() => resetToCurrentWeek()}>Today</Button>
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
                label="Hide empty slots"
                sx={{ ml: 0 }}
              />
            </Box>
            
            {/* Daily Schedule Table */}
            <TableContainer component={Paper} sx={{ 
              maxHeight: 600, 
              overflow: 'auto',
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
                    }}>Time</TableCell>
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
                          return timeSlot.time24h >= activity.startTime && timeSlot.time24h < activity.endTime;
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
                          <TableCell align="center" sx={{ backgroundColor: 'transparent' }}>
                            {activitiesInSlot.length > 0 && (
                              <Box 
                                sx={{ 
                                  p: isMobile ? 0.5 : 1, 
                                  backgroundColor: activitiesInSlot[0].colorCode || theme.palette.primary.light, 
                                  color: theme.palette.getContrastText(activitiesInSlot[0].colorCode || theme.palette.primary.light),
                                  borderRadius: 1,
                                  fontSize: isMobile ? '0.65rem' : '0.75rem',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  cursor: 'pointer'
                                }}
                                onClick={() => handleEventClick(activitiesInSlot[0])}
                              >
                                <Typography variant="caption" sx={{ fontWeight: 'bold', display: 'block' }}>
                                  {activitiesInSlot[0].title}
                                </Typography>
                                <Typography variant="caption" sx={{ display: isMobile ? 'none' : 'block' }}>
                                  {activitiesInSlot[0].childName} • {formatInnerTime(activitiesInSlot[0].startTime)}-{formatInnerTime(activitiesInSlot[0].endTime)}
                                </Typography>
                                {activitiesInSlot.length > 1 && (
                                  <Typography variant="caption" sx={{ 
                                    display: 'block',
                                    mt: 0.5,
                                    fontStyle: 'italic',
                                    fontSize: '0.65rem'
                                  }}>
                                    +{activitiesInSlot.length - 1} more
                                  </Typography>
                                )}
                              </Box>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={2} align="center" sx={{ py: 4 }}>
                        <Typography variant="body2" color="text.secondary">
                          No activities scheduled for {formatDate(currentDate)}
                          {collapseEmpty && " during this time period"}.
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
                            Show all time slots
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
                  Weekly Schedule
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
                <Button onClick={() => navigateWeek(-1)}>‹ Prev</Button>
                <Button onClick={resetToCurrentWeek} disabled={currentWeekOffset === 0}>This Week</Button>
                <Button onClick={() => navigateWeek(1)}>Next ›</Button>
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
                    }}>Time</TableCell>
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
                              sx={{ backgroundColor: 'transparent' }}
                            >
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

        {activeTab === 2 && (() => {
          console.log('[Calendar] Monthly view - passing calendarActivities:', calendarActivities.length, calendarActivities);
          return (
            <Paper sx={{
              p: isMobile ? 1 : 2,
              minHeight: '400px',
              backgroundColor: theme.palette.mode === 'dark' ? '#121212' : '#ffffff',
              boxShadow: theme.palette.mode === 'dark' 
                ? '0 4px 20px rgba(0, 0, 0, 0.25)'
                : '0 4px 20px rgba(0, 0, 0, 0.05)',
              '& .fc-theme-standard .fc-scrollgrid, & .fc-theme-standard td, & .fc-theme-standard th': {
                borderColor: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.12)' : undefined
              },
              '& .fc-day': {
                backgroundColor: theme.palette.mode === 'dark' ? '#121212' : undefined
              },
              '& .fc-day-other': {
                backgroundColor: theme.palette.mode === 'dark' ? '#1a1a1a' : undefined
              }
            }}>
              <CalendarView 
                activities={calendarActivities} 
                childProfiles={children}
                onEventClick={handleEventClick}
              />
            </Paper>
          );
        })()}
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
          title={isEditMode ? 'Edit Activity' : 'Add Activity'}
          handleInputChange={handleActivityInputChange}
          handleSelectChange={handleActivitySelectChange}
          children={children}
          onRecurrencePatternChange={handleRecurrencePatternChange}
          onToggleDay={handleToggleDay}
          weekdays={weekdays}
          isAdd={!isEditMode}
        />
      )}
    </Box>
  );
};

export default Calendar; 