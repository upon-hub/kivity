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
  CircularProgress
} from '@mui/material';
import { 
  AccessTime as TimeIcon, 
  LocationOn as LocationIcon,
  ArrowForward as ArrowIcon,
  CheckCircle as CheckIcon,
  Notifications as NotifyIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { getChildProfiles } from '../services/childProfileService';
import { getActivities } from '../services/activityService';
import { Activity as FirestoreActivity } from '../types/activity';
import { Child } from '../types/child';

// Get only today's activities
const getTodayActivities = (activities: Activity[]) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  return activities.filter((activity: Activity) => {
    // For non-recurring activities, check exact date match
    const activityDate = new Date(activity.date);
    activityDate.setHours(0, 0, 0, 0);
    
    // Direct date match for non-recurring activities
    if (activityDate.getTime() === today.getTime() && !activity.isRecurring) {
      return true;
    }
    
    // Handle recurring activities
    if (activity.isRecurring && activity.recurrence) {
      const recurrence = activity.recurrence;
      
      // Daily recurrence - always include
      if (recurrence.pattern === 'daily') {
        return true;
      }
      
      // Weekly recurrence - check if today's day of week is in the selected days
      if (recurrence.pattern === 'weekly' && Array.isArray(recurrence.days)) {
        const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        const todayDayIndex = today.getDay(); // 0 = Sunday, 1 = Monday, etc.
        const todayDayName = daysOfWeek[todayDayIndex].toLowerCase();
        
        return recurrence.days.some((day: string) => day.toLowerCase() === todayDayName);
      }
      
      // Monthly recurrence - check if it's the same day of month
      if (recurrence.pattern === 'monthly') {
        return activityDate.getDate() === today.getDate();
      }
    }
    
    return false;
  });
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
  location: string;
  notes?: string;
  [key: string]: any;
}

interface ActivityStatus {
  label: string;
  color: "default" | "primary" | "secondary" | "error" | "info" | "success" | "warning";
  icon: React.ReactNode | null;
  variant: "filled" | "outlined";
}

// 修复函数参数类型
const isActivityCompleted = (activity: Activity): boolean => {
  const now = new Date();
  const [hours, minutes] = activity.endTime.split(':').map(Number);
  
  const endTime = new Date(now);
  endTime.setHours(hours, minutes, 0, 0);
  
  return now > endTime;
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
      icon: null,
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
    icon: null,
    variant: "outlined"
  };
};

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  
  // Add state for real data
  const [children, setChildren] = useState<Child[]>([]);
  const [firestoreActivities, setFirestoreActivities] = useState<FirestoreActivity[]>([]);
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });

  // Fetch real data from Firestore
  useEffect(() => {
    const fetchData = async () => {
      if (!user) {
        console.log('Dashboard: No user found, skipping data fetch');
        return;
      }
      
      try {
        console.log('Dashboard: Starting to fetch data for user:', user.uid);
        setLoading(true);
        
        // Load children first
        console.log('Dashboard: Fetching child profiles...');
        const childrenData = await getChildProfiles(user.uid);
        console.log('Dashboard: Child profiles fetched:', childrenData ? childrenData.length : 0, 'children');
        setChildren(childrenData || []);
        
        // Then load activities for this user
        console.log('Dashboard: Fetching activities...');
        const userActivities = await getActivities(user.uid);
        console.log('Dashboard: Activities fetched:', userActivities ? userActivities.length : 0, 'activities');
        setFirestoreActivities(userActivities || []);
        
        console.log('Dashboard: Data fetch complete');
        setLoading(false);
      } catch (error) {
        console.error('Error loading dashboard data:', error);
        setSnackbar({ 
          open: true, 
          message: 'Failed to load dashboard data. Please try again.', 
          severity: 'error' 
        });
        setLoading(false);
      }
    };
    
    console.log('Dashboard: Initial data fetch triggered');
    fetchData();
  }, [user]);

  // Transform Firestore activities to the format needed by the dashboard
  const dashboardActivities: Activity[] = useMemo(() => {
    return firestoreActivities.map(activity => {
      // Find the child for this activity
      const child = children.find(c => c.id === activity.childId);
      
      // Handle activities with multiple children
      let childName = child?.name || 'Unknown Child';
      
      // If the activity has children array, handle multiple children
      if (activity.children && activity.children.length > 0) {
        const childrenNames = activity.children.map(childId => {
          const childObj = children.find(c => c.id === childId);
          return childObj?.name || 'Unknown Child';
        });
        
        if (childrenNames.length > 0) {
          childName = childrenNames.join(', ');
        }
      }
      
      // Parse the date string into a Date object
      const dateObj = activity.date ? new Date(activity.date) : new Date();
      
      return {
        id: activity.id,
        title: activity.title,
        date: dateObj,
        startTime: activity.startTime,
        endTime: activity.endTime,
        childName: childName,
        location: activity.location || 'No location specified',
        notes: activity.notes,
        colorCode: child?.colorCode || activity.color || '#1976d2',
        isRecurring: activity.isRecurring || false,
        recurrence: activity.recurrence
      };
    });
  }, [firestoreActivities, children]);
  
  // Get today's activities grouped by child
  const todayActivities = useMemo(() => getTodayActivities(dashboardActivities), [dashboardActivities]);
  const activitiesByChild = useMemo(() => groupActivitiesByChild(todayActivities), [todayActivities]);
  
  // Count completed and upcoming activities
  const stats = useMemo(() => {
    const completed = todayActivities.filter(isActivityCompleted).length;
    const upcoming = todayActivities.filter(activity => !isActivityCompleted(activity)).length;
    return { completed, upcoming, total: todayActivities.length };
  }, [todayActivities]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: isMobile ? 2 : 3 }}>
      <Typography variant="h4" gutterBottom>
        Welcome, {user?.displayName || 'User'}!
      </Typography>
      
      {/* Today's Overview Card */}
      <Paper 
        elevation={2} 
        sx={{ 
          p: 2, 
          mb: 3, 
          background: theme.palette.mode === 'dark' 
            ? 'linear-gradient(to right, rgba(0, 137, 123, 0.2), rgba(46, 125, 50, 0.2))' 
            : 'linear-gradient(to right, #e0f7fa, #f1f8e9)', 
          borderRadius: 2 
        }}
      >
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={7}>
            <Typography variant="h5">Today's Overview</Typography>
            <Typography variant="body1" sx={{ mt: 1 }}>
              {stats.total > 0 ? (
                <>
                  You have {stats.upcoming} upcoming {stats.upcoming === 1 ? 'activity' : 'activities'} today
                  {stats.completed > 0 && ` and ${stats.completed} completed`}.
                </>
              ) : (
                <>No activities scheduled for today.</>
              )}
            </Typography>
          </Grid>
          <Grid item xs={12} sm={5}>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', justifyContent: { xs: 'flex-start', sm: 'flex-end' } }}>
              <Chip 
                icon={<CheckIcon />} 
                label={`${stats.completed} Completed`} 
                variant="outlined" 
                color="success"
              />
              <Chip 
                icon={<NotifyIcon />} 
                label={`${stats.upcoming} Upcoming`} 
                variant="outlined" 
                color="primary"
              />
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Children's Activities for Today */}
      <Typography variant="h5" gutterBottom>
        Today's Activities
      </Typography>
      
      {Object.keys(activitiesByChild).length > 0 ? (
        <Grid container spacing={3}>
          {Object.entries(activitiesByChild).map(([childName, activities]) => {
            // Find child's color from children array
            const childColor = children.find(c => c.name === childName)?.colorCode || '#1976d2';
            
            return (
              <Grid item xs={12} md={6} key={childName}>
                <Card 
                  elevation={3} 
                  sx={{ 
                    height: '100%',
                    borderTop: '4px solid',
                    borderColor: childColor,
                  }}
                >
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                      <Avatar 
                        sx={{ 
                          bgcolor: childColor,
                          width: 40,
                          height: 40,
                          mr: 2
                        }}
                      >
                        {childName[0]}
                      </Avatar>
                      <Typography variant="h6">{childName}'s Schedule</Typography>
                    </Box>
                    
                    <Divider sx={{ mb: 2 }} />
                    
                    <List disablePadding>
                      {activities.map((activity) => {
                        const status = getActivityStatus(activity);
                        
                        return (
                          <ListItem 
                            key={activity.id}
                            alignItems="flex-start"
                            sx={{ 
                              px: 1, 
                              py: 1.5,
                              borderLeft: '3px solid',
                              borderColor: isActivityInProgress(activity) 
                                ? 'primary.main' 
                                : isActivityCompleted(activity) 
                                  ? 'success.main' 
                                  : isActivityUpcoming(activity)
                                    ? 'warning.main'
                                    : theme.palette.mode === 'dark' ? 'grey.600' : 'grey.300',
                              mb: 1,
                              bgcolor: isActivityInProgress(activity) 
                                ? (theme.palette.mode === 'dark' 
                                  ? 'rgba(33, 150, 243, 0.15)' 
                                  : 'rgba(33, 150, 243, 0.08)') 
                                : 'transparent',
                              borderRadius: 1
                            }}
                          >
                            <ListItemAvatar sx={{ mt: 0 }}>
                              <Avatar 
                                variant="rounded"
                                sx={{ 
                                  bgcolor: isActivityCompleted(activity)
                                    ? theme.palette.mode === 'dark' ? 'success.dark' : 'success.light'
                                    : isActivityInProgress(activity)
                                      ? theme.palette.mode === 'dark' ? 'primary.dark' : 'primary.light'
                                      : isActivityUpcoming(activity)
                                        ? theme.palette.mode === 'dark' ? 'warning.dark' : 'warning.light'
                                        : theme.palette.mode === 'dark' ? 'grey.800' : 'grey.200'
                                }}
                              >
                                <TimeIcon />
                              </Avatar>
                            </ListItemAvatar>
                            
                            <ListItemText
                              primary={
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <Typography variant="subtitle1" sx={{ fontWeight: 'medium' }}>
                                    {activity.title}
                                  </Typography>
                                  <Chip 
                                    size="small" 
                                    label={status.label}
                                    color={status.color}
                                    icon={status.icon as React.ReactElement || undefined}
                                    variant={status.variant}
                                    sx={{ ml: 1 }}
                                  />
                                </Box>
                              }
                              secondary={
                                <>
                                  <Box sx={{ display: 'flex', alignItems: 'center', mt: 0.5 }}>
                                    <TimeIcon sx={{ fontSize: 14, mr: 0.5, opacity: 0.7 }} />
                                    <Typography variant="body2" color="text.secondary">
                                      {formatTime(activity.startTime)} - {formatTime(activity.endTime)}
                                    </Typography>
                                  </Box>
                                  
                                  <Box sx={{ display: 'flex', alignItems: 'center', mt: 0.5 }}>
                                    <LocationIcon sx={{ fontSize: 14, mr: 0.5, opacity: 0.7 }} />
                                    <Typography variant="body2" color="text.secondary">
                                      {activity.location}
                                    </Typography>
                                  </Box>
                                  
                                  {activity.notes && (
                                    <Typography 
                                      variant="body2" 
                                      color="text.secondary"
                                      sx={{ 
                                        mt: 0.5, 
                                        fontStyle: 'italic',
                                        opacity: 0.8
                                      }}
                                    >
                                      {activity.notes}
                                    </Typography>
                                  )}
                                </>
                              }
                            />
                          </ListItem>
                        );
                      })}
                    </List>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      ) : (
        <Paper sx={{ 
          p: 3, 
          textAlign: 'center', 
          mb: 3,
          backgroundColor: theme.palette.mode === 'dark' ? 'rgba(66, 66, 66, 0.5)' : undefined
        }}>
          <Typography variant="body1" color="text.secondary">
            No activities scheduled for today.
          </Typography>
          <Typography variant="body2" sx={{ mt: 1 }}>
            <Link to="/activities" style={{ textDecoration: 'none', color: theme.palette.primary.main }}>
              Add some activities
            </Link>
            {' '}to get started!
          </Typography>
        </Paper>
      )}
      
      {/* Quick Links and Stats */}
      <Box sx={{ mt: 4 }}>
        <Typography variant="h5" gutterBottom>
          Quick Links
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={3}>
            <Card 
              component={Link} 
              to="/activities"
              sx={{ 
                textDecoration: 'none',
                display: 'flex',
                flexDirection: 'column',
                height: '100%',
                transition: 'transform 0.2s, box-shadow 0.2s',
                backgroundColor: theme.palette.mode === 'dark' ? 'rgba(66, 66, 66, 0.5)' : undefined,
                '&:hover': {
                  transform: 'translateY(-5px)',
                  boxShadow: theme.palette.mode === 'dark' ? '0 8px 16px rgba(0,0,0,0.4)' : 4
                }
              }}
            >
              <CardContent sx={{ flexGrow: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Typography variant="h6" component="div" gutterBottom>
                    Activities
                  </Typography>
                  <ArrowIcon sx={{ color: 'primary.main' }} />
                </Box>
                <Typography variant="body2" color="text.secondary">
                  Manage your children's activities
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} sm={6} md={3}>
            <Card 
              component={Link} 
              to="/children"
              sx={{ 
                textDecoration: 'none',
                display: 'flex',
                flexDirection: 'column',
                height: '100%',
                transition: 'transform 0.2s, box-shadow 0.2s',
                backgroundColor: theme.palette.mode === 'dark' ? 'rgba(66, 66, 66, 0.5)' : undefined,
                '&:hover': {
                  transform: 'translateY(-5px)',
                  boxShadow: theme.palette.mode === 'dark' ? '0 8px 16px rgba(0,0,0,0.4)' : 4
                }
              }}
            >
              <CardContent sx={{ flexGrow: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Typography variant="h6" component="div" gutterBottom>
                    Children
                  </Typography>
                  <ArrowIcon sx={{ color: 'primary.main' }} />
                </Box>
                <Typography variant="body2" color="text.secondary">
                  Manage your children's profiles
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} sm={6} md={3}>
            <Card 
              component={Link} 
              to="/calendar"
              sx={{ 
                textDecoration: 'none',
                display: 'flex',
                flexDirection: 'column',
                height: '100%',
                transition: 'transform 0.2s, box-shadow 0.2s',
                backgroundColor: theme.palette.mode === 'dark' ? 'rgba(66, 66, 66, 0.5)' : undefined,
                '&:hover': {
                  transform: 'translateY(-5px)',
                  boxShadow: theme.palette.mode === 'dark' ? '0 8px 16px rgba(0,0,0,0.4)' : 4
                }
              }}
            >
              <CardContent sx={{ flexGrow: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Typography variant="h6" component="div" gutterBottom>
                    Calendar
                  </Typography>
                  <ArrowIcon sx={{ color: 'primary.main' }} />
                </Box>
                <Typography variant="body2" color="text.secondary">
                  View schedule in calendar format
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} sm={6} md={3}>
            <Card 
              component={Link} 
              to="/settings"
              sx={{ 
                textDecoration: 'none',
                display: 'flex',
                flexDirection: 'column',
                height: '100%',
                transition: 'transform 0.2s, box-shadow 0.2s',
                backgroundColor: theme.palette.mode === 'dark' ? 'rgba(66, 66, 66, 0.5)' : undefined,
                '&:hover': {
                  transform: 'translateY(-5px)',
                  boxShadow: theme.palette.mode === 'dark' ? '0 8px 16px rgba(0,0,0,0.4)' : 4
                }
              }}
            >
              <CardContent sx={{ flexGrow: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Typography variant="h6" component="div" gutterBottom>
                    Settings
                  </Typography>
                  <ArrowIcon sx={{ color: 'primary.main' }} />
                </Box>
                <Typography variant="body2" color="text.secondary">
                  Configure your account settings
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>
    </Box>
  );
};

export default Dashboard; 