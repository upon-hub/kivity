import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Button,
  Typography,
  Grid,
  Card,
  CardContent,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Paper,
  Snackbar,
  Alert,
  AlertColor,
  Tooltip,
  Chip,
  CircularProgress,
  DialogContentText,
  Avatar,
  Divider
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Share as ShareIcon,
  Star as StarIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { addChild, updateChild, deleteChild, getAllAccessibleChildProfiles, checkChildHasActivities } from '../services/childProfileService';
import { getAllAccessibleActivities } from '../services/activityService';
import { Activity as FirestoreActivity } from '../types/activity';
import { Child } from '../types/child';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useTheme, useMediaQuery } from '@mui/material';
import { alpha } from '@mui/material/styles';
// Import chart components directly for stable build
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
  LabelList,
  PieChart,
  Pie,
  Cell
} from 'recharts';

type SnackbarState = {
  open: boolean;
  message: string;
  severity: AlertColor;
};

const colors = [
  { name: 'Red', value: '#f44336' },
  { name: 'Pink', value: '#e91e63' },
  { name: 'Purple', value: '#9c27b0' },
  { name: 'Deep Purple', value: '#673ab7' },
  { name: 'Indigo', value: '#3f51b5' },
  { name: 'Blue', value: '#2196f3' },
  { name: 'Light Blue', value: '#03a9f4' },
  { name: 'Cyan', value: '#00bcd4' },
  { name: 'Teal', value: '#009688' },
  { name: 'Green', value: '#4caf50' },
  { name: 'Light Green', value: '#8bc34a' },
  { name: 'Lime', value: '#cddc39' },
  { name: 'Yellow', value: '#ffeb3b' },
  { name: 'Amber', value: '#ffc107' },
  { name: 'Orange', value: '#ff9800' },
  { name: 'Deep Orange', value: '#ff5722' },
  { name: 'Brown', value: '#795548' },
  { name: 'Grey', value: '#9e9e9e' },
  { name: 'Blue Grey', value: '#607d8b' }
];

const initialChildState: Child = {
  name: '',
  age: 0,
  gender: 'other',
  colorCode: '#3f51b5',
  color: '#3f51b5',
  parentId: '',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

// Helper function to calculate duration between two time strings (HH:MM) in hours
const calculateDurationInHours = (startTime: string, endTime: string): number => {
  const [startHour, startMinute] = startTime.split(':').map(Number);
  const [endHour, endMinute] = endTime.split(':').map(Number);

  const startDate = new Date(0, 0, 0, startHour, startMinute);
  const endDate = new Date(0, 0, 0, endHour, endMinute);

  let diff = (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60); // difference in hours
  if (diff < 0) { // Handles overnight activities, though less common for children
    diff += 24;
  }
  return diff;
};

// Helper function to get the start and end of the current week
const getWeekDateRange = (date: Date): { start: Date, end: Date } => {
  const startOfWeek = new Date(date);
  const dayOfWeek = date.getDay(); // Sunday - 0, Monday - 1, ..., Saturday - 6
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek; // Adjust if Sunday is start of week
  startOfWeek.setDate(date.getDate() + diffToMonday);
  startOfWeek.setHours(0, 0, 0, 0);

  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);
  endOfWeek.setHours(23, 59, 59, 999);

  return { start: startOfWeek, end: endOfWeek };
};

// Helper function to check if a recurring activity occurs on a specific date
const doesRecurringActivityOccurOnDate = (
  activity: FirestoreActivity,
  targetDate: Date
): boolean => {
  if (!activity.isRecurring || !activity.recurrence) {
    return false;
  }

  const activityStartDate = new Date(activity.date);
  const recurrence = activity.recurrence;

  // Check if target date is before activity start date
  if (targetDate < activityStartDate) {
    return false;
  }

  // Check if target date is after recurrence end date
  if (recurrence.endDate) {
    const endDate = new Date(recurrence.endDate);
    if (targetDate > endDate) {
      return false;
    }
  }

  // Check based on recurrence pattern
  if (recurrence.pattern === 'daily') {
    // Check if the target date matches the interval (every N days)
    const daysDiff = Math.floor((targetDate.getTime() - activityStartDate.getTime()) / (1000 * 60 * 60 * 24));
    return daysDiff >= 0 && daysDiff % (recurrence.interval || 1) === 0;
  } else if (recurrence.pattern === 'weekly') {
    // Check if the day of week matches
    const dayName = targetDate.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    if (!recurrence.days || !recurrence.days.includes(dayName)) {
      return false;
    }

    // Check if the target date matches the interval (every N weeks)
    const weeksDiff = Math.floor((targetDate.getTime() - activityStartDate.getTime()) / (1000 * 60 * 60 * 24 * 7));
    return weeksDiff >= 0 && weeksDiff % (recurrence.interval || 1) === 0;
  } else if (recurrence.pattern === 'monthly') {
    // Check if the day of month matches
    if (targetDate.getDate() !== activityStartDate.getDate()) {
      return false;
    }

    // Check if the target date matches the interval (every N months)
    const monthsDiff = (targetDate.getFullYear() - activityStartDate.getFullYear()) * 12 +
                      (targetDate.getMonth() - activityStartDate.getMonth());
    return monthsDiff >= 0 && monthsDiff % (recurrence.interval || 1) === 0;
  }

  return false;
};

// Helper function to expand recurring activities within a date range
const expandRecurringActivities = (
  activities: FirestoreActivity[],
  startDate: Date,
  endDate: Date
): FirestoreActivity[] => {
  const expandedActivities: FirestoreActivity[] = [];

  activities.forEach(activity => {
    const activityDate = new Date(activity.date);

    // Add the original activity if it falls within the range
    if (activityDate >= startDate && activityDate <= endDate) {
      expandedActivities.push(activity);
    }

    // If it's a recurring activity, generate instances for the date range
    if (activity.isRecurring && activity.recurrence) {
      const currentDate = new Date(startDate);

      while (currentDate <= endDate) {
        // Skip the original date (already added above if in range)
        if (currentDate.toDateString() !== activityDate.toDateString()) {
          if (doesRecurringActivityOccurOnDate(activity, currentDate)) {
            // Create a virtual instance of this activity for this date
            expandedActivities.push({
              ...activity,
              date: currentDate.toISOString().split('T')[0], // Format as YYYY-MM-DD
              id: `${activity.id}-${currentDate.toISOString().split('T')[0]}` // Unique ID for this instance
            });
          }
        }

        // Move to next day
        currentDate.setDate(currentDate.getDate() + 1);
      }
    }
  });

  return expandedActivities;
};

const Children: React.FC = () => {
  const theme = useTheme();
  const isTablet = useMediaQuery(theme.breakpoints.down('md'));
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isDarkMode = theme.palette.mode === 'dark';
  const navigate = useNavigate();
  const { user, userProfile } = useAuth();
  const { t } = useLanguage();
  
  const [children, setChildren] = useState<Child[]>([]);
  const [activities, setActivities] = useState<FirestoreActivity[]>([]);
  const [loading, setLoading] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [activityCheckDialogOpen, setActivityCheckDialogOpen] = useState(false);
  const [showWeeklyChart, setShowWeeklyChart] = useState(false);

  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [currentChild, setCurrentChild] = useState<Child>({...initialChildState});
  const [deleteId, setDeleteId] = useState('');
  const [interestsInput, setInterestsInput] = useState('');
  
  // Activity check state
  const [childActivities, setChildActivities] = useState<any[]>([]);
  const [activityCount, setActivityCount] = useState(0);
  
  const [snackbar, setSnackbar] = useState<SnackbarState>({
    open: false,
    message: '',
    severity: 'success'
  });
  
  const fetchChildren = async () => {
    if (!user) {
      console.log('fetchChildren: No user available');
      return;
    }
    
    setLoading(true);
    try {
      console.log('Fetching all accessible children for user ID:', user.uid);
      const childProfiles = await getAllAccessibleChildProfiles(user.uid);
      console.log('Service returned', childProfiles.length, 'accessible children profiles');
      setChildren(childProfiles);
      
      // Fetch activities for the user
      console.log('Fetching activities for user ID:', user.uid);
      const userActivities = await getAllAccessibleActivities(user.uid);
      setActivities(userActivities || []);
      console.log('Fetched', userActivities.length, 'activities');

      if (childProfiles.length === 0) {
        console.log('No children found for user', user.uid);
        setSnackbar({
          open: true,
          message: t('children.noChildrenYet'),
          severity: 'info'
        });
      }
    } catch (error) {
      console.error('Error fetching children:', error);
      if (error instanceof Error) {
        console.error('Error details:', {
          message: error.message,
          name: error.name,
          stack: error.stack
        });
      }
      console.log('Current auth state:', { 
        uid: user?.uid,
        isAnonymous: user?.isAnonymous,
        emailVerified: user?.emailVerified
      });
      setSnackbar({
        open: true,
        message: 'Error loading children profiles: ' + (error instanceof Error ? error.message : 'Missing or insufficient permissions'),
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    if (user) {
      console.log('Children component: User detected, fetching all accessible children with user ID:', user.uid);
      fetchChildren();
    } else {
      console.log('Children component: No user detected, skipping fetchChildren');
    }
  }, [user]);

  // Calculate weekly hours for each child
  const childrenWithWeeklyHours = useMemo(() => {
    if (!activities.length) return children.map(child => ({ ...child, weeklyHours: 0, weeklyActivities: [] }));

    const today = new Date();
    const { start: weekStart, end: weekEnd } = getWeekDateRange(today);

    // Expand recurring activities to include all instances for this week
    const expandedActivities = expandRecurringActivities(activities, weekStart, weekEnd);

    return children.map(child => {
      const childActivities = expandedActivities.filter(activity =>
        (activity.childId === child.id) || (activity.children && activity.children.includes(child.id || ''))
      );

      const weeklyActivitiesForChild = childActivities.filter(activity => {
        const activityDate = new Date(activity.date);
        return activityDate >= weekStart && activityDate <= weekEnd;
      });

      const totalHours = weeklyActivitiesForChild.reduce((sum, activity) => {
        return sum + calculateDurationInHours(activity.startTime, activity.endTime);
      }, 0);

      return { ...child, weeklyHours: totalHours, weeklyActivities: weeklyActivitiesForChild };
    });
  }, [children, activities]);

  // Prepare data for the stacked bar chart
  const { processedChartData, uniqueActivityConfigs } = useMemo(() => {
    const allWeeklyActivities: (FirestoreActivity & { duration: number })[] = [];
    childrenWithWeeklyHours.forEach(child => {
      child.weeklyActivities?.forEach(activity => {
        allWeeklyActivities.push({
          ...activity,
          duration: calculateDurationInHours(activity.startTime, activity.endTime)
        });
      });
    });

    const activityConfigs: { title: string; color: string }[] = [];
    const uniqueTitles = new Set<string>();

    allWeeklyActivities.forEach(activity => {
      if (!uniqueTitles.has(activity.title)) {
        uniqueTitles.add(activity.title);
        activityConfigs.push({
          title: activity.title,
          // Prioritize activity.colorCode, then activity.color, then a fallback from the colors array
          color: activity.colorCode || activity.color || colors[activityConfigs.length % colors.length].value
        });
      }
    });
    
    // Sort activityConfigs alphabetically by title for consistent legend and stack order
    activityConfigs.sort((a, b) => a.title.localeCompare(b.title));

    const chartData = childrenWithWeeklyHours.map(child => {
      const childData: { [key: string]: any } = { childName: child.name, totalHours: child.weeklyHours || 0 };
      activityConfigs.forEach(config => {
        childData[config.title] = 0; // Initialize
      });
      child.weeklyActivities?.forEach(activity => {
        const duration = calculateDurationInHours(activity.startTime, activity.endTime);
        if (childData[activity.title] !== undefined) {
          childData[activity.title] += duration;
        } else {
          // This case should ideally not happen if activityConfigs is comprehensive
           childData[activity.title] = duration;
        }
      });
      return childData;
    });

    return { processedChartData: chartData, uniqueActivityConfigs: activityConfigs };
  }, [childrenWithWeeklyHours]);

  // Calculate activity insights for dashboard
  const activityInsights = useMemo(() => {
    if (activities.length === 0 || children.length === 0) {
      return {
        mostCommonActivity: 'No activities yet',
        totalWeeklyHours: 0,
        busiestDay: 'No data',
        mostActiveChild: 'No data'
      };
    }

    const today = new Date();
    const { start: weekStart, end: weekEnd } = getWeekDateRange(today);

    // Expand recurring activities to include all instances for this week
    const expandedActivities = expandRecurringActivities(activities, weekStart, weekEnd);

    // Filter activities for current week (already done by expansion, but double-check)
    const weekActivities = expandedActivities.filter(activity => {
      const activityDate = new Date(activity.date);
      return activityDate >= weekStart && activityDate <= weekEnd;
    });

    // Find most common activity type
    const activityCounts: { [key: string]: number } = {};
    weekActivities.forEach(activity => {
      activityCounts[activity.title] = (activityCounts[activity.title] || 0) + 1;
    });
    const mostCommonActivity = Object.keys(activityCounts).length > 0
      ? Object.keys(activityCounts).reduce((a, b) => activityCounts[a] > activityCounts[b] ? a : b)
      : 'No activities yet';

    // Calculate total weekly hours
    const totalWeeklyHours = weekActivities.reduce((sum, activity) => {
      return sum + calculateDurationInHours(activity.startTime, activity.endTime);
    }, 0);

    // Find busiest day
    const dayOfWeekCounts: { [key: string]: number } = {};
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    weekActivities.forEach(activity => {
      const date = new Date(activity.date);
      const dayName = dayNames[date.getDay()];
      dayOfWeekCounts[dayName] = (dayOfWeekCounts[dayName] || 0) + 1;
    });
    const busiestDay = Object.keys(dayOfWeekCounts).length > 0
      ? Object.keys(dayOfWeekCounts).reduce((a, b) => dayOfWeekCounts[a] > dayOfWeekCounts[b] ? a : b)
      : 'No data';

    // Find most active child
    const childActivityCounts: { [key: string]: number } = {};
    weekActivities.forEach(activity => {
      if (activity.childId) {
        childActivityCounts[activity.childId] = (childActivityCounts[activity.childId] || 0) + 1;
      }
      if (activity.children && activity.children.length > 0) {
        activity.children.forEach(childId => {
          childActivityCounts[childId] = (childActivityCounts[childId] || 0) + 1;
        });
      }
    });

    let mostActiveChildName = 'No data';
    if (Object.keys(childActivityCounts).length > 0) {
      const mostActiveChildId = Object.keys(childActivityCounts).reduce((a, b) =>
        childActivityCounts[a] > childActivityCounts[b] ? a : b
      );
      const mostActiveChild = children.find(child => child.id === mostActiveChildId);
      mostActiveChildName = mostActiveChild ? mostActiveChild.name : 'Unknown';
    }

    return {
      mostCommonActivity,
      totalWeeklyHours,
      busiestDay,
      mostActiveChild: mostActiveChildName
    };
  }, [children, activities]);

  // Calculate activity streaks (consecutive weeks with activities)
  const activityStreaks = useMemo(() => {
    if (activities.length === 0 || children.length === 0) {
      return [];
    }

    return children.map(child => {
      const childActivities = activities.filter(activity =>
        (activity.childId === child.id) || (activity.children && activity.children.includes(child.id || ''))
      );

      if (childActivities.length === 0) {
        return { child, streak: 0, lastActivityDate: null };
      }

      // Calculate consecutive weeks with activities
      const today = new Date();
      let currentWeekStart = new Date(today);
      currentWeekStart.setDate(today.getDate() - today.getDay()); // Start of week (Sunday)
      currentWeekStart.setHours(0, 0, 0, 0);

      let streak = 0;
      let checkingWeek = currentWeekStart;

      // Check each week going backwards
      for (let weekOffset = 0; weekOffset < 52; weekOffset++) {
        const weekStart = new Date(checkingWeek);
        weekStart.setDate(checkingWeek.getDate() - (weekOffset * 7));
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        weekEnd.setHours(23, 59, 59, 999);

        // Expand recurring activities for this week
        const weekExpandedActivities = expandRecurringActivities(childActivities, weekStart, weekEnd);

        const hasActivityThisWeek = weekExpandedActivities.some(activity => {
          const activityDate = new Date(activity.date);
          return activityDate >= weekStart && activityDate <= weekEnd;
        });

        if (hasActivityThisWeek) {
          streak++;
        } else {
          // Streak broken, stop counting
          break;
        }
      }

      // Find last activity date (considering recurring activities in current week)
      const currentWeekEnd = new Date(currentWeekStart);
      currentWeekEnd.setDate(currentWeekStart.getDate() + 6);
      currentWeekEnd.setHours(23, 59, 59, 999);

      const currentWeekExpanded = expandRecurringActivities(childActivities, currentWeekStart, currentWeekEnd);
      const sortedCurrentWeek = currentWeekExpanded.sort((a, b) =>
        new Date(b.date).getTime() - new Date(a.date).getTime()
      );

      return {
        child,
        streak,
        lastActivityDate: sortedCurrentWeek[0]?.date || childActivities.sort((a, b) =>
          new Date(b.date).getTime() - new Date(a.date).getTime()
        )[0]?.date || null
      };
    });
  }, [children, activities]);

  // Custom Tooltip for the stacked bar chart
  const StackedBarTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const childData = payload[0].payload; // Full data object for the child (X-axis label)
      const totalHours = childData.totalHours;

      return (
        <Paper sx={{ 
          p: 1.5, 
          background: isDarkMode ? alpha(theme.palette.grey[800], 0.95) : alpha(theme.palette.common.white, 0.95),
          backdropFilter: 'blur(8px)',
          borderRadius: '12px',
          boxShadow: theme.shadows[6],
          border: `1px solid ${isDarkMode ? theme.palette.grey[700] : theme.palette.grey[300]}`,
          minWidth: '220px',
          maxWidth: '300px',
        }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 'bold', color: isDarkMode ? '#FFFFFF' : '#212121', mb: 1, borderBottom: `1px solid ${isDarkMode ? theme.palette.grey[700] : theme.palette.grey[300]}`, pb: 0.5 }}>
            {`${label}: ${totalHours.toFixed(1)}h total`}
          </Typography>
          <Box sx={{ maxHeight: '150px', overflowY: 'auto' }}>
            {payload.slice().reverse().map((entry: any, index: number) => ( // Reverse to show top of stack first
              entry.value > 0 && ( // Only show activities with hours
                <Box key={`item-${index}`} sx={{ display: 'flex', alignItems: 'center', mb: 0.5 }}>
                  <Box sx={{ width: 12, height: 12, borderRadius: '3px', backgroundColor: entry.color || entry.fill, mr: 1, flexShrink: 0 }} />
                  <Typography variant="body2" sx={{ color: isDarkMode ? '#E0E0E0' : '#333333', flexGrow: 1, fontSize: '0.8rem' }}>
                    {entry.name}:
                  </Typography>
                  <Typography variant="body2" sx={{ color: isDarkMode ? '#E0E0E0' : '#333333', fontWeight: 'medium', fontSize: '0.8rem' }}>
                    {entry.value.toFixed(1)}h
                  </Typography>
                </Box>
              )
            ))}
          </Box>
        </Paper>
      );
    }
    return null;
  };
  
  // Main Bar Chart Component for Weekly Hours per Child - Simplified with Activity Distribution
  const ChildrenWeeklyHoursBarChart: React.FC<{ data: any[], activityConfigs: { title: string, color: string }[] }> = ({ data, activityConfigs }) => {
    if (!data || data.length === 0 || data.every(d => d.totalHours === 0)) {
      return (
        <Box sx={{ textAlign: 'center', py: 3 }}>
          <Typography variant="body1" sx={{ color: isDarkMode ? '#9CA3AF' : '#666666' }}>
            {t('children.noScheduledHours')}
          </Typography>
        </Box>
      );
    }

    // Calculate activity type distribution for pie chart
    const activityDistribution = activityConfigs.map(config => {
      let totalHours = 0;
      data.forEach(child => {
        totalHours += child[config.title] || 0;
      });
      return {
        name: config.title,
        value: parseFloat(totalHours.toFixed(1)),
        color: config.color
      };
    }).filter(item => item.value > 0);

    // Get max hours for progress bar scaling
    const maxHours = Math.max(...data.map(d => d.totalHours || 0), 1);

    return (
      <Box>
        {/* Child Hours Progress Bars */}
        <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600, color: isDarkMode ? '#E0E0E0' : '#333333' }}>
          Hours per Child
        </Typography>
        <Grid container spacing={2} sx={{ mb: 4 }}>
          {childrenWithWeeklyHours.map((child) => (
            <Grid item xs={12} key={child.id}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Avatar sx={{ bgcolor: child.colorCode || '#06B6D4', width: 32, height: 32, fontSize: '0.9rem' }}>
                  {child.name.charAt(0)}
                </Avatar>
                <Box sx={{ flexGrow: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="body2" sx={{ fontWeight: 500, color: isDarkMode ? '#E0E0E0' : '#333333' }}>
                      {child.name}
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: child.colorCode || '#06B6D4' }}>
                      {(child.weeklyHours || 0).toFixed(1)}h
                    </Typography>
                  </Box>
                  <Box sx={{ width: '100%', bgcolor: isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)', borderRadius: 2, height: 12 }}>
                    <Box
                      sx={{
                        width: `${((child.weeklyHours || 0) / maxHours) * 100}%`,
                        bgcolor: child.colorCode || '#06B6D4',
                        height: '100%',
                        borderRadius: 2,
                        transition: 'width 0.5s ease-in-out'
                      }}
                    />
                  </Box>
                </Box>
              </Box>
            </Grid>
          ))}
        </Grid>

        {/* Activity Type Distribution */}
        {activityDistribution.length > 0 && (
          <>
            <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600, color: isDarkMode ? '#E0E0E0' : '#333333' }}>
              Activity Type Distribution
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={activityDistribution}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      dataKey="value"
                      label={({ name, value }) => `${value}h`}
                      labelLine={false}
                    >
                      {activityDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      formatter={(value: number, name: string) => [`${value}h`, name]}
                      contentStyle={{
                        backgroundColor: isDarkMode ? '#1f2937' : '#ffffff',
                        border: `1px solid ${isDarkMode ? '#374151' : '#e5e7eb'}`,
                        borderRadius: '8px'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </Grid>
              <Grid item xs={12} md={6}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, justifyContent: 'center', height: '100%' }}>
                  {activityDistribution.map((item) => (
                    <Box key={item.name} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ width: 16, height: 16, borderRadius: '4px', bgcolor: item.color, flexShrink: 0 }} />
                      <Typography variant="body2" sx={{ color: isDarkMode ? '#B0B0B0' : '#666666', flex: 1 }}>
                        {item.name}
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: isDarkMode ? '#E0E0E0' : '#333333' }}>
                        {item.value}h
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </Grid>
            </Grid>
          </>
        )}
      </Box>
    );
  };

  const handleAddDialogOpen = () => {
    // Check if user has reached the child limit for free accounts
    // Only count children owned by the current user (not shared children)
    const ownedChildren = children.filter(child => child.parentId === user?.uid);
    if (!userProfile?.isPremium && ownedChildren.length >= 2) {
      setSnackbar({
        open: true,
        message: 'Free accounts are limited to 2 children. Upgrade to Premium for unlimited children and co-parent features.',
        severity: 'warning'
      });
      return;
    }
    
    setCurrentChild({...initialChildState});
    setInterestsInput('');
    setAddDialogOpen(true);
  };

  const handleEditDialogOpen = (child: Child) => {
    setCurrentChild({...child});
    setInterestsInput(child.interests?.join(', ') || '');
    setEditDialogOpen(true);
  };

  const handleDialogClose = () => {
    setAddDialogOpen(false);
    setEditDialogOpen(false);
    setCurrentChild({...initialChildState});
    setInterestsInput('');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (name === 'interests') {
      setInterestsInput(value);
    } else {
      setCurrentChild(prev => ({
        ...prev,
        [name]: name === 'age' ? Number(value) || 0 : value
      }));
    }
  };

  const handleSelectChange = (e: any) => {
    const { name, value } = e.target;
    setCurrentChild(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAddChild = async () => {
    if (!user) {
      setSnackbar({
        open: true,
        message: 'Please log in to add a child profile',
        severity: 'error'
      });
      return;
    }
    
    try {
      setLoading(true);
      const interests = interestsInput
        .split(',')
        .map(item => item.trim())
        .filter(item => item !== '');
      
      const childData: Omit<Child, 'id'> = {
        name: currentChild.name,
        age: currentChild.age || 0,
        gender: currentChild.gender || 'other',
        school: currentChild.school || '',
        grade: currentChild.grade || '',
        interests: interests.length > 0 ? interests : [],
        notes: currentChild.notes || '',
        colorCode: currentChild.colorCode || '#3f51b5',
        color: currentChild.colorCode || '#3f51b5',
        parentId: user.uid,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      const newChild = await addChild(childData, user.uid);
      setChildren(prev => [...prev, newChild]);
      handleDialogClose();
      setSnackbar({
        open: true,
        message: t('children.childAdded'),
        severity: 'success'
      });
    } catch (error) {
      console.error('Error adding child:', error);
      if (error instanceof Error) {
        console.error('Error details:', {
          message: error.message,
          name: error.name,
          stack: error.stack
        });
      }
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const isPermissionError = errorMessage.includes('permission') || 
                                errorMessage.includes('unauthorized') || 
                                errorMessage.includes('permission_denied');
      setSnackbar({
        open: true,
        message: 'Failed to create child profile: ' + (isPermissionError 
          ? 'Missing or insufficient permissions. Please check you are properly logged in.' 
          : errorMessage),
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateChild = async () => {
    if (!user || !currentChild.id) return;
    
    try {
      const interestsArray = interestsInput
        .split(',')
        .map(item => item.trim())
        .filter(item => item !== '');

      // Construct updateData with only the editable fields
      // from currentChild (which holds the form state)
      const updateData: Partial<Child> = {
        name: currentChild.name,
        age: currentChild.age, // Ensure age is a number if type expects it
        gender: currentChild.gender,
        school: currentChild.school,
        grade: currentChild.grade,
        interests: interestsArray.length > 0 ? interestsArray : [], // Firestore expects an array, even if empty for interests
        notes: currentChild.notes,
        colorCode: currentChild.colorCode,
        // `updatedAt` will be set by the service function `updateChildProfile`
      };
      
      // Remove undefined fields to avoid issues with Firestore
      Object.keys(updateData).forEach(key => 
        updateData[key as keyof Partial<Child>] === undefined && delete updateData[key as keyof Partial<Child>]
      );

      await updateChild(currentChild.id, updateData);
      fetchChildren(); 
      handleDialogClose();
      setSnackbar({
        open: true,
        message: t('children.childUpdated'),
        severity: 'success'
      });
    } catch (error) {
      console.error('Error updating child:', error);
      setSnackbar({
        open: true,
        message: t('children.errorUpdating'),
        severity: 'error'
      });
    }
  };

  const openDeleteDialog = async (id: string) => {
    try {
      setLoading(true);
      setDeleteId(id);
      
      // Check if child has activities
      const activityCheck = await checkChildHasActivities(id);
      
      if (activityCheck.hasActivities) {
        // Child has activities, show warning dialog
        setChildActivities(activityCheck.activities);
        setActivityCount(activityCheck.activityCount);
        setActivityCheckDialogOpen(true);
      } else {
        // No activities, proceed with normal delete dialog
        setDeleteDialogOpen(true);
      }
    } catch (error) {
      console.error('Error checking child activities:', error);
      setSnackbar({
        open: true,
        message: 'Error checking child activities. Please try again.',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleProceedWithDeletion = () => {
    setActivityCheckDialogOpen(false);
    setDeleteDialogOpen(true);
  };

  const handleCancelDeletion = () => {
    setActivityCheckDialogOpen(false);
    setDeleteId('');
    setChildActivities([]);
    setActivityCount(0);
  };

  const handleDeleteChild = async () => {
    if (!deleteId || !user) return;
    
    try {
      await deleteChild(deleteId, user.uid);
      setChildren(prev => prev.filter(child => child.id !== deleteId));
      setDeleteDialogOpen(false);
      setDeleteId('');
      setSnackbar({
        open: true,
        message: t('children.childDeleted'),
        severity: 'success'
      });
    } catch (error) {
      console.error('[DELETE UI] Error deleting child:', error);
      if (error instanceof Error) {
        console.error('[DELETE UI] Error details:', {
          message: error.message,
          name: error.name,
          stack: error.stack
        });
      }
      setSnackbar({
        open: true,
        message: error instanceof Error ? error.message : 'Failed to delete child profile',
        severity: 'error'
      });
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar(prev => ({
      ...prev,
      open: false
    }));
  };

  if (loading && children.length === 0) { // Show loading only if initially loading and no children yet
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  const emptyStateContent = (
    <Box sx={{ textAlign: 'center', py: 4 }}>
      <Typography variant="body1" color="text.secondary">
        {'No children profiles added yet'}
      </Typography>
      <Typography variant="body2" color="text.secondary">
        {t('children.addFirstChild')}
      </Typography>
      <Button
        variant="contained"
        color="primary"
        startIcon={<AddIcon />}
        onClick={handleAddDialogOpen}
        sx={{ mt: 2 }}
      >
        {t('children.addFirstChild')}
      </Button>
    </Box>
  );

  const childrenListContent = (
    <>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1">
          Children
        </Typography>
        <Button
          variant="contained"
          color="primary"
          startIcon={<AddIcon />}
          onClick={handleAddDialogOpen}
        >
          Add Child
        </Button>
      </Box>

      <Grid container spacing={3}>
        {childrenWithWeeklyHours.map((child) => (
          <Grid item xs={12} sm={6} md={4} key={child.id}>
            <Card 
              sx={{ 
                position: 'relative',
                borderRadius: '16px',
                background: isDarkMode 
                  ? 'linear-gradient(to bottom, #121212, #121212)'
                  : 'linear-gradient(to bottom, #ffffff, #f8f9fa)',
                boxShadow: isDarkMode
                  ? `0 8px 20px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(255, 255, 255, 0.05), 0 0 0 3px ${alpha(child.colorCode || '#06B6D4', 0.25)}`
                  : `0 8px 20px rgba(0, 0, 0, 0.05), 0 0 0 1px rgba(0, 0, 0, 0.05), 0 0 0 3px ${alpha(child.colorCode || '#06B6D4', 0.15)}`,
                backdropFilter: 'blur(10px)',
                height: '100%',
                transition: 'all 0.3s ease',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: isDarkMode
                    ? `0 12px 28px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.07), 0 0 0 4px ${alpha(child.colorCode || '#06B6D4', 0.3)}`
                    : `0 12px 28px rgba(0, 0, 0, 0.1), 0 0 0 1px rgba(0, 0, 0, 0.07), 0 0 0 4px ${alpha(child.colorCode || '#06B6D4', 0.2)}`,
                }
              }}
            >
              <CardContent sx={{ p: 2, display: 'flex', flexDirection: 'column', height: '100%' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                  <Avatar 
                    sx={{ 
                      bgcolor: child.colorCode || '#06B6D4', 
                      width: isMobile ? 42 : 48, 
                      height: isMobile ? 42 : 48,
                      fontSize: isMobile ? '1.1rem' : '1.3rem',
                      mr: 1.5,
                      color: theme.palette.getContrastText(child.colorCode || '#06B6D4')
                    }}
                  >
                    {child.name.charAt(0).toUpperCase()}
                  </Avatar>
                  <Box sx={{ flexGrow: 1 }}>
                    <Typography 
                      variant="h6"
                      sx={{ 
                        fontWeight: 600,
                        color: isDarkMode ? '#FFFFFF' : '#212121',
                        fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        maxWidth: 'calc(100% - 40px)' // Adjust based on iconbutton size
                      }}
                    >
                      {child.name}
                    </Typography>
                    <Typography variant="body2" sx={{ color: isDarkMode ? '#9CA3AF' : '#666666', fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif' }}>
                      {child.gender && child.age ? `${child.gender.charAt(0).toUpperCase() + child.gender.slice(1)}, ${child.age} years` : ''}
                    </Typography>
                  </Box>
                  <Box>
                    <Tooltip title="Edit Child">
                      <IconButton onClick={() => handleEditDialogOpen(child as Child)} size="small">
                        <EditIcon fontSize="small" sx={{ color: isDarkMode ? theme.palette.info.light : theme.palette.info.main }}/>
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete Child">
                      <IconButton onClick={() => openDeleteDialog(child.id || '')} size="small">
                        <DeleteIcon fontSize="small" sx={{ color: isDarkMode ? theme.palette.error.light : theme.palette.error.main }}/>
                      </IconButton>
                    </Tooltip>
                  </Box>
                </Box>
                
                <Divider sx={{ my: 1, borderColor: isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)' }} />

                {(child.interests && child.interests.length > 0) || child.school || child.grade ? (
                  <Box sx={{ mt: 'auto', pt: 1.5 }}>
                    {child.school && (
                      <Typography 
                        variant="body2" 
                        sx={{ 
                          mb: 1,
                          color: isDarkMode ? '#EAEAEA' : '#333333',
                          fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                        }}
                      >
                        <strong>School:</strong> {child.school}
                      </Typography>
                    )}
                    {child.grade && (
                      <Typography 
                        variant="body2" 
                        sx={{ 
                          mb: 1,
                          color: isDarkMode ? '#EAEAEA' : '#333333',
                          fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                        }}
                      >
                        <strong>Grade:</strong> {child.grade}
                      </Typography>
                    )}
                    {child.interests && child.interests.length > 0 && (
                      <Box>
                        <Typography 
                          variant="body2" 
                          sx={{ 
                            mb: 1, 
                            fontWeight: 600,
                            color: isDarkMode ? '#EAEAEA' : '#333333',
                            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                          }}
                        >
                          Interests:
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                          {child.interests.map((interest, index) => (
                            <Chip 
                              key={index} 
                              label={interest} 
                              size="small" 
                              sx={{ 
                                bgcolor: isDarkMode
                                  ? alpha(child.colorCode || '#06B6D4', 0.2)
                                  : alpha(child.colorCode || '#06B6D4', 0.1),
                                border: `1px solid ${isDarkMode
                                  ? alpha(child.colorCode || '#06B6D4', 0.5)
                                  : alpha(child.colorCode || '#06B6D4', 0.3)}`,
                                color: isDarkMode ? '#FFFFFF' : '#333333',
                                fontSize: { xs: '0.75rem', sm: '0.85rem' },
                                fontWeight: 500,
                                borderRadius: '8px',
                                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                              }}
                            />
                          ))}
                        </Box>
                      </Box>
                    )}
                    {child.notes && (
                      <Box sx={{ mt: 2 }}>
                        <Typography 
                          variant="body2" 
                          sx={{ 
                            mb: 0.5, 
                            fontWeight: 600,
                            color: isDarkMode ? '#EAEAEA' : '#333333',
                            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                          }}
                        >
                          Notes:
                        </Typography>
                        <Typography 
                          variant="body2" 
                          sx={{ 
                            color: isDarkMode ? '#9CA3AF' : '#666666',
                            fontStyle: 'italic',
                            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                          }}
                        >
                          {child.notes}
                        </Typography>
                      </Box>
                    )}
                  </Box>
                ) : null}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
      {/* Co-Parent Management Link - this can stay or be moved based on final design */}
      {userProfile?.isPremium && (
        <Box sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
          <Paper sx={{ p: 3, textAlign: 'center', maxWidth: 600 }}>
            <Typography variant="h6" gutterBottom>
              Co-Parent Management
            </Typography>
            <Typography variant="body2" paragraph>
              Manage co-parent relationships and invitations from the dedicated Co-Parent Management page.
            </Typography>
            <Button 
              variant="contained" 
              color="primary"
              component={RouterLink}
              to="/co-parent-management"
            >
              Go to Co-Parent Management
            </Button>
          </Paper>
        </Box>
      )}
    </>
  );

  return (
    <Box sx={{ 
      p: isMobile ? 1 : 2, 
      backgroundColor: isDarkMode ? '#121212' : '#f5f5f5', 
      minHeight: '100vh',
      color: isDarkMode ? '#EAEAEA' : '#333333' 
    }}>
      <Paper sx={{ 
        p: isMobile ? 1.5 : 2.5, 
        mb: 2, 
        backgroundColor: isDarkMode ? '#121212' : '#ffffff',
        borderRadius: '14px',
        boxShadow: isDarkMode 
          ? '0 4px 20px rgba(0, 0, 0, 0.25)'
          : '0 4px 20px rgba(0, 0, 0, 0.05)'
      }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography 
            variant={isMobile ? "h5" : "h4"} 
            sx={{ 
              color: isDarkMode ? '#FFFFFF' : '#333333',
              fontWeight: 600,
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            }}
          >
            {t('nav.children')}
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleAddDialogOpen}
            sx={{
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
            {t('children.addChild')}
          </Button>
        </Box>
      </Paper>

      {/* Premium Upgrade Banner for Child Limit */}
      {!userProfile?.isPremium && children.filter(child => child.parentId === user?.uid).length >= 2 && (
        <Paper sx={{
          p: 3,
          mb: 3,
          borderRadius: '16px',
          background: 'linear-gradient(45deg, #f8f0ff 30%, #f0f8ff 90%)',
          border: '1px solid #e0e0ff',
          boxShadow: isDarkMode
            ? '0 4px 20px rgba(0, 0, 0, 0.25)'
            : '0 4px 20px rgba(0, 0, 0, 0.05)'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <StarIcon sx={{ color: '#06B6D4', fontSize: '2rem' }} />
            <Box sx={{ flexGrow: 1 }}>
              <Typography 
                variant="h6" 
                sx={{ 
                  fontWeight: 600,
                  color: isDarkMode ? '#FFFFFF' : '#333333',
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                  mb: 1
                }}
              >
                You've reached the free account limit (2 children)
              </Typography>
              <Typography 
                variant="body2" 
                sx={{ 
                  color: isDarkMode ? '#9CA3AF' : '#666666',
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                  mb: 2
                }}
              >
                Upgrade to Premium for unlimited children and co-parent coordination features.
              </Typography>
              <Button
                variant="contained"
                startIcon={<StarIcon />}
                onClick={() => navigate('/premium-upgrade')}
                sx={{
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
                Upgrade to Premium - $4.99
              </Button>
            </Box>
          </Box>
        </Paper>
      )}

      {loading ? (
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          height: '50vh' 
        }}>
          <CircularProgress sx={{ color: '#06B6D4' }} />
        </Box>
      ) : children.length === 0 ? (
        <Paper sx={{ 
          p: 3, 
          textAlign: 'center',
          backgroundColor: isDarkMode ? '#121212' : '#ffffff',
          borderRadius: '14px',
          boxShadow: isDarkMode 
            ? '0 4px 20px rgba(0, 0, 0, 0.25)'
            : '0 4px 20px rgba(0, 0, 0, 0.05)'
        }}>
          <Typography 
            variant="body1" 
            color={isDarkMode ? "#9CA3AF" : "#666666"} 
            sx={{ 
              fontSize: { xs: '1rem', sm: '1.1rem' },
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            }}
          >
            {t('children.addFirstChild')}
          </Typography>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {childrenWithWeeklyHours.map((child) => (
            <Grid item xs={12} sm={6} md={4} key={child.id}>
              <Card
                sx={{
                  position: 'relative',
                  borderRadius: '16px',
                  background: isDarkMode 
                    ? 'linear-gradient(to bottom, #121212, #121212)'
                    : 'linear-gradient(to bottom, #ffffff, #f8f9fa)',
                  boxShadow: isDarkMode
                    ? `0 8px 20px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(255, 255, 255, 0.05), 0 0 0 3px ${alpha(child.colorCode || '#06B6D4', 0.25)}`
                    : `0 8px 20px rgba(0, 0, 0, 0.05), 0 0 0 1px rgba(0, 0, 0, 0.05), 0 0 0 3px ${alpha(child.colorCode || '#06B6D4', 0.15)}`,
                  backdropFilter: 'blur(10px)',
                  height: '100%',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: isDarkMode
                      ? `0 12px 28px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.07), 0 0 0 4px ${alpha(child.colorCode || '#06B6D4', 0.3)}`
                      : `0 12px 28px rgba(0, 0, 0, 0.1), 0 0 0 1px rgba(0, 0, 0, 0.07), 0 0 0 4px ${alpha(child.colorCode || '#06B6D4', 0.2)}`,
                  }
                }}
              >
                <CardContent sx={{ p: 2, display: 'flex', flexDirection: 'column', height: '100%' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                    <Avatar 
                      sx={{ 
                        bgcolor: child.colorCode || '#06B6D4', 
                        width: isMobile ? 42 : 48, 
                        height: isMobile ? 42 : 48,
                        fontSize: isMobile ? '1.1rem' : '1.3rem',
                        mr: 1.5,
                        color: theme.palette.getContrastText(child.colorCode || '#06B6D4')
                      }}
                    >
                      {child.name.charAt(0).toUpperCase()}
                    </Avatar>
                    <Box sx={{ flexGrow: 1 }}>
                      <Typography 
                        variant="h6"
                        sx={{ 
                          fontWeight: 600,
                          color: isDarkMode ? '#FFFFFF' : '#212121',
                          fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          maxWidth: 'calc(100% - 40px)' // Adjust based on iconbutton size
                        }}
                      >
                        {child.name}
                      </Typography>
                      <Typography variant="body2" sx={{ color: isDarkMode ? '#9CA3AF' : '#666666', fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif' }}>
                        {child.gender && child.age ? `${child.gender.charAt(0).toUpperCase() + child.gender.slice(1)}, ${child.age} years` : ''}
                      </Typography>
                    </Box>
                    <Box>
                      <Tooltip title="Edit Child">
                        <IconButton onClick={() => handleEditDialogOpen(child as Child)} size="small">
                          <EditIcon fontSize="small" sx={{ color: isDarkMode ? theme.palette.info.light : theme.palette.info.main }}/>
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete Child">
                        <IconButton onClick={() => openDeleteDialog(child.id || '')} size="small">
                          <DeleteIcon fontSize="small" sx={{ color: isDarkMode ? theme.palette.error.light : theme.palette.error.main }}/>
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </Box>
                  
                  <Divider sx={{ my: 1, borderColor: isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)' }} />

                  {(child.interests && child.interests.length > 0) || child.school || child.grade ? (
                    <Box sx={{ mt: 'auto', pt: 1.5 }}>
                      {child.school && (
                        <Typography 
                          variant="body2" 
                          sx={{ 
                            mb: 1,
                            color: isDarkMode ? '#EAEAEA' : '#333333',
                            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                          }}
                        >
                          <strong>School:</strong> {child.school}
                        </Typography>
                      )}
                      {child.grade && (
                        <Typography 
                          variant="body2" 
                          sx={{ 
                            mb: 1,
                            color: isDarkMode ? '#EAEAEA' : '#333333',
                            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                          }}
                        >
                          <strong>Grade:</strong> {child.grade}
                        </Typography>
                      )}
                      {child.interests && child.interests.length > 0 && (
                        <Box>
                          <Typography 
                            variant="body2" 
                            sx={{ 
                              mb: 1, 
                              fontWeight: 600,
                              color: isDarkMode ? '#EAEAEA' : '#333333',
                              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                            }}
                          >
                            Interests:
                          </Typography>
                          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                            {child.interests.map((interest, index) => (
                              <Chip 
                                key={index} 
                                label={interest} 
                                size="small" 
                                sx={{ 
                                  bgcolor: isDarkMode
                                    ? alpha(child.colorCode || '#06B6D4', 0.2)
                                    : alpha(child.colorCode || '#06B6D4', 0.1),
                                  border: `1px solid ${isDarkMode
                                    ? alpha(child.colorCode || '#06B6D4', 0.5)
                                    : alpha(child.colorCode || '#06B6D4', 0.3)}`,
                                  color: isDarkMode ? '#FFFFFF' : '#333333',
                                  fontSize: { xs: '0.75rem', sm: '0.85rem' },
                                  fontWeight: 500,
                                  borderRadius: '8px',
                                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                                }}
                              />
                            ))}
                          </Box>
                        </Box>
                      )}
                      {child.notes && (
                        <Box sx={{ mt: 2 }}>
                          <Typography 
                            variant="body2" 
                            sx={{ 
                              mb: 0.5, 
                              fontWeight: 600,
                              color: isDarkMode ? '#EAEAEA' : '#333333',
                              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                            }}
                          >
                            Notes:
                          </Typography>
                          <Typography 
                            variant="body2" 
                            sx={{ 
                              color: isDarkMode ? '#9CA3AF' : '#666666',
                              fontStyle: 'italic',
                              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                            }}
                          >
                            {child.notes}
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  ) : null}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Activity Insights Dashboard */}
      {children.length > 0 && activities.length > 0 && (
        <Paper sx={{
          p: isMobile ? 2 : 3,
          mt: 3,
          borderRadius: '20px',
          background: isDarkMode
            ? 'linear-gradient(145deg, rgba(18, 18, 18, 0.85) 0%, rgba(30, 30, 30, 0.9) 100%)'
            : 'linear-gradient(145deg, rgba(255, 255, 255, 0.8) 0%, rgba(245, 245, 245, 0.85) 100%)',
          backdropFilter: 'blur(12px)',
          border: `1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
          boxShadow: isDarkMode
            ? '0 8px 32px rgba(0, 0, 0, 0.3)'
            : '0 8px 32px rgba(0, 0, 0, 0.1)',
        }}>
          <Typography
            variant="h5"
            sx={{
              mb: 3,
              textAlign: 'center',
              fontWeight: 700,
              color: isDarkMode ? '#FFFFFF' : '#1A202C',
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
              letterSpacing: '0.5px'
            }}
          >
            📊 Activity Insights (This Week)
          </Typography>
          <Grid container spacing={isMobile ? 2 : 3}>
            <Grid item xs={12} sm={6} md={3}>
              <Paper sx={{
                p: 2,
                textAlign: 'center',
                background: isDarkMode ? alpha('#3B82F6', 0.15) : alpha('#3B82F6', 0.08),
                border: `2px solid ${isDarkMode ? alpha('#3B82F6', 0.3) : alpha('#3B82F6', 0.2)}`,
                borderRadius: '16px'
              }}>
                <Typography variant="h3" sx={{ color: '#3B82F6', fontWeight: 'bold', mb: 1 }}>
                  🏆
                </Typography>
                <Typography variant="h6" sx={{ color: isDarkMode ? '#E0E0E0' : '#333333', fontWeight: 600, fontSize: isMobile ? '0.95rem' : '1.1rem' }}>
                  Most Common
                </Typography>
                <Typography variant="body1" sx={{ color: isDarkMode ? '#B0B0B0' : '#666666', mt: 1, fontWeight: 500 }}>
                  {activityInsights.mostCommonActivity}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper sx={{
                p: 2,
                textAlign: 'center',
                background: isDarkMode ? alpha('#10B981', 0.15) : alpha('#10B981', 0.08),
                border: `2px solid ${isDarkMode ? alpha('#10B981', 0.3) : alpha('#10B981', 0.2)}`,
                borderRadius: '16px'
              }}>
                <Typography variant="h3" sx={{ color: '#10B981', fontWeight: 'bold', mb: 1 }}>
                  ⏱️
                </Typography>
                <Typography variant="h6" sx={{ color: isDarkMode ? '#E0E0E0' : '#333333', fontWeight: 600, fontSize: isMobile ? '0.95rem' : '1.1rem' }}>
                  Total Hours
                </Typography>
                <Typography variant="body1" sx={{ color: isDarkMode ? '#B0B0B0' : '#666666', mt: 1, fontWeight: 500 }}>
                  {activityInsights.totalWeeklyHours.toFixed(1)}h
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper sx={{
                p: 2,
                textAlign: 'center',
                background: isDarkMode ? alpha('#F59E0B', 0.15) : alpha('#F59E0B', 0.08),
                border: `2px solid ${isDarkMode ? alpha('#F59E0B', 0.3) : alpha('#F59E0B', 0.2)}`,
                borderRadius: '16px'
              }}>
                <Typography variant="h3" sx={{ color: '#F59E0B', fontWeight: 'bold', mb: 1 }}>
                  📅
                </Typography>
                <Typography variant="h6" sx={{ color: isDarkMode ? '#E0E0E0' : '#333333', fontWeight: 600, fontSize: isMobile ? '0.95rem' : '1.1rem' }}>
                  Busiest Day
                </Typography>
                <Typography variant="body1" sx={{ color: isDarkMode ? '#B0B0B0' : '#666666', mt: 1, fontWeight: 500 }}>
                  {activityInsights.busiestDay}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper sx={{
                p: 2,
                textAlign: 'center',
                background: isDarkMode ? alpha('#8B5CF6', 0.15) : alpha('#8B5CF6', 0.08),
                border: `2px solid ${isDarkMode ? alpha('#8B5CF6', 0.3) : alpha('#8B5CF6', 0.2)}`,
                borderRadius: '16px'
              }}>
                <Typography variant="h3" sx={{ color: '#8B5CF6', fontWeight: 'bold', mb: 1 }}>
                  ⭐
                </Typography>
                <Typography variant="h6" sx={{ color: isDarkMode ? '#E0E0E0' : '#333333', fontWeight: 600, fontSize: isMobile ? '0.95rem' : '1.1rem' }}>
                  Most Active
                </Typography>
                <Typography variant="body1" sx={{ color: isDarkMode ? '#B0B0B0' : '#666666', mt: 1, fontWeight: 500 }}>
                  {activityInsights.mostActiveChild}
                </Typography>
              </Paper>
            </Grid>
          </Grid>
        </Paper>
      )}

      {/* Activity Streak Tracker */}
      {children.length > 0 && activityStreaks.length > 0 && (
        <Paper sx={{
          p: isMobile ? 2 : 3,
          mt: 3,
          borderRadius: '20px',
          background: isDarkMode
            ? 'linear-gradient(145deg, rgba(18, 18, 18, 0.85) 0%, rgba(30, 30, 30, 0.9) 100%)'
            : 'linear-gradient(145deg, rgba(255, 255, 255, 0.8) 0%, rgba(245, 245, 245, 0.85) 100%)',
          backdropFilter: 'blur(12px)',
          border: `1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
          boxShadow: isDarkMode
            ? '0 8px 32px rgba(0, 0, 0, 0.3)'
            : '0 8px 32px rgba(0, 0, 0, 0.1)',
        }}>
          <Typography
            variant="h5"
            sx={{
              mb: 3,
              textAlign: 'center',
              fontWeight: 700,
              color: isDarkMode ? '#FFFFFF' : '#1A202C',
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
              letterSpacing: '0.5px'
            }}
          >
            🔥 Activity Streaks
          </Typography>
          <Grid container spacing={isMobile ? 2 : 3}>
            {activityStreaks.map((streakData) => (
              <Grid item xs={12} sm={6} md={4} key={streakData.child.id}>
                <Paper sx={{
                  p: 2,
                  background: isDarkMode ? alpha(streakData.child.colorCode || '#06B6D4', 0.15) : alpha(streakData.child.colorCode || '#06B6D4', 0.08),
                  border: `2px solid ${isDarkMode ? alpha(streakData.child.colorCode || '#06B6D4', 0.3) : alpha(streakData.child.colorCode || '#06B6D4', 0.2)}`,
                  borderRadius: '16px',
                  textAlign: 'center'
                }}>
                  <Avatar
                    sx={{
                      bgcolor: streakData.child.colorCode || '#06B6D4',
                      width: isMobile ? 48 : 56,
                      height: isMobile ? 48 : 56,
                      fontSize: isMobile ? '1.3rem' : '1.5rem',
                      mx: 'auto',
                      mb: 2,
                      color: theme.palette.getContrastText(streakData.child.colorCode || '#06B6D4')
                    }}
                  >
                    {streakData.child.name.charAt(0).toUpperCase()}
                  </Avatar>
                  <Typography variant="h6" sx={{ color: isDarkMode ? '#FFFFFF' : '#333333', fontWeight: 600, mb: 1 }}>
                    {streakData.child.name}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, mb: 1 }}>
                    <Typography variant="h3" sx={{ color: streakData.child.colorCode || '#06B6D4', fontWeight: 'bold' }}>
                      {streakData.streak}
                    </Typography>
                    <Typography variant="h6" sx={{ color: isDarkMode ? '#B0B0B0' : '#666666' }}>
                      {streakData.streak === 1 ? 'week' : 'weeks'}
                    </Typography>
                  </Box>
                  {streakData.streak > 0 && (
                    <Typography variant="caption" sx={{ color: isDarkMode ? '#9CA3AF' : '#666666', fontStyle: 'italic' }}>
                      {streakData.streak >= 4 ? '🔥 On fire!' : streakData.streak >= 2 ? '⚡ Keep it up!' : '✨ Great start!'}
                    </Typography>
                  )}
                  {streakData.streak === 0 && (
                    <Typography variant="caption" sx={{ color: isDarkMode ? '#9CA3AF' : '#666666', fontStyle: 'italic' }}>
                      No activities this week
                    </Typography>
                  )}
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Paper>
      )}

      {/* Weekly Hours Chart - Collapsible at bottom */}
      {children.length > 0 && (
        <Paper sx={{
          p: isMobile ? 2 : 3,
          mt: 3,
          borderRadius: '20px',
          background: isDarkMode
            ? 'linear-gradient(145deg, rgba(18, 18, 18, 0.85) 0%, rgba(30, 30, 30, 0.9) 100%)'
            : 'linear-gradient(145deg, rgba(255, 255, 255, 0.8) 0%, rgba(245, 245, 245, 0.85) 100%)',
          backdropFilter: 'blur(12px)',
          border: `1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
          boxShadow: isDarkMode
            ? '0 8px 32px rgba(0, 0, 0, 0.3)'
            : '0 8px 32px rgba(0, 0, 0, 0.1)',
        }}>
          <Box
            onClick={() => setShowWeeklyChart && setShowWeeklyChart(!showWeeklyChart)}
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              cursor: 'pointer',
              '&:hover': { opacity: 0.8 }
            }}
          >
            <Typography
              variant="h6"
              sx={{
                fontWeight: 600,
                color: isDarkMode ? '#FFFFFF' : '#1A202C',
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
              }}
            >
              📊 Detailed Weekly Hours Breakdown
            </Typography>
            <Typography sx={{ color: isDarkMode ? '#9CA3AF' : '#666666' }}>
              {showWeeklyChart ? '▼ Hide' : '▶ Show'}
            </Typography>
          </Box>
          {showWeeklyChart && (
            <React.Suspense fallback={
              <Box sx={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                height: 300,
                bgcolor: isDarkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                borderRadius: 2,
                mt: 2
              }}>
                <CircularProgress sx={{ color: '#06B6D4' }} />
              </Box>
            }>
              <Box sx={{ mt: 2 }}>
                <ChildrenWeeklyHoursBarChart data={processedChartData} activityConfigs={uniqueActivityConfigs} />
              </Box>
            </React.Suspense>
          )}
        </Paper>
      )}

      <Dialog
        open={addDialogOpen} 
        onClose={handleDialogClose}
        maxWidth="sm" 
        fullWidth
      >
        <DialogTitle>Add Child</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                required
                label="Name"
                name="name"
                value={currentChild.name}
                onChange={handleInputChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                required
                label="Age"
                name="age"
                type="number"
                value={currentChild.age}
                onChange={handleInputChange}
                inputProps={{ min: 0 }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth required>
                <InputLabel id="gender-label">Gender</InputLabel>
                <Select
                  labelId="gender-label"
                  name="gender"
                  value={currentChild.gender}
                  onChange={handleSelectChange}
                  label="Gender"
                >
                  <MenuItem value="male">Male</MenuItem>
                  <MenuItem value="female">Female</MenuItem>
                  <MenuItem value="other">Other</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="School"
                name="school"
                value={currentChild.school || ''}
                onChange={handleInputChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Grade"
                name="grade"
                value={currentChild.grade || ''}
                onChange={handleInputChange}
              />
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Interests"
                name="interests"
                value={interestsInput}
                onChange={handleInputChange}
                placeholder="Swimming, Art, Reading, etc."
                helperText="Enter interests separated by commas"
              />
            </Grid>
            
            <Grid item xs={12}>
              <FormControl fullWidth required>
                <InputLabel id="color-label">Color Code</InputLabel>
                <Select
                  labelId="color-label"
                  name="colorCode"
                  value={currentChild.colorCode}
                  onChange={handleSelectChange}
                  label="Color Code"
                >
                  {colors.map((color) => (
                    <MenuItem key={color.name} value={color.value}>
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <Box sx={{ 
                          width: 20, 
                          height: 20, 
                          borderRadius: '50%', 
                          bgcolor: color.value,
                          mr: 1 
                        }} />
                        {color.name}
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Notes"
                name="notes"
                value={currentChild.notes || ''}
                onChange={handleInputChange}
                multiline
                rows={3}
                placeholder="Any special notes, allergies, etc."
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDialogClose}>Cancel</Button>
          <Button 
            onClick={handleAddChild} 
            variant="contained"
            disabled={!currentChild.name || (currentChild.age !== undefined && currentChild.age < 0) || !currentChild.gender}
          >
            {t('children.addChild')}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={editDialogOpen} onClose={handleDialogClose} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Child</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                required
                label="Name"
                name="name"
                value={currentChild.name}
                onChange={handleInputChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                required
                label="Age"
                name="age"
                type="number"
                value={currentChild.age}
                onChange={handleInputChange}
                inputProps={{ min: 0 }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth required>
                <InputLabel id="gender-label-edit">Gender</InputLabel>
                <Select
                  labelId="gender-label-edit"
                  name="gender"
                  value={currentChild.gender}
                  onChange={handleSelectChange}
                  label="Gender"
                >
                  <MenuItem value="male">Male</MenuItem>
                  <MenuItem value="female">Female</MenuItem>
                  <MenuItem value="other">Other</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="School"
                name="school"
                value={currentChild.school || ''}
                onChange={handleInputChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Grade"
                name="grade"
                value={currentChild.grade || ''}
                onChange={handleInputChange}
              />
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Interests"
                name="interests"
                value={interestsInput}
                onChange={handleInputChange}
                placeholder="Swimming, Art, Reading, etc."
                helperText="Enter interests separated by commas"
              />
            </Grid>
            
            <Grid item xs={12}>
              <FormControl fullWidth required>
                <InputLabel id="color-label-edit">Color Code</InputLabel>
                <Select
                  labelId="color-label-edit"
                  name="colorCode"
                  value={currentChild.colorCode}
                  onChange={handleSelectChange}
                  label="Color Code"
                >
                  {colors.map((color) => (
                    <MenuItem key={color.name} value={color.value}>
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <Box sx={{ 
                          width: 20, 
                          height: 20, 
                          borderRadius: '50%', 
                          bgcolor: color.value,
                          mr: 1 
                        }} />
                        {color.name}
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Notes"
                name="notes"
                value={currentChild.notes || ''}
                onChange={handleInputChange}
                multiline
                rows={3}
                placeholder="Any special notes, allergies, etc."
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDialogClose}>Cancel</Button>
          <Button 
            onClick={handleUpdateChild} 
            variant="contained"
            disabled={!currentChild.name || (currentChild.age !== undefined && currentChild.age <= 0) || !currentChild.gender}
          >
            Update Child
          </Button>
        </DialogActions>
      </Dialog>

      {/* Activity Check Dialog - Shows when child has activities */}
      <Dialog
        open={activityCheckDialogOpen}
        onClose={handleCancelDeletion}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          style: {
            backgroundColor: isDarkMode ? '#121212' : '#FFFFFF',
            borderRadius: '16px',
            boxShadow: isDarkMode ? '0 8px 32px rgba(0, 0, 0, 0.4)' : '0 8px 32px rgba(0, 0, 0, 0.1)',
            border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.05)',
          }
        }}
      >
        <DialogTitle sx={{ 
          color: isDarkMode ? '#FFFFFF' : '#333333',
          fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
          fontWeight: 600,
        }}>
          Child Has Activities
        </DialogTitle>
        <DialogContent>
          <Alert severity="warning" sx={{ mb: 2 }}>
            This child has {activityCount} associated {activityCount === 1 ? 'activity' : 'activities'}. 
            Deleting this child will result in orphaned activities that will show as "No Child Activities" in your Activities page.
          </Alert>
          
          <Typography variant="body1" sx={{ 
            color: isDarkMode ? '#9CA3AF' : '#666666',
            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            mb: 2
          }}>
            <strong>Recommendation:</strong> Please delete or reassign these activities first, then delete the child profile.
          </Typography>

          {childActivities.length > 0 && (
            <Box>
              <Typography variant="subtitle2" sx={{ 
                color: isDarkMode ? '#FFFFFF' : '#333333',
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                mb: 1,
                fontWeight: 600
              }}>
                Associated Activities:
              </Typography>
              <Box sx={{ maxHeight: 200, overflowY: 'auto' }}>
                {childActivities.slice(0, 5).map((activity, index) => (
                  <Box key={index} sx={{ 
                    p: 1, 
                    mb: 1, 
                    backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
                    borderRadius: 1
                  }}>
                    <Typography variant="body2" sx={{ 
                      color: isDarkMode ? '#EAEAEA' : '#333333',
                      fontWeight: 500
                    }}>
                      {activity.title}
                    </Typography>
                    <Typography variant="caption" sx={{ 
                      color: isDarkMode ? '#9CA3AF' : '#666666'
                    }}>
                      {activity.date} at {activity.startTime}
                    </Typography>
                  </Box>
                ))}
                {childActivities.length > 5 && (
                  <Typography variant="caption" sx={{ 
                    color: isDarkMode ? '#9CA3AF' : '#666666',
                    fontStyle: 'italic'
                  }}>
                    ... and {childActivities.length - 5} more
                  </Typography>
                )}
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={handleCancelDeletion}
            sx={{
              color: isDarkMode ? '#9CA3AF' : '#666666',
              textTransform: 'none',
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            }}
          >
            Cancel
          </Button>
          <Button 
            onClick={() => navigate('/activities')}
            variant="contained"
            sx={{
              background: 'linear-gradient(45deg, #06B6D4 30%, #3B82F6 90%)',
              color: '#FFFFFF',
              fontWeight: 500,
              textTransform: 'none',
              borderRadius: '10px',
              padding: '6px 16px',
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
              mr: 1,
              '&:hover': {
                boxShadow: '0 2px 8px rgba(6, 182, 212, 0.5)',
              }
            }}
          >
            Go to Activities
          </Button>
          <Button 
            onClick={handleProceedWithDeletion}
            color="error"
            variant="outlined"
            sx={{
              color: isDarkMode ? '#F87171' : '#DC2626',
              borderColor: isDarkMode ? '#F87171' : '#DC2626',
              fontWeight: 500,
              textTransform: 'none',
              borderRadius: '10px',
              padding: '6px 16px',
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
              '&:hover': {
                backgroundColor: isDarkMode ? 'rgba(248, 113, 113, 0.1)' : 'rgba(220, 38, 38, 0.1)',
                borderColor: isDarkMode ? '#F87171' : '#DC2626',
              }
            }}
          >
            Delete Anyway
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        PaperProps={{
          style: {
            backgroundColor: isDarkMode ? '#121212' : '#FFFFFF',
            borderRadius: '16px',
            boxShadow: isDarkMode ? '0 8px 32px rgba(0, 0, 0, 0.4)' : '0 8px 32px rgba(0, 0, 0, 0.1)',
            border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.05)',
          }
        }}
      >
        <DialogTitle sx={{ 
          color: isDarkMode ? '#FFFFFF' : '#333333',
          fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
          fontWeight: 600,
        }}>
          Confirm Deletion
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ 
            color: isDarkMode ? '#9CA3AF' : '#666666',
            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
          }}>
            Are you sure you want to delete this child profile?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => setDeleteDialogOpen(false)}
            sx={{
              color: isDarkMode ? '#9CA3AF' : '#666666',
              textTransform: 'none',
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            }}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleDeleteChild} 
            color="error"
            sx={{
              background: 'linear-gradient(45deg, #F472B6 30%, #FBBF24 90%)',
              color: '#FFFFFF',
              fontWeight: 500,
              textTransform: 'none',
              borderRadius: '10px',
              padding: '6px 16px',
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
              '&:hover': {
                boxShadow: '0 2px 8px rgba(244, 114, 182, 0.5)',
              }
            }}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
      >
        <Alert 
          onClose={handleCloseSnackbar} 
          severity={snackbar.severity}
          sx={{ 
            width: '100%',
            backgroundColor: snackbar.severity === 'success' ? '#065F46' : 
                            snackbar.severity === 'error' ? '#991B1B' : 
                            snackbar.severity === 'warning' ? '#92400E' : '#1E40AF',
            color: '#FFFFFF',
            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            borderRadius: '10px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
            '.MuiAlert-icon': {
              color: '#FFFFFF'
            }
          }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Children;