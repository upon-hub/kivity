import React from 'react';
import { Paper, Typography, Box } from '@mui/material';
import { format } from 'date-fns';

interface Activity {
  id: string;
  title: string;
  date: Date;
  childName: string;
}

interface CalendarViewProps {
  activities: Activity[];
}

const CalendarView: React.FC<CalendarViewProps> = ({ activities }) => {
  // Group activities by date
  const groupedActivities = activities.reduce<Record<string, Activity[]>>((acc, activity) => {
    const dateKey = format(activity.date, 'yyyy-MM-dd');
    if (!acc[dateKey]) {
      acc[dateKey] = [];
    }
    acc[dateKey].push(activity);
    return acc;
  }, {});

  return (
    <Paper elevation={2} sx={{ p: 2 }}>
      <Typography variant="h6" gutterBottom>
        Upcoming Activities
      </Typography>
      
      {Object.keys(groupedActivities).length === 0 ? (
        <Typography color="text.secondary">No upcoming activities</Typography>
      ) : (
        Object.entries(groupedActivities)
          .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
          .map(([dateStr, dateActivities]) => (
            <Box key={dateStr} sx={{ mb: 2 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mt: 2 }}>
                {format(new Date(dateStr), 'EEEE, MMMM d, yyyy')}
              </Typography>
              
              {dateActivities.map(activity => (
                <Box 
                  key={activity.id} 
                  sx={{ 
                    p: 2, 
                    borderLeft: '4px solid', 
                    borderColor: 'primary.main',
                    backgroundColor: 'background.paper',
                    borderRadius: 1,
                    my: 1,
                    boxShadow: 1
                  }}
                >
                  <Typography variant="body1">{activity.title}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Child: {activity.childName}
                  </Typography>
                </Box>
              ))}
            </Box>
          ))
      )}
    </Paper>
  );
};

export default CalendarView; 