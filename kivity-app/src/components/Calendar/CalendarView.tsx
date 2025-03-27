import React, { useState } from 'react';
import { Box, Paper, Typography, Grid, List, ListItem, ListItemText, ListItemIcon } from '@mui/material';
import { Event as EventIcon } from '@mui/icons-material';

interface Activity {
  id: string;
  title: string;
  date: Date;
  childName: string;
  startTime?: string;
  endTime?: string;
}

interface CalendarViewProps {
  activities: Activity[];
}

// Format date to YYYY-MM-DD
const formatDateKey = (date: Date): string => {
  return date.toISOString().split('T')[0];
};

// Format date for display (e.g., "Monday, January 1, 2023")
const formatDateForDisplay = (date: Date): string => {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

const SimpleCalendar: React.FC<{ 
  selectedDate: Date, 
  onDateSelect: (date: Date) => void,
  activities: Activity[]
}> = ({ selectedDate, onDateSelect, activities }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date(selectedDate));
  
  // Get the current month and year
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  
  // Get first day of the month
  const firstDayOfMonth = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  
  // Calculate the day of week the first day falls on (0 = Sunday, 6 = Saturday)
  const startingDayOfWeek = firstDayOfMonth.getDay();
  
  // Calculate days from previous month to show
  const daysFromPrevMonth = startingDayOfWeek;
  
  // Days of the week headers
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  
  // Helper to navigate to previous/next month
  const navigateMonth = (increment: number) => {
    const newMonth = new Date(currentMonth);
    newMonth.setMonth(newMonth.getMonth() + increment);
    setCurrentMonth(newMonth);
  };
  
  // Generate calendar days
  const calendarDays = [];
  
  // Add blank cells for days from previous month
  for (let i = 0; i < daysFromPrevMonth; i++) {
    calendarDays.push(null);
  }
  
  // Add days of current month
  for (let i = 1; i <= daysInMonth; i++) {
    calendarDays.push(new Date(year, month, i));
  }

  // Check if a date has activities
  const hasActivities = (date: Date) => {
    return activities.some(activity => {
      const activityDate = new Date(activity.date);
      return activityDate.getDate() === date.getDate() && 
             activityDate.getMonth() === date.getMonth() && 
             activityDate.getFullYear() === date.getFullYear();
    });
  };
  
  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="button" onClick={() => navigateMonth(-1)} sx={{ cursor: 'pointer' }}>
          ◀ Prev
        </Typography>
        <Typography variant="h6">
          {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </Typography>
        <Typography variant="button" onClick={() => navigateMonth(1)} sx={{ cursor: 'pointer' }}>
          Next ▶
        </Typography>
      </Box>
      
      <Grid container spacing={1}>
        {/* Weekday headers */}
        {weekdays.map(day => (
          <Grid item xs={12/7} key={`header-${day}`} sx={{ textAlign: 'center' }}>
            <Typography variant="caption" sx={{ fontWeight: 'bold' }}>
              {day}
            </Typography>
          </Grid>
        ))}
        
        {/* Calendar days */}
        {calendarDays.map((day, index) => {
          if (day === null) {
            return (
              <Grid item xs={12/7} key={`empty-${index}`} sx={{ textAlign: 'center' }}>
                <Box sx={{ py: 1, opacity: 0.3 }}></Box>
              </Grid>
            );
          }
          
          const isSelected = day.toDateString() === selectedDate.toDateString();
          const isToday = day.toDateString() === new Date().toDateString();
          const dayHasActivities = hasActivities(day);
          
          return (
            <Grid item xs={12/7} key={`day-${day.getDate()}`} sx={{ textAlign: 'center' }}>
              <Box 
                onClick={() => onDateSelect(day)}
                sx={{ 
                  position: 'relative',
                  py: 1, 
                  cursor: 'pointer',
                  borderRadius: '50%',
                  width: 36,
                  height: 36,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mx: 'auto',
                  backgroundColor: isSelected ? 'primary.main' : isToday ? 'action.selected' : 'transparent',
                  color: isSelected ? 'white' : 'inherit',
                  '&:hover': {
                    backgroundColor: !isSelected ? 'action.hover' : 'primary.dark',
                  }
                }}
              >
                {day.getDate()}
                {dayHasActivities && (
                  <Box sx={{ 
                    position: 'absolute',
                    bottom: 2,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: 4,
                    height: 4,
                    borderRadius: '50%',
                    backgroundColor: isSelected ? 'white' : 'primary.main',
                  }} />
                )}
              </Box>
            </Grid>
          );
        })}
      </Grid>
    </Box>
  );
};

const CalendarView: React.FC<CalendarViewProps> = ({ activities }) => {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  // Filter activities for the selected date
  const selectedDateActivities = activities.filter(activity => {
    const activityDate = new Date(activity.date);
    return activityDate.getDate() === selectedDate.getDate() && 
           activityDate.getMonth() === selectedDate.getMonth() && 
           activityDate.getFullYear() === selectedDate.getFullYear();
  }).sort((a, b) => {
    if (a.startTime && b.startTime) {
      return a.startTime.localeCompare(b.startTime);
    }
    return new Date(a.date).getTime() - new Date(b.date).getTime();
  });

  return (
    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
      <Paper elevation={2} sx={{ p: 2, flex: '1 1 auto', minWidth: 320 }}>
        <SimpleCalendar 
          selectedDate={selectedDate}
          onDateSelect={setSelectedDate}
          activities={activities}
        />
      </Paper>

      <Paper elevation={2} sx={{ p: 2, flex: '1 1 auto', minWidth: 320 }}>
        <Typography variant="h6" gutterBottom>
          {formatDateForDisplay(selectedDate)}
        </Typography>
        {selectedDateActivities.length > 0 ? (
          <List>
            {selectedDateActivities.map((activity) => (
              <ListItem key={activity.id}>
                <ListItemIcon>
                  <EventIcon color="primary" />
                </ListItemIcon>
                <ListItemText
                  primary={activity.title}
                  secondary={
                    <>
                      {activity.startTime && activity.endTime ? `${activity.startTime} - ${activity.endTime}` : ''}
                      {activity.startTime && activity.childName ? ' • ' : ''}
                      {activity.childName}
                    </>
                  }
                />
              </ListItem>
            ))}
          </List>
        ) : (
          <Typography color="text.secondary">No activities on this date</Typography>
        )}
      </Paper>
    </Box>
  );
};

export default CalendarView; 