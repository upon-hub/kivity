import React, { useState } from 'react';
import { Box, Typography, Paper, Grid, Tabs, Tab, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material';
import CalendarView from '../components/Calendar/CalendarView.tsx';

// Mock data for demonstration
const mockActivities = [
  {
    id: '1',
    title: 'Swimming Class',
    date: new Date(new Date().setDate(new Date().getDate() + 2)),
    childName: 'Emma',
    startTime: '09:00',
    endTime: '10:30',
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
    date: new Date(new Date().setDate(new Date().getDate() + 9)),
    childName: 'Emma',
    startTime: '13:00',
    endTime: '14:30',
  },
];

// Generate time slots from 5:00 AM to 10:00 PM in 30-minute increments
const generateTimeSlots = () => {
  const slots = [];
  for (let hour = 5; hour <= 22; hour++) {
    for (let minute = 0; minute < 60; minute += 30) {
      const formattedHour = hour.toString().padStart(2, '0');
      const formattedMinute = minute.toString().padStart(2, '0');
      slots.push(`${formattedHour}:${formattedMinute}`);
    }
  }
  return slots;
};

const timeSlots = generateTimeSlots();
const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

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
           timeSlot >= activity.startTime && 
           timeSlot < activity.endTime;
  });
};

const Calendar: React.FC = () => {
  const [activeTab, setActiveTab] = useState(0);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Activity Calendar
      </Typography>
      
      <Paper sx={{ p: 3, mb: 3 }}>
        <Tabs value={activeTab} onChange={handleTabChange} centered>
          <Tab label="Monthly View" />
          <Tab label="Weekly Schedule" />
          <Tab label="All Activities" />
        </Tabs>
      </Paper>

      {activeTab === 0 && (
        <CalendarView activities={mockActivities} />
      )}

      {activeTab === 1 && (
        <Paper sx={{ p: 3, minHeight: '400px' }}>
          <Typography variant="h6" gutterBottom>
            Weekly Schedule
          </Typography>
          <TableContainer component={Paper} sx={{ maxHeight: 600, overflow: 'auto' }}>
            <Table stickyHeader size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ minWidth: 80, fontWeight: 'bold' }}>Time</TableCell>
                  {daysOfWeek.map((day) => (
                    <TableCell key={day} sx={{ minWidth: 120, fontWeight: 'bold' }}>
                      {day}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {timeSlots.map((timeSlot) => (
                  <TableRow key={timeSlot} sx={{ '&:nth-of-type(even)': { backgroundColor: '#f5f5f5' } }}>
                    <TableCell sx={{ fontWeight: 'medium' }}>
                      {timeSlot}
                    </TableCell>
                    {daysOfWeek.map((day) => {
                      const activity = getActivityForTimeSlot(day, timeSlot);
                      return (
                        <TableCell key={`${day}-${timeSlot}`}>
                          {activity && (
                            <Box sx={{ 
                              p: 1, 
                              backgroundColor: 'primary.light', 
                              color: 'primary.contrastText',
                              borderRadius: 1,
                              fontSize: '0.75rem',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis'
                            }}>
                              <Typography variant="caption" sx={{ fontWeight: 'bold', display: 'block' }}>
                                {activity.title}
                              </Typography>
                              <Typography variant="caption">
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

      {activeTab === 2 && (
        <Paper sx={{ p: 3, minHeight: '400px' }}>
          <Typography variant="h6" gutterBottom>
            All Activities
          </Typography>
          <Grid container spacing={2}>
            {mockActivities.map((activity) => (
              <Grid item xs={12} sm={6} md={4} key={activity.id}>
                <Paper 
                  sx={{ 
                    p: 2, 
                    borderLeft: '4px solid #4285F4',
                    height: '100%'
                  }}
                  elevation={1}
                >
                  <Typography variant="subtitle1" fontWeight="bold">
                    {activity.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {new Date(activity.date).toLocaleDateString()} • {activity.startTime}-{activity.endTime}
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