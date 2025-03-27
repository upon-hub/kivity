import React from 'react';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar';
import { Box, Paper, Typography, List, ListItem, ListItemText, ListItemIcon } from '@mui/material';
import { Event as EventIcon } from '@mui/icons-material';
import { format } from 'date-fns';

interface Activity {
  id: string;
  title: string;
  date: Date;
  childName: string;
}

interface CalendarViewProps {
  activities?: Activity[];
}

const CalendarView: React.FC<CalendarViewProps> = ({ activities = [] }) => {
  const [selectedDate, setSelectedDate] = React.useState<Date | null>(new Date());

  // Filter activities for the upcoming week
  const upcomingActivities = activities
    .filter(activity => {
      const activityDate = new Date(activity.date);
      const today = new Date();
      const nextWeek = new Date();
      nextWeek.setDate(today.getDate() + 7);
      return activityDate >= today && activityDate <= nextWeek;
    })
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return (
    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
      <Paper elevation={2} sx={{ p: 2, flex: '1 1 auto', minWidth: 320 }}>
        <LocalizationProvider dateAdapter={AdapterDateFns}>
          <DateCalendar
            value={selectedDate}
            onChange={(newValue) => setSelectedDate(newValue)}
            sx={{ width: '100%' }}
          />
        </LocalizationProvider>
      </Paper>

      <Paper elevation={2} sx={{ p: 2, flex: '1 1 auto', minWidth: 320 }}>
        <Typography variant="h6" gutterBottom>
          Upcoming Activities
        </Typography>
        <List>
          {upcomingActivities.length > 0 ? (
            upcomingActivities.map((activity) => (
              <ListItem key={activity.id}>
                <ListItemIcon>
                  <EventIcon color="primary" />
                </ListItemIcon>
                <ListItemText
                  primary={activity.title}
                  secondary={`${format(new Date(activity.date), 'PPP')} - ${activity.childName}`}
                />
              </ListItem>
            ))
          ) : (
            <ListItem>
              <ListItemText primary="No upcoming activities" />
            </ListItem>
          )}
        </List>
      </Paper>
    </Box>
  );
};

export default CalendarView; 