import React, { useMemo } from 'react';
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
  useMediaQuery
} from '@mui/material';
import { 
  AccessTime as TimeIcon, 
  LocationOn as LocationIcon,
  ArrowForward as ArrowIcon,
  CheckCircle as CheckIcon,
  Notifications as NotifyIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';

// Mock data for demonstration with more details
const mockActivities = [
  {
    id: '1',
    title: 'Swimming Class',
    date: new Date(),
    childName: 'Emma',
    startTime: '15:00',
    endTime: '16:30',
    location: 'City Swimming Pool',
    notes: 'Bring swimsuit and towel'
  },
  {
    id: '2',
    title: 'Piano Lesson',
    date: new Date(),
    childName: 'Jack',
    startTime: '16:00',
    endTime: '17:00',
    location: 'Music School',
    notes: 'Practice Chopin'
  },
  {
    id: '3',
    title: 'Math Tutoring',
    date: new Date(new Date().setDate(new Date().getDate() + 1)),
    childName: 'Emma',
    startTime: '14:30',
    endTime: '15:30',
    location: 'Learning Center',
    notes: 'Homework due'
  },
  {
    id: '4',
    title: 'Science Club',
    date: new Date(),
    childName: 'Jack',
    startTime: '10:00',
    endTime: '11:30',
    location: 'Community Center',
    notes: 'Completed'
  },
  {
    id: '5',
    title: 'Art Class',
    date: new Date(),
    childName: 'Emma',
    startTime: '18:00',
    endTime: '19:30',
    location: 'Art Studio',
    notes: 'Bring sketchbook'
  },
];

// Get only today's activities
const getTodayActivities = (activities: any[]) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  return activities.filter((activity: any) => {
    const activityDate = new Date(activity.date);
    activityDate.setHours(0, 0, 0, 0);
    return activityDate.getTime() === today.getTime();
  });
};

// Group activities by child
const groupActivitiesByChild = (activities: any[]) => {
  const grouped: Record<string, any[]> = {};
  
  activities.forEach((activity: any) => {
    if (!grouped[activity.childName]) {
      grouped[activity.childName] = [];
    }
    grouped[activity.childName].push(activity);
  });
  
  // Sort activities by start time
  Object.keys(grouped).forEach(childName => {
    grouped[childName].sort((a: any, b: any) => {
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
      icon: <ArrowIcon fontSize="small" />,
      variant: "filled"
    };
  }
  
  if (isActivityUpcoming(activity)) {
    return { 
      label: 'Upcoming Soon', 
      color: "warning",
      icon: <NotifyIcon fontSize="small" />,
      variant: "filled"
    };
  }
  
  return { 
    label: 'Scheduled', 
    color: "default",
    icon: null,
    variant: "outlined"
  };
};

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  
  // Get today's activities grouped by child
  const todayActivities = useMemo(() => getTodayActivities(mockActivities), []);
  const activitiesByChild = useMemo(() => groupActivitiesByChild(todayActivities), [todayActivities]);
  
  // Count completed and upcoming activities
  const stats = useMemo(() => {
    const completed = todayActivities.filter(isActivityCompleted).length;
    const upcoming = todayActivities.filter(activity => !isActivityCompleted(activity)).length;
    return { completed, upcoming, total: todayActivities.length };
  }, [todayActivities]);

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
          background: 'linear-gradient(to right, #e0f7fa, #f1f8e9)', 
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
          {Object.entries(activitiesByChild).map(([childName, activities]) => (
            <Grid item xs={12} md={6} key={childName}>
              <Card 
                elevation={3} 
                sx={{ 
                  height: '100%',
                  borderTop: '4px solid',
                  borderColor: childName === 'Emma' ? 'primary.main' : 'secondary.main',
                }}
              >
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <Avatar 
                      sx={{ 
                        bgcolor: childName === 'Emma' ? 'primary.main' : 'secondary.main',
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
                                  : 'grey.300',
                            mb: 1,
                            bgcolor: isActivityInProgress(activity) ? 'rgba(33, 150, 243, 0.08)' : 'transparent',
                            borderRadius: 1
                          }}
                        >
                          <ListItemAvatar sx={{ mt: 0 }}>
                            <Avatar 
                              variant="rounded"
                              sx={{ 
                                bgcolor: isActivityCompleted(activity)
                                  ? 'success.light'
                                  : isActivityInProgress(activity)
                                    ? 'primary.light'
                                    : isActivityUpcoming(activity)
                                      ? 'warning.light'
                                      : 'grey.200'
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
          ))}
        </Grid>
      ) : (
        <Paper sx={{ p: 3, textAlign: 'center', mb: 3 }}>
          <Typography variant="body1" color="text.secondary">
            No activities scheduled for today.
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Go to Activities to schedule something new.
          </Typography>
        </Paper>
      )}

      {/* Quick Actions */}
      <Typography variant="h5" gutterBottom sx={{ mt: 4 }}>
        Quick Actions
      </Typography>
      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} md={4}>
          <Link to="/children" style={{ textDecoration: 'none' }}>
            <Paper
              sx={{
                p: 3,
                textAlign: 'center',
                height: '100%',
                transition: 'transform 0.2s, box-shadow 0.2s',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: 4,
                },
              }}
            >
              <Typography variant="h6">Children</Typography>
              <Typography color="text.secondary">
                Manage your children's profiles
              </Typography>
            </Paper>
          </Link>
        </Grid>

        <Grid item xs={12} sm={6} md={4}>
          <Link to="/activities" style={{ textDecoration: 'none' }}>
            <Paper
              sx={{
                p: 3,
                textAlign: 'center',
                height: '100%',
                transition: 'transform 0.2s, box-shadow 0.2s',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: 4,
                },
              }}
            >
              <Typography variant="h6">Activities</Typography>
              <Typography color="text.secondary">
                Schedule and manage activities
              </Typography>
            </Paper>
          </Link>
        </Grid>

        <Grid item xs={12} sm={6} md={4}>
          <Link to="/calendar" style={{ textDecoration: 'none' }}>
            <Paper
              sx={{
                p: 3,
                textAlign: 'center',
                height: '100%',
                transition: 'transform 0.2s, box-shadow 0.2s',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: 4,
                },
              }}
            >
              <Typography variant="h6">Calendar</Typography>
              <Typography color="text.secondary">
                View full schedule
              </Typography>
            </Paper>
          </Link>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard; 