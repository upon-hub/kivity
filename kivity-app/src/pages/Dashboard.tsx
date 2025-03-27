import React from 'react';
import { Link } from 'react-router-dom';
import { Box, Grid, Paper, Typography } from '@mui/material';
import { useAuth } from '../contexts/AuthContext.tsx';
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
];

const Dashboard: React.FC = () => {
  const { currentUser } = useAuth();

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Welcome, {currentUser?.displayName || 'User'}!
      </Typography>

      <Grid container spacing={3}>
        <Grid item xs={12}>
          <CalendarView activities={mockActivities} />
        </Grid>

        <Grid item xs={12}>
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
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard; 