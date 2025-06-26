import React, { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Box, 
  Grid, 
  Paper, 
  Typography, 
  Card, 
  CardContent, 
  Avatar, 
  Chip, 
  Divider, 
  List, 
  ListItem, 
  ListItemText, 
  ListItemIcon,
  ListItemAvatar,
  useTheme,
  useMediaQuery,
  CircularProgress,
  Button,
  Alert,
  AlertTitle,
  Badge,
  IconButton,
  Tooltip
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { 
  AccessTime as TimeIcon, 
  LocationOn as LocationIcon,
  ArrowForward as ArrowIcon,
  CheckCircle as CheckIcon,
  Notifications as NotifyIcon,
  Dashboard as DashboardIcon,
  Add as AddIcon,
  Warning as WarningIcon,
  WifiOff as OfflineIcon,
  Wifi as OnlineIcon,
  Sync as SyncIcon,
  Close as CloseIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { getAllAccessibleChildProfiles } from '../services/childProfileService';
import { getAllAccessibleActivities } from '../services/activityService';
import { Activity as FirestoreActivity } from '../types/activity';
import { Child } from '../types/child';
import { 
  getPendingReminders, 
  getUnresolvedConflicts, 
  detectSchedulingConflicts,
  requestNotificationPermission,
  scheduleActivityReminder,
  markReminderAsSent,
  resolveConflict,
  type SmartReminder,
  type ConflictDetection
} from '../services/notificationService';
import { 
  isOnline, 
  getCachedActivities, 
  getCachedChildren, 
  cacheActivities, 
  cacheChildren,
  setupOfflineListeners,
  syncPendingChanges,
  isDataStale
} from '../services/offlineService';

// Get only today's activities
const getTodayActivities = (activities: Activity[]) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayDateString = today.toISOString().split('T')[0];
  console.log(`[getTodayActivities] Filtering for date: ${todayDateString}`);
  
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  return activities.filter((activity: Activity) => {
    const activityDate = new Date(activity.date);
    activityDate.setHours(0, 0, 0, 0);
    const activityDateString = activityDate.toISOString().split('T')[0];
    
    let matchesToday = false;
    if (!activity.isRecurring) {
      matchesToday = activityDate.getTime() === today.getTime();
      // console.log(`[getTodayActivities] Non-recurring: "${activity.title}" on ${activityDateString}. Matches today (${todayDateString}): ${matchesToday}`);
    } else if (activity.isRecurring && activity.recurrence) {
      const recurrence = activity.recurrence;
      if (recurrence.pattern === 'daily') {
        matchesToday = true;
      } else if (recurrence.pattern === 'weekly' && Array.isArray(recurrence.days)) {
        const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        const todayDayIndex = today.getDay();
        const todayDayName = daysOfWeek[todayDayIndex].toLowerCase();
        matchesToday = recurrence.days.some((day: string) => day.toLowerCase() === todayDayName);
      } else if (recurrence.pattern === 'monthly') {
        // For monthly, check if the original start day of month matches today's day of month
        const originalActivityStartDate = new Date(activity.recurrence.startDate || activity.date); // Use recurrence.startDate if available
        matchesToday = originalActivityStartDate.getDate() === today.getDate();
      }
      // console.log(`[getTodayActivities] Recurring: "${activity.title}" pattern ${recurrence.pattern}. Matches today (${todayDateString}): ${matchesToday}`);
    }
    if (matchesToday) console.log(`[getTodayActivities] MATCH: "${activity.title}" for date ${activityDateString} (Today is ${todayDateString})`);
    return matchesToday;
  });
};

// Get upcoming activities (from today onwards)
const getUpcomingActivities = (activities: Activity[]) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  console.log(`[getUpcomingActivities] Filtering for activities on or after ${today.toISOString().split('T')[0]}`);

  return activities.filter((activity: Activity) => {
    const activityDate = new Date(activity.date);
    activityDate.setHours(0, 0, 0, 0);
    let isUpcoming = false;

    if (!activity.isRecurring) {
      isUpcoming = activityDate.getTime() >= today.getTime();
    } else if (activity.isRecurring && activity.recurrence) {
      // Basic check: if it's recurring, consider it potentially upcoming.
      // A more sophisticated check would calculate next actual occurrence.
      // For now, this matches the previous simple logic.
      isUpcoming = true; // This will be refined later.
    }
    // console.log(`[getUpcomingActivities] Activity: "${activity.title}" on ${activityDate.toISOString().split('T')[0]}. Is Upcoming: ${isUpcoming}`);
    return isUpcoming;
  }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime() || a.startTime.localeCompare(b.startTime));
};

// Group activities by child
const groupActivitiesByChild = (activities: Activity[]) => {
  const grouped: Record<string, Activity[]> = {};
  
  activities.forEach((activity: Activity) => {
    if (!grouped[activity.childName]) {
      grouped[activity.childName] = [];
    }
    grouped[activity.childName].push(activity);
  });
  
  // Sort activities by start time
  Object.keys(grouped).forEach(childName => {
    grouped[childName].sort((a: Activity, b: Activity) => {
      return a.startTime.localeCompare(b.startTime);
    });
  });
  
  return grouped;
};

// 在文件顶部添加 ActivityStatus 类型定义
interface Activity {
  id: string;
  title: string;
  date: Date;
  childName: string;
  startTime: string;
  endTime: string;
  location: string | undefined;
  notes?: string | undefined;
  [key: string]: any;
}

interface ActivityStatus {
  label: string;
  color: "default" | "primary" | "secondary" | "error" | "info" | "success" | "warning";
  icon: React.ReactElement | undefined;
  variant: "filled" | "outlined";
}

// 修复函数参数类型
const isActivityCompleted = (activity: Activity): boolean => {
  const now = new Date();
  const activityDate = new Date(activity.date); // Ensure this is just the date part for comparison with today
  activityDate.setHours(0,0,0,0);
  
  const today = new Date();
  today.setHours(0,0,0,0);

  // Only consider activities of today for completed status based on time
  if (activityDate.getTime() !== today.getTime()) {
    return false; // Not today, so not completed today by time
  }

  const [endHours, endMinutes] = activity.endTime.split(':').map(Number);
  const endTimeToday = new Date(); // Use current date, then set hours/minutes
  endTimeToday.setHours(endHours, endMinutes, 0, 0);
  
  const completed = now > endTimeToday;
  // console.log(`[isActivityCompleted] Activity: "${activity.title}" (Date: ${activityDate.toISOString().split('T')[0]}, End: ${activity.endTime}). Now: ${now.toISOString()}. EndTimeToday: ${endTimeToday.toISOString()}. Completed: ${completed}`);
  return completed;
};

const isActivityUpcoming = (activity: Activity): boolean => {
  const now = new Date();
  const [hours, minutes] = activity.startTime.split(':').map(Number);
  
  const startTime = new Date(now);
  startTime.setHours(hours, minutes, 0, 0);
  
  // Calculate difference in hours
  const diffMs = startTime.getTime() - now.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);
  
  return diffHours > 0 && diffHours <= 2 && !isActivityCompleted(activity);
};

const isActivityInProgress = (activity: Activity): boolean => {
  const now = new Date();
  
  const [startHours, startMinutes] = activity.startTime.split(':').map(Number);
  const startTime = new Date(now);
  startTime.setHours(startHours, startMinutes, 0, 0);
  
  const [endHours, endMinutes] = activity.endTime.split(':').map(Number);
  const endTime = new Date(now);
  endTime.setHours(endHours, endMinutes, 0, 0);
  
  return now >= startTime && now <= endTime;
};

const formatTime = (time24h: string): string => {
  const [hours, minutes] = time24h.split(':');
  const hour = parseInt(hours, 10);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minutes} ${ampm}`;
};

const getActivityStatus = (activity: Activity): ActivityStatus => {
  if (isActivityCompleted(activity)) {
    return { 
      label: 'Completed', 
      color: "success",
      icon: <CheckIcon fontSize="small" />,
      variant: "outlined"
    };
  }
  
  if (isActivityInProgress(activity)) {
    return { 
      label: 'In Progress', 
      color: "primary",
      icon: undefined,
      variant: "filled"
    };
  }
  
  if (isActivityUpcoming(activity)) {
    return { 
      label: 'Coming Up', 
      color: "warning",
      icon: <NotifyIcon fontSize="small" />,
      variant: "filled"
    };
  }
  
  return { 
    label: 'Planned', 
    color: "default",
    icon: undefined,
    variant: "outlined"
  };
};

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isDarkMode = theme.palette.mode === 'dark';
  
  // Add state for real data
  const [children, setChildren] = useState<Child[]>([]);
  const [firestoreActivities, setFirestoreActivities] = useState<FirestoreActivity[]>([]);
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });

  // New state for notifications and offline functionality
  const [pendingReminders, setPendingReminders] = useState<SmartReminder[]>([]);
  const [conflicts, setConflicts] = useState<ConflictDetection[]>([]);
  const [isOffline, setIsOffline] = useState(!isOnline());
  const [notificationPermission, setNotificationPermission] = useState(Notification.permission);
  const [dismissedConflicts, setDismissedConflicts] = useState<string[]>([]);

  // Setup offline listeners
  useEffect(() => {
    const cleanup = setupOfflineListeners(
      () => {
        setIsOffline(false);
        console.log('App is back online');
        // Sync pending changes when back online
        syncPendingChanges(async (changes) => {
          console.log('Syncing pending changes:', changes);
          // Here you would implement the actual sync logic
        }).catch(console.error);
      },
      () => {
        setIsOffline(true);
        console.log('App is offline');
      }
    );

    return cleanup;
  }, []);

  // Load notifications and conflicts
  useEffect(() => {
    const loadNotifications = async () => {
      if (!user) return;
      
      try {
        const [reminders, conflictData] = await Promise.all([
          getPendingReminders(user.uid),
          getUnresolvedConflicts(user.uid)
        ]);
        
        setPendingReminders(reminders);
        setConflicts(conflictData.filter(c => !dismissedConflicts.includes(c.id || '')));
      } catch (error) {
        console.error('Error loading notifications:', error);
      }
    };

    loadNotifications();
  }, [user, dismissedConflicts]);

  // Request notification permission on mount
  useEffect(() => {
    const setupNotifications = async () => {
      const hasPermission = await requestNotificationPermission();
      setNotificationPermission(hasPermission ? 'granted' : 'denied');
    };

    setupNotifications();
  }, []);

  // Detect conflicts when activities change
  useEffect(() => {
    const checkConflicts = async () => {
      if (!user || firestoreActivities.length === 0) return;
      
      try {
        const detectedConflicts = await detectSchedulingConflicts(user.uid, firestoreActivities);
        if (detectedConflicts.length > 0) {
          setConflicts(prev => [...prev, ...detectedConflicts]);
        }
      } catch (error) {
        console.error('Error detecting conflicts:', error);
      }
    };

    checkConflicts();
  }, [user, firestoreActivities]);

  // Handle dismissing conflicts
  const handleDismissConflict = async (conflictId: string) => {
    try {
      await resolveConflict(conflictId, 'Dismissed by user');
      setDismissedConflicts(prev => [...prev, conflictId]);
      setConflicts(prev => prev.filter(c => c.id !== conflictId));
    } catch (error) {
      console.error('Error dismissing conflict:', error);
    }
  };

  // Handle dismissing reminders
  const handleDismissReminder = async (reminderId: string) => {
    try {
      await markReminderAsSent(reminderId);
      setPendingReminders(prev => prev.filter(r => r.id !== reminderId));
    } catch (error) {
      console.error('Error dismissing reminder:', error);
    }
  };

  // Fetch real data from Firestore
  useEffect(() => {
    const fetchData = async () => {
      if (!user) {
        console.log('Dashboard: No user found, skipping data fetch');
        return;
      }
      
      try {
        console.log('Dashboard: Starting to fetch data for user:', user.uid, user.email);
        setLoading(true);
        
        // Check if offline and use cached data
        if (isOffline) {
          console.log('Dashboard: Offline mode - loading cached data');
          const cachedChildrenData = getCachedChildren();
          const cachedActivitiesData = getCachedActivities();
          
          if (cachedChildrenData.length > 0 || cachedActivitiesData.length > 0) {
            setChildren(cachedChildrenData);
            setFirestoreActivities(cachedActivitiesData);
            setSnackbar({ 
              open: true, 
              message: 'Showing cached data (offline mode)', 
              severity: 'success' 
            });
          } else {
            setSnackbar({ 
              open: true, 
              message: 'No cached data available offline', 
              severity: 'error' 
            });
          }
          setLoading(false);
          return;
        }
        
        // Online mode - fetch fresh data
        console.log('Dashboard: Fetching child profiles for user:', user.uid);
        const childrenData = await getAllAccessibleChildProfiles(user.uid);
        console.log('Dashboard: All accessible child profiles fetched for user:', user.uid, JSON.stringify(childrenData, null, 2));
        setChildren(childrenData || []);
        
        // Cache children data for offline use
        if (childrenData && childrenData.length > 0) {
          cacheChildren(childrenData);
        }
        
        // Then load activities for this user
        console.log('Dashboard: Fetching activities...');
        const userActivities = await getAllAccessibleActivities(user.uid);
        console.log('Dashboard: Firestore activities fetched:', JSON.stringify(userActivities, null, 2));
        setFirestoreActivities(userActivities || []);
        
        // Cache activities data for offline use
        if (userActivities && userActivities.length > 0) {
          cacheActivities(userActivities);
        }
        
        console.log('Dashboard: Data fetch complete');
        setLoading(false);
      } catch (error) {
        console.error('Error loading dashboard data:', error);
        
        // Fallback to cached data on error
        console.log('Dashboard: Error occurred - trying cached data');
        const cachedChildrenData = getCachedChildren();
        const cachedActivitiesData = getCachedActivities();
        
        if (cachedChildrenData.length > 0 || cachedActivitiesData.length > 0) {
          setChildren(cachedChildrenData);
          setFirestoreActivities(cachedActivitiesData);
          setSnackbar({ 
            open: true, 
            message: 'Using cached data due to connection error', 
            severity: 'success' 
          });
        } else {
          setSnackbar({ 
            open: true, 
            message: 'Failed to load dashboard data. Please try again.', 
            severity: 'error' 
          });
        }
        setLoading(false);
      }
    };
    
    console.log('Dashboard: Initial data fetch triggered');
    fetchData();
  }, [user, isOffline]);

  // Map Firestore activities to include child names for display
  const dashboardActivities: Activity[] = useMemo(() => {
    console.log(`[Dashboard] Mapping dashboardActivities. firestoreActivities count: ${firestoreActivities.length}, children count: ${children.length}`);
    return firestoreActivities.map(activity => {
      let childName = 'Unknown Child';
      let childColor = theme.palette.grey[500]; // Default color

      // Try to find child name using activity.childId
      if (activity.childId) {
        const child = children.find(c => c.id === activity.childId);
        if (child) {
          childName = child.name;
          childColor = child.colorCode || child.color || childColor;
        }
      }
      // If not found and activity.children array exists and has items, try the first child from the array
      if (childName === 'Unknown Child' && activity.children && activity.children.length > 0) {
        const firstChildId = activity.children[0];
        const child = children.find(c => c.id === firstChildId);
        if (child) {
          childName = child.name;
          childColor = child.colorCode || child.color || childColor;
        }
      }

      return {
        id: activity.id,
        title: activity.title,
        date: new Date(activity.date), // Ensure date is a Date object
        childName: childName,
        childColor: childColor, // Add childColor to the mapped activity
        startTime: activity.startTime,
        endTime: activity.endTime,
        location: activity.location,
        notes: activity.notes,
        isRecurring: activity.isRecurring,
        recurrence: activity.recurrence,
        status: activity.status, // Include status
        parentId: activity.parentId, // Include parentId
        children: activity.children, // Include children array
        childId: activity.childId // Include original childId
      };
    });
  }, [firestoreActivities, children, theme.palette.grey]); // Added children and theme.palette.grey
  
  // Get today's activities grouped by child
  const todayActivities = useMemo(() => {
    console.log('[Dashboard] Calculating todayActivities. Input count:', dashboardActivities.length);
    const result = getTodayActivities(dashboardActivities);
    console.log('[Dashboard] Calculated todayActivities. Output count:', result.length, JSON.stringify(result.slice(0,5), null, 2));
    
    // Sort activities: Ongoing > Upcoming > Completed
    type ActivityStatusLabel = 'In Progress' | 'Coming Up' | 'Planned' | 'Completed';

    const sortedResult = result.sort((a, b) => {
      const statusA = getActivityStatus(a).label as ActivityStatusLabel;
      const statusB = getActivityStatus(b).label as ActivityStatusLabel;

      const order: Record<ActivityStatusLabel, number> = {
        'In Progress': 1,
        'Coming Up': 2,
        'Planned': 3, // Planned activities that are not yet upcoming or in progress
        'Completed': 4,
      };

      if (order[statusA] !== order[statusB]) {
        return order[statusA] - order[statusB];
      }
      // If statuses are the same, sort by start time
      return a.startTime.localeCompare(b.startTime);
    });
    
    console.log('[Dashboard] Sorted todayActivities. Output count:', sortedResult.length, JSON.stringify(sortedResult.slice(0,5), null, 2));
    return sortedResult;
  }, [dashboardActivities]);

  const upcomingActivitiesOverall = useMemo(() => {
    console.log('[Dashboard] Calculating upcomingActivitiesOverall. Input count:', dashboardActivities.length);
    const result = getUpcomingActivities(dashboardActivities);
    console.log('[Dashboard] Calculated upcomingActivitiesOverall. Output count:', result.length, JSON.stringify(result.slice(0,5), null, 2));
    return result;
  }, [dashboardActivities]);

  const activitiesToDisplay = useMemo(() => {
    console.log(`[Dashboard] Determining activitiesToDisplay. todayActivities count: ${todayActivities.length}, upcomingActivitiesOverall count: ${upcomingActivitiesOverall.length}`);
    if (todayActivities.length > 0) {
      console.log('[Dashboard] Using todayActivities for display.');
      return todayActivities;
    }
    console.log('[Dashboard] Using upcomingActivitiesOverall for display.');
    return upcomingActivitiesOverall;
  }, [todayActivities, upcomingActivitiesOverall]);

  const activitiesByChild = useMemo(() => groupActivitiesByChild(activitiesToDisplay), [activitiesToDisplay]);
  
  // Count completed and upcoming activities
  const stats = useMemo(() => {
    const completed = todayActivities.filter(isActivityCompleted).length; 
    // Correctly use isActivityUpcoming and isActivityInProgress for the upcoming count for today
    const upcoming = todayActivities.filter(activity => 
      !isActivityCompleted(activity) && 
      (isActivityUpcoming(activity) || isActivityInProgress(activity))
    ).length; 
    console.log(`[Dashboard] Stats calculation: Today Total: ${todayActivities.length}, Completed: ${completed}, Upcoming (includes in-progress): ${upcoming}`);
    return { completed, upcoming, total: todayActivities.length };
  }, [todayActivities]); // Removed isActivityUpcomingOrInProgress from dependencies as it's not used

  if (loading) {
    return (
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '50vh' 
      }}>
        <CircularProgress sx={{ color: '#06B6D4' }} />
      </Box>
    );
  }

  return (
    <Box sx={{ 
      p: isMobile ? 1 : 2, 
      backgroundColor: isDarkMode ? '#121212' : '#f5f5f5', 
      minHeight: '100vh',
      color: isDarkMode ? '#EAEAEA' : '#333333' 
    }}>
      {/* Offline Status Indicator */}
      {isOffline && (
        <Alert 
          severity="warning" 
          sx={{ 
            mb: 2, 
            borderRadius: '12px',
            backgroundColor: isDarkMode ? alpha('#FF9800', 0.2) : alpha('#FF9800', 0.1),
            color: isDarkMode ? '#FFFFFF' : '#333333',
            border: `1px solid ${isDarkMode ? 'rgba(255, 152, 0, 0.4)' : 'rgba(255, 152, 0, 0.2)'}`,
          }}
          icon={<OfflineIcon />}
          action={
            <Tooltip title="Sync when back online">
              <IconButton size="small" sx={{ color: isDarkMode ? '#FFFFFF' : '#333333' }}>
                <SyncIcon />
              </IconButton>
            </Tooltip>
          }
        >
          <AlertTitle>You're offline</AlertTitle>
          Showing cached data. Changes will sync when you're back online.
        </Alert>
      )}

      {/* Notification Permission Alert */}
      {notificationPermission !== 'granted' && (
        <Alert 
          severity="info" 
          sx={{ 
            mb: 2, 
            borderRadius: '12px',
            backgroundColor: isDarkMode ? alpha('#2196F3', 0.2) : alpha('#2196F3', 0.1),
            color: isDarkMode ? '#FFFFFF' : '#333333',
            border: `1px solid ${isDarkMode ? 'rgba(33, 150, 243, 0.4)' : 'rgba(33, 150, 243, 0.2)'}`,
          }}
          icon={<NotifyIcon />}
          action={
            <Button 
              size="small" 
              onClick={async () => {
                const hasPermission = await requestNotificationPermission();
                setNotificationPermission(hasPermission ? 'granted' : 'denied');
              }}
              sx={{ color: isDarkMode ? '#FFFFFF' : '#333333' }}
            >
              Enable
            </Button>
          }
        >
          <AlertTitle>Enable Notifications</AlertTitle>
          Get reminders for upcoming activities and schedule alerts.
        </Alert>
      )}

      {/* Conflict Alerts */}
      {conflicts.map((conflict) => (
        <Alert 
          key={conflict.id}
          severity="error" 
          sx={{ 
            mb: 2, 
            borderRadius: '12px',
            backgroundColor: isDarkMode ? alpha('#F44336', 0.2) : alpha('#F44336', 0.1),
            color: isDarkMode ? '#FFFFFF' : '#333333',
            border: `1px solid ${isDarkMode ? 'rgba(244, 67, 54, 0.4)' : 'rgba(244, 67, 54, 0.2)'}`,
          }}
          icon={<WarningIcon />}
          action={
            <IconButton 
              size="small" 
              onClick={() => handleDismissConflict(conflict.id || '')}
              sx={{ color: isDarkMode ? '#FFFFFF' : '#333333' }}
            >
              <CloseIcon />
            </IconButton>
          }
        >
          <AlertTitle>Scheduling Conflict Detected</AlertTitle>
          {conflict.conflictingActivities.map((activity, index) => (
            <Typography key={index} variant="body2" sx={{ mt: 0.5 }}>
              • {activity.title} for {activity.childName} at {formatTime(activity.startTime)}
            </Typography>
          ))}
        </Alert>
      ))}

      {/* Pending Reminders */}
      {pendingReminders.slice(0, 3).map((reminder) => (
        <Alert 
          key={reminder.id}
          severity="info" 
          sx={{ 
            mb: 2, 
            borderRadius: '12px',
            backgroundColor: isDarkMode ? alpha('#06B6D4', 0.2) : alpha('#06B6D4', 0.1),
            color: isDarkMode ? '#FFFFFF' : '#333333',
            border: `1px solid ${isDarkMode ? 'rgba(6, 182, 212, 0.4)' : 'rgba(6, 182, 212, 0.2)'}`,
          }}
          icon={<NotifyIcon />}
          action={
            <IconButton 
              size="small" 
              onClick={() => handleDismissReminder(reminder.id || '')}
              sx={{ color: isDarkMode ? '#FFFFFF' : '#333333' }}
            >
              <CloseIcon />
            </IconButton>
          }
        >
          <AlertTitle>Upcoming Activity</AlertTitle>
          {reminder.message}
        </Alert>
      ))}

      {/* Status Bar with Online/Offline and Notification Count */}
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        mb: 3,
        p: 2,
        borderRadius: '12px',
        backgroundColor: isDarkMode ? alpha('#121212', 0.8) : alpha('#FFFFFF', 0.8),
        border: `1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
      }}>
        <Typography 
          variant="h4" 
          sx={{ 
            fontWeight: 600,
            color: isDarkMode ? '#FFFFFF' : '#333333',
            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
          }}
        >
          Dashboard
        </Typography>
        
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {/* Notification Badge */}
          <Badge 
            badgeContent={pendingReminders.length + conflicts.length} 
            color="error"
            sx={{
              '& .MuiBadge-badge': {
                backgroundColor: '#F472B6',
                color: '#FFFFFF'
              }
            }}
          >
            <NotifyIcon sx={{ color: isDarkMode ? '#9CA3AF' : '#666666' }} />
          </Badge>
          
          {/* Online/Offline Status */}
          <Tooltip title={isOffline ? 'Offline' : 'Online'}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              {isOffline ? (
                <OfflineIcon sx={{ color: '#FF9800' }} />
              ) : (
                <OnlineIcon sx={{ color: '#4CAF50' }} />
              )}
              <Typography 
                variant="body2" 
                sx={{ 
                  color: isOffline ? '#FF9800' : '#4CAF50',
                  fontWeight: 500,
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                }}
              >
                {isOffline ? 'Offline' : 'Online'}
              </Typography>
            </Box>
          </Tooltip>
        </Box>
      </Box>

      {/* Removed Dashboard Header Paper component */}

      {loading ? (
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          height: '50vh' 
        }}>
          <CircularProgress sx={{ color: '#06B6D4' }} />
        </Box>
      ) : (
        <Grid container spacing={3}>
          {/* Today's Overview Card */}
          <Grid item xs={12} md={4}>
            <Paper sx={{ 
              p: 3, 
              borderRadius: '16px',
              background: isDarkMode 
                ? 'linear-gradient(135deg, rgba(6, 182, 212, 0.15) 0%, rgba(59, 130, 246, 0.15) 100%)'
                : 'linear-gradient(135deg, rgba(6, 182, 212, 0.05) 0%, rgba(59, 130, 246, 0.05) 100%)',
              backdropFilter: 'blur(10px)',
              border: isDarkMode 
                ? '1px solid rgba(6, 182, 212, 0.3)'
                : '1px solid rgba(6, 182, 212, 0.1)',
              boxShadow: isDarkMode
                ? '0 4px 20px rgba(0, 0, 0, 0.2), 0 0 10px rgba(6, 182, 212, 0.2) inset'
                : '0 4px 20px rgba(0, 0, 0, 0.05), 0 0 10px rgba(6, 182, 212, 0.05) inset',
              backgroundColor: isDarkMode ? '#121212' : '#ffffff',
              height: '100%'
            }}>
              <Typography 
                variant="h5" 
                sx={{ 
                  mb: 2, 
                  fontWeight: 600,
                  color: isDarkMode ? '#FFFFFF' : '#333333',
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                }}
              >
                Today's Overview
              </Typography>
              
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 2 }}>
                <Chip 
                  icon={<CheckIcon style={{ color: isDarkMode ? '#FFFFFF' : '#06B6D4' }} />} 
                  label={`${stats.completed} Completed`}
                  sx={{ 
                    backgroundColor: isDarkMode ? alpha('#06B6D4', 0.2) : alpha('#06B6D4', 0.1),
                    color: isDarkMode ? '#FFFFFF' : '#06B6D4',
                    fontWeight: 600,
                    borderRadius: '10px',
                    border: `1px solid ${isDarkMode ? 'rgba(6, 182, 212, 0.4)' : 'rgba(6, 182, 212, 0.2)'}`,
                    fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                    '& .MuiChip-icon': { color: '#06B6D4' }
                  }}
                />
                <Chip 
                  icon={<NotifyIcon style={{ color: isDarkMode ? '#FFFFFF' : '#F472B6' }} />} 
                  label={`${stats.upcoming} Upcoming`}
                  sx={{ 
                    backgroundColor: isDarkMode ? alpha('#F472B6', 0.2) : alpha('#F472B6', 0.1),
                    color: isDarkMode ? '#FFFFFF' : '#F472B6',
                    fontWeight: 600,
                    borderRadius: '10px',
                    border: `1px solid ${isDarkMode ? 'rgba(244, 114, 182, 0.4)' : 'rgba(244, 114, 182, 0.2)'}`,
                    fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                    '& .MuiChip-icon': { color: '#F472B6' }
                  }}
                />
              </Box>
              
              <Divider sx={{ my: 2, backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' }} />
              
              <Typography 
                variant="body1" 
                sx={{ 
                  mb: 2, 
                  color: isDarkMode ? '#9CA3AF' : '#666666',
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                }}
              >
                {todayActivities.length === 0 
                  ? "No activities scheduled for today." 
                  : `You have ${todayActivities.length} ${todayActivities.length === 1 ? 'activity' : 'activities'} today.`}
              </Typography>
              
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                component={Link}
                to="/activities"
                sx={{
                  mt: 2,
                  background: 'linear-gradient(45deg, #06B6D4 30%, #3B82F6 90%)',
                  borderRadius: '12px',
                  fontWeight: 500,
                  textTransform: 'none',
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                  boxShadow: '0 4px 12px rgba(6, 182, 212, 0.3)',
                  '&:hover': {
                    boxShadow: '0 6px 16px rgba(6, 182, 212, 0.45)',
                  }
                }}
              >
                Add Activity
              </Button>
            </Paper>
          </Grid>

          {/* Children Overview Card */}
          <Grid item xs={12} md={8}>
            <Paper sx={{ 
              p: 3, 
              borderRadius: '16px',
              background: isDarkMode 
                ? 'linear-gradient(135deg, rgba(244, 114, 182, 0.15) 0%, rgba(168, 85, 247, 0.15) 100%)'
                : 'linear-gradient(135deg, rgba(244, 114, 182, 0.05) 0%, rgba(168, 85, 247, 0.05) 100%)',
              backdropFilter: 'blur(10px)',
              border: isDarkMode 
                ? '1px solid rgba(244, 114, 182, 0.3)'
                : '1px solid rgba(244, 114, 182, 0.1)',
              boxShadow: isDarkMode
                ? '0 4px 20px rgba(0, 0, 0, 0.2), 0 0 10px rgba(244, 114, 182, 0.2) inset'
                : '0 4px 20px rgba(0, 0, 0, 0.05), 0 0 10px rgba(244, 114, 182, 0.05) inset',
              backgroundColor: isDarkMode ? '#121212' : '#ffffff'
            }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography 
                  variant="h5" 
                  sx={{ 
                    fontWeight: 600,
                    color: isDarkMode ? '#FFFFFF' : '#333333',
                    fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                  }}
                >
                  Children
                </Typography>
                <Button
                  variant="outlined"
                  component={Link}
                  to="/children"
                  endIcon={<ArrowIcon />}
                  sx={{
                    borderRadius: '10px',
                    textTransform: 'none',
                    borderColor: isDarkMode ? 'rgba(244, 114, 182, 0.5)' : 'rgba(244, 114, 182, 0.3)',
                    color: isDarkMode ? '#F472B6' : '#F472B6',
                    fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                    '&:hover': {
                      borderColor: '#F472B6',
                      backgroundColor: isDarkMode ? 'rgba(244, 114, 182, 0.1)' : 'rgba(244, 114, 182, 0.05)',
                    }
                  }}
                >
                  View All
                </Button>
              </Box>
              
              {children.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 3 }}>
                  <Typography 
                    sx={{ 
                      color: isDarkMode ? '#9CA3AF' : '#666666',
                      mb: 2,
                      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                    }}
                  >
                    No children added yet.
                  </Typography>
                  <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    component={Link}
                    to="/children"
                    sx={{
                      background: 'linear-gradient(45deg, #F472B6 30%, #A855F7 90%)',
                      borderRadius: '12px',
                      fontWeight: 500,
                      textTransform: 'none',
                      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                      boxShadow: '0 4px 12px rgba(244, 114, 182, 0.3)',
                      '&:hover': {
                        boxShadow: '0 6px 16px rgba(244, 114, 182, 0.45)',
                      }
                    }}
                  >
                    Add Child
                  </Button>
                </Box>
              ) : (
                <Grid container spacing={2}>
                  {children.slice(0, 4).map((child) => (
                    <Grid item xs={12} sm={6} key={child.id}>
                      <Card sx={{ 
                        borderRadius: '12px',
                        background: isDarkMode 
                          ? 'linear-gradient(to bottom, #121212, #121212)'
                          : 'linear-gradient(to bottom, rgba(255, 255, 255, 0.6), rgba(248, 249, 250, 0.6))',
                        boxShadow: isDarkMode
                          ? `0 4px 12px rgba(0, 0, 0, 0.2), 0 0 0 1px rgba(255, 255, 255, 0.05), 0 0 0 2px ${alpha(child.colorCode || '#F472B6', 0.2)}`
                          : `0 4px 12px rgba(0, 0, 0, 0.05), 0 0 0 1px rgba(0, 0, 0, 0.02), 0 0 0 2px ${alpha(child.colorCode || '#F472B6', 0.1)}`,
                        backdropFilter: 'blur(10px)',
                        transition: 'all 0.2s ease',
                        '&:hover': {
                          transform: 'translateY(-2px)',
                          boxShadow: isDarkMode
                            ? `0 6px 16px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(255, 255, 255, 0.07), 0 0 0 2px ${alpha(child.colorCode || '#F472B6', 0.25)}`
                            : `0 6px 16px rgba(0, 0, 0, 0.07), 0 0 0 1px rgba(0, 0, 0, 0.03), 0 0 0 2px ${alpha(child.colorCode || '#F472B6', 0.15)}`,
                        }
                      }}>
                        <CardContent sx={{ p: 2 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                            <Avatar 
                              sx={{ 
                                bgcolor: child.colorCode || '#F472B6',
                                width: 42,
                                height: 42,
                                fontSize: '1.2rem',
                                fontWeight: 'bold',
                              }}
                            >
                              {child.name.charAt(0).toUpperCase()}
                            </Avatar>
                            <Box>
                              <Typography 
                                variant="subtitle1" 
                                sx={{ 
                                  fontWeight: 'bold',
                                  color: isDarkMode ? '#FFFFFF' : '#333333',
                                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                                }}
                              >
                                {child.name}
                              </Typography>
                              <Typography 
                                variant="body2" 
                                sx={{ 
                                  color: isDarkMode ? '#9CA3AF' : '#666666',
                                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                                }}
                              >
                                {child.gender && child.age ? `${child.gender.charAt(0).toUpperCase() + child.gender.slice(1)}, ${child.age} years` : ''}
                              </Typography>
                            </Box>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              )}
            </Paper>
          </Grid>

          {/* Today's Activities Card */}
          {todayActivities.length > 0 && (
            <Grid item xs={12}>
              <Paper sx={{ 
                p: 3, 
                borderRadius: '16px',
                background: isDarkMode 
                  ? 'linear-gradient(135deg, rgba(168, 85, 247, 0.15) 0%, rgba(59, 130, 246, 0.15) 100%)'
                  : 'linear-gradient(135deg, rgba(168, 85, 247, 0.05) 0%, rgba(59, 130, 246, 0.05) 100%)',
                backdropFilter: 'blur(10px)',
                border: isDarkMode 
                  ? '1px solid rgba(168, 85, 247, 0.3)'
                  : '1px solid rgba(168, 85, 247, 0.1)',
                boxShadow: isDarkMode
                  ? '0 4px 20px rgba(0, 0, 0, 0.2), 0 0 10px rgba(168, 85, 247, 0.2) inset'
                  : '0 4px 20px rgba(0, 0, 0, 0.05), 0 0 10px rgba(168, 85, 247, 0.05) inset',
                backgroundColor: isDarkMode ? '#121212' : '#ffffff'
              }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography 
                    variant="h5" 
                    sx={{ 
                      fontWeight: 600,
                      color: isDarkMode ? '#FFFFFF' : '#333333',
                      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                    }}
                  >
                    Today's Activities
                  </Typography>
                  <Button
                    variant="outlined"
                    component={Link}
                    to="/activities"
                    endIcon={<ArrowIcon />}
                    sx={{
                      borderRadius: '10px',
                      textTransform: 'none',
                      borderColor: isDarkMode ? 'rgba(168, 85, 247, 0.5)' : 'rgba(168, 85, 247, 0.3)',
                      color: isDarkMode ? '#A855F7' : '#A855F7',
                      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                      '&:hover': {
                        borderColor: '#A855F7',
                        backgroundColor: isDarkMode ? 'rgba(168, 85, 247, 0.1)' : 'rgba(168, 85, 247, 0.05)',
                      }
                    }}
                  >
                    View All
                  </Button>
                </Box>
                
                <List sx={{ p: 0 }}>
                  {todayActivities.map((activity) => {
                    const status = getActivityStatus(activity);
                    return (
                      <ListItem 
                        key={activity.id}
                        sx={{ 
                          mb: 1.5, 
                          p: 2,
                          borderRadius: '12px',
                          backgroundColor: isDarkMode 
                            ? alpha('#121212', 0.6) 
                            : alpha('#FFFFFF', 0.6),
                          border: `1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)'}`,
                          backdropFilter: 'blur(5px)',
                          boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)',
                          '&:hover': {
                            backgroundColor: isDarkMode 
                              ? alpha('#121212', 0.8) 
                              : alpha('#FFFFFF', 0.8),
                          }
                        }}
                      >
                        <ListItemAvatar>
                          <Avatar sx={{ 
                            bgcolor: alpha('#A855F7', isDarkMode ? 0.2 : 0.1),
                            color: '#A855F7',
                            border: `1px solid ${isDarkMode ? 'rgba(168, 85, 247, 0.4)' : 'rgba(168, 85, 247, 0.2)'}`,
                          }}>
                            {activity.childName ? activity.childName.charAt(0).toUpperCase() : 'A'}
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={
                            <Typography 
                              variant="subtitle1" 
                              sx={{ 
                                fontWeight: 600,
                                color: isDarkMode ? '#FFFFFF' : '#333333',
                                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                              }}
                            >
                              {activity.title}
                            </Typography>
                          }
                          secondary={
                            <Box sx={{ mt: 0.5 }}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                                <TimeIcon sx={{ fontSize: '0.9rem', color: isDarkMode ? '#9CA3AF' : '#666666' }} />
                                <Typography 
                                  variant="body2" 
                                  sx={{ 
                                    color: isDarkMode ? '#9CA3AF' : '#666666',
                                    fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                                  }}
                                >
                                  {formatTime(activity.startTime)} - {formatTime(activity.endTime)}
                                </Typography>
                              </Box>
                              {activity.location && (
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                  <LocationIcon sx={{ fontSize: '0.9rem', color: isDarkMode ? '#9CA3AF' : '#666666' }} />
                                  <Typography 
                                    variant="body2" 
                                    sx={{ 
                                      color: isDarkMode ? '#9CA3AF' : '#666666',
                                      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                                    }}
                                  >
                                    {activity.location}
                                  </Typography>
                                </Box>
                              )}
                            </Box>
                          }
                        />
                        <Chip
                          label={status.label}
                          icon={status.icon ? status.icon : undefined}
                          color={status.color}
                          variant={status.variant}
                          size="small"
                          sx={{ 
                            ml: 1,
                            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                            fontWeight: 500,
                            borderRadius: '6px',
                          }}
                        />
                      </ListItem>
                    );
                  })}
                </List>
              </Paper>
            </Grid>
          )}
        </Grid>
      )}
    </Box>
  );
};

export default Dashboard; 
