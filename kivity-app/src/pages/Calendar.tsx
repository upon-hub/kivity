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
  DialogContent
} from '@mui/material';
import CalendarView from '../components/Calendar/CalendarView';
import CalendarPDF from '../components/Calendar/CalendarPDF';
import { AccessTime as TimeIcon, PictureAsPdf as PdfIcon, Close as CloseIcon } from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { getChildProfiles } from '../services/childProfileService';
import { getActivities } from '../services/activityService';
import { Activity } from '../types/activity';
import { Child } from '../types/child';
import { format, addDays } from 'date-fns';

// Time periods for filtering
const timePeriods = [
  { label: "All Day (8AM-8PM)", value: "all", startHour: 8, endHour: 20 },
  { label: "Morning (8AM-12PM)", value: "morning", startHour: 8, endHour: 12 },
  { label: "Afternoon (12PM-5PM)", value: "afternoon", startHour: 12, endHour: 17 },
  { label: "Evening (5PM-8PM)", value: "evening", startHour: 17, endHour: 20 }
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

// 更新 getUpcomingActivities 函数参数和返回类型
const getUpcomingActivities = (activities: Activity[]): Activity[] => {
  const now = new Date();
  const today = format(now, 'yyyy-MM-dd');
  const nextWeek = format(addDays(now, 7), 'yyyy-MM-dd');

  return activities.filter(activity => {
    const activityDate = activity.date;
    return activityDate >= today && activityDate <= nextWeek;
  });
};

const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const shortDaysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// 更新 getActivitiesForTimeSlot 函数参数类型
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
  
  return activitiesData.filter(activity => {
    return activity.date === targetDateString && 
           timeSlot.time24h >= activity.startTime && 
           timeSlot.time24h < activity.endTime;
  });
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

const Calendar: React.FC = () => {
  const { user } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.down('md'));
  const [activeTab, setActiveTab] = useState(0);
  const [timePeriod, setTimePeriod] = useState("all");
  const [collapseEmpty, setCollapseEmpty] = useState(true);
  const [currentWeekOffset, setCurrentWeekOffset] = useState(0);
  const [pdfOpen, setPdfOpen] = useState(false);
  const [showPDF, setShowPDF] = useState(false);
  
  const [activities, setActivities] = useState<Activity[]>([]);
  const [children, setChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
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

    fetchData();
  }, [user]);

  // Convert Firestore activities to CalendarActivity format
  const calendarActivities: Activity[] = useMemo(() => {
    return activities.map(activity => {
      // Find the child for this activity
      const child = children.find(c => c.id === activity.childId);
      
      return {
        ...activity,
        childName: child?.name || 'Unknown Child',
        colorCode: child?.colorCode || activity.color || '#1976d2'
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
                <Button onClick={resetToCurrentWeek} disabled={currentWeekOffset === 0}>This Week</Button>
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
                                  backgroundColor: activities[0].childName === 'Emma' ? 'primary.light' : 'secondary.light', 
                                  color: activities[0].childName === 'Emma' ? 'primary.contrastText' : 'secondary.contrastText',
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

      {showPDF && (
        <Dialog
          open={showPDF}
          onClose={() => setShowPDF(false)}
          maxWidth="lg"
          fullWidth
        >
          <DialogTitle>
            Calendar PDF Preview
            <IconButton
              aria-label="close"
              onClick={() => setShowPDF(false)}
              sx={{ position: 'absolute', right: 8, top: 8 }}
            >
              <CloseIcon />
            </IconButton>
          </DialogTitle>
          <DialogContent sx={{ height: '80vh' }}>
            <Box sx={{ height: '100%' }}>
              <CalendarPDF activities={adjustedActivities} />
            </Box>
          </DialogContent>
        </Dialog>
      )}
    </Box>
  );
};

export default Calendar; 