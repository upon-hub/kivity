import React, { useState } from 'react';
import { Box, Typography, Paper, Grid, Tabs, Tab } from '@mui/material';
import CalendarView from '../components/Calendar/CalendarView.tsx';

// Mock data for demonstration
const mockActivities = [
  {
    id: '1',
    title: 'Swimming Class',
    date: new Date(new Date().setDate(new Date().getDate() + 2)),
    childName: 'Emma',
  },
  {
    id: '2',
    title: 'Piano Lesson',
    date: new Date(new Date().setDate(new Date().getDate() + 4)),
    childName: 'Jack',
  },
  {
    id: '3',
    title: 'Math Tutoring',
    date: new Date(new Date().setDate(new Date().getDate() + 5)),
    childName: 'Emma',
  },
  {
    id: '4',
    title: 'Soccer Practice',
    date: new Date(new Date().setDate(new Date().getDate() + 7)),
    childName: 'Jack',
  },
  {
    id: '5',
    title: 'Art Class',
    date: new Date(new Date().setDate(new Date().getDate() + 9)),
    childName: 'Emma',
  },
];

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
          <Tab label="Calendar View" />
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
          <Grid container spacing={2}>
            {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => (
              <Grid item xs={12} md={6} lg={3} key={day}>
                <Paper 
                  sx={{ 
                    p: 2, 
                    height: '100%', 
                    minHeight: '200px',
                    display: 'flex',
                    flexDirection: 'column'
                  }}
                  elevation={1}
                >
                  <Typography variant="subtitle1" fontWeight="bold" mb={2}>
                    {day}
                  </Typography>
                  <Box sx={{ flexGrow: 1 }}>
                    {mockActivities
                      .filter(activity => new Date(activity.date).toLocaleDateString('en-US', { weekday: 'long' }) === day)
                      .map(activity => (
                        <Box 
                          key={activity.id} 
                          sx={{ 
                            mb: 1, 
                            p: 1, 
                            backgroundColor: '#f5f5f5', 
                            borderRadius: 1,
                            fontSize: '0.875rem'
                          }}
                        >
                          <Typography variant="body2" fontWeight="medium">
                            {activity.title}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {activity.childName}
                          </Typography>
                        </Box>
                      ))
                    }
                    {mockActivities
                      .filter(activity => new Date(activity.date).toLocaleDateString('en-US', { weekday: 'long' }) === day)
                      .length === 0 && (
                        <Typography variant="body2" color="text.secondary" align="center">
                          No activities
                        </Typography>
                      )
                    }
                  </Box>
                </Paper>
              </Grid>
            ))}
          </Grid>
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
                    {new Date(activity.date).toLocaleDateString()} - {activity.childName}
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