import React, { useState } from 'react';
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
  ButtonGroup
} from '@mui/material';
import CalendarView from '../components/Calendar/CalendarView.tsx';

// Mock data for demonstration
const mockActivities = [
  {
    id: '1',
    title: 'Swimming Class',
    date: new Date(new Date().setDate(new Date().getDate() + 2)),
    childName: 'Emma',
    startTime: '15:00',
    endTime: '16:30',
  },
  {
    id: '2',
    title: 'Piano Lesson',
    date: new Date(new Date().setDate(new Date().getDate() + 4)),
    childName: 'Jack',
    startTime: '16:00',
    endTime: '17:00',
  },
  {
    id: '3',
    title: 'Math Tutoring',
    date: new Date(new Date().setDate(new Date().getDate() + 5)),
    childName: 'Emma',
    startTime: '14:30',
    endTime: '15:30',
  },
  {
    id: '4',
    title: 'Soccer Practice',
    date: new Date(new Date().setDate(new Date().getDate() + 7)),
    childName: 'Jack',
    startTime: '17:00',
    endTime: '18:30',
  },
  {
    id: '5',
    title: 'Art Class',
    date: new Date(new Date().setDate(new Date().getDate() + 3)),
    childName: 'Emma',
    startTime: '13:00',
    endTime: '14:30',
  },
  {
    id: '6',
    title: 'Dance Class',
    date: new Date(new Date().setDate(new Date().getDate() + 1)),
    childName: 'Jack',
    startTime: '16:30',
    endTime: '17:30',
  },
  {
    id: '7',
    title: 'Coding Workshop',
    date: new Date(new Date().setDate(new Date().getDate() + 6)),
    childName: 'Emma',
    startTime: '15:00',
    endTime: '16:00',
  }
];

// Generate afternoon time slots (12:00 PM - 8:00 PM) in 30-minute increments
const generateAfternoonTimeSlots = () => {
  const slots = [];
  // From 12:00 PM to 8:00 PM (12-20 in 24h format)
  for (let hour = 12; hour <= 20; hour++) {
    for (let minute = 0; minute < 60; minute += 30) {
      const formattedHour = hour.toString().padStart(2, '0');
      const formattedMinute = minute.toString().padStart(2, '0');
      const time24h = `${formattedHour}:${formattedMinute}`;
      
      // Convert to AM/PM format for display
      let displayHour = hour % 12;
      if (displayHour === 0) displayHour = 12;
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const displayTime = `${displayHour}:${formattedMinute.padStart(2, '0')} ${ampm}`;
      
      slots.push({
        time24h, 
        displayTime
      });
    }
  }
  return slots;
};

const timeSlots = generateAfternoonTimeSlots();
const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const shortDaysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const getActivityForTimeSlot = (day, timeSlot) => {
  const dayNumber = daysOfWeek.indexOf(day);
  const today = new Date();
  const currentDayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, ...
  
  // Convert to our format where Monday is 0
  const adjustedCurrentDay = currentDayOfWeek === 0 ? 6 : currentDayOfWeek - 1;
  
  // Calculate the date for the given day in the current week
  const targetDate = new Date(today);
  targetDate.setDate(today.getDate() - adjustedCurrentDay + dayNumber);
  
  // Format the target date for comparison
  const targetDateString = targetDate.toDateString();
  
  return mockActivities.find(activity => {
    const activityDate = new Date(activity.date).toDateString();
    return activityDate === targetDateString && 
           timeSlot.time24h >= activity.startTime && 
           timeSlot.time24h < activity.endTime;
  });
};

const Calendar: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.down('md'));
  const [activeTab, setActiveTab] = useState(0);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  return (
    <Box sx={{ p: isMobile ? 1 : 3 }}>
      <Typography variant="h4" gutterBottom>
        Activity Calendar
      </Typography>
      
      <Paper sx={{ p: isMobile ? 1 : 3, mb: 3 }}>
        <Tabs 
          value={activeTab} 
          onChange={handleTabChange} 
          centered 
          variant={isMobile ? "fullWidth" : "standard"}
          sx={{
            '& .MuiTabs-indicator': {
              height: 3
            },
            '& .MuiTab-root': {
              fontSize: isMobile ? '0.8rem' : '0.9rem',
              minWidth: 0,
              px: isMobile ? 1 : 2
            }
          }}
        >
          <Tab label="Weekly" />
          <Tab label="Monthly" />
          <Tab label="All Activities" />
        </Tabs>
      </Paper>

      {activeTab === 0 && (
        <Paper sx={{ p: isMobile ? 1 : 2, minHeight: '400px' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6" gutterBottom>
              Weekly Schedule
            </Typography>
            <ButtonGroup size="small" variant="outlined">
              <Button>Prev Week</Button>
              <Button>This Week</Button>
              <Button>Next Week</Button>
            </ButtonGroup>
          </Box>
          
          <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 2 }}>
            Showing afternoon activities (12:00 PM - 8:00 PM)
          </Typography>
          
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
                {timeSlots.map((timeSlot) => (
                  <TableRow key={timeSlot.time24h} sx={{ '&:nth-of-type(even)': { backgroundColor: '#f5f5f5' } }}>
                    <TableCell sx={{ fontWeight: 'medium', whiteSpace: 'nowrap' }}>
                      {timeSlot.displayTime}
                    </TableCell>
                    {daysOfWeek.map((day) => {
                      const activity = getActivityForTimeSlot(day, timeSlot);
                      return (
                        <TableCell key={`${day}-${timeSlot.time24h}`} align="center">
                          {activity && (
                            <Box sx={{ 
                              p: isMobile ? 0.5 : 1, 
                              backgroundColor: 'primary.light', 
                              color: 'primary.contrastText',
                              borderRadius: 1,
                              fontSize: isMobile ? '0.65rem' : '0.75rem',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis'
                            }}>
                              <Typography variant="caption" sx={{ fontWeight: 'bold', display: 'block' }}>
                                {activity.title}
                              </Typography>
                              <Typography variant="caption" sx={{ display: isMobile ? 'none' : 'block' }}>
                                {activity.childName} • {activity.startTime}-{activity.endTime}
                              </Typography>
                            </Box>
                          )}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {activeTab === 1 && (
        <CalendarView activities={mockActivities} />
      )}

      {activeTab === 2 && (
        <Paper sx={{ p: isMobile ? 1 : 3, minHeight: '400px' }}>
          <Typography variant="h6" gutterBottom>
            All Activities
          </Typography>
          <Grid container spacing={isMobile ? 1 : 2}>
            {mockActivities.map((activity) => (
              <Grid item xs={12} sm={6} md={4} key={activity.id}>
                <Paper 
                  sx={{ 
                    p: isMobile ? 1.5 : 2, 
                    borderLeft: '4px solid #4285F4',
                    height: '100%'
                  }}
                  elevation={1}
                >
                  <Typography variant="subtitle1" fontWeight="bold">
                    {activity.title}
                  </Typography>
                  <Divider sx={{ my: 1 }} />
                  <Typography variant="body2" color="text.secondary">
                    {new Date(activity.date).toLocaleDateString('en-US', { 
                      weekday: 'short', 
                      month: 'short', 
                      day: 'numeric' 
                    })}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {activity.startTime}-{activity.endTime}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Child: {activity.childName}
                  </Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Paper>
      )}
    </Box>
  );
};

export default Calendar; 