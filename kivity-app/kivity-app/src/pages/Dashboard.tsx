import React from 'react';
import {
  Typography,
  Grid,
  Paper,
  Box,
} from '@mui/material';
import AppLayout from '../components/Layout/AppLayout';
import { useAuth } from '../contexts/AuthContext';

const Dashboard = () => {
  const { currentUser } = useAuth();

  return (
    <AppLayout>
      <Box sx={{ flexGrow: 1 }}>
        <Typography variant="h4" gutterBottom>
          Welcome to Kivity
        </Typography>
        <Typography variant="subtitle1" color="text.secondary" gutterBottom>
          Manage your children's after-school activities with ease
        </Typography>
        
        <Grid container spacing={3} sx={{ mt: 2 }}>
          <Grid item xs={12} md={6}>
            <Paper
              sx={{
                p: 3,
                display: 'flex',
                flexDirection: 'column',
                height: 240,
              }}
            >
              <Typography variant="h6" gutterBottom>
                Quick Actions
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Add children profiles and start managing their activities.
                Premium features include co-parent coordination and advanced scheduling.
              </Typography>
            </Paper>
          </Grid>
          <Grid item xs={12} md={6}>
            <Paper
              sx={{
                p: 3,
                display: 'flex',
                flexDirection: 'column',
                height: 240,
              }}
            >
              <Typography variant="h6" gutterBottom>
                Upcoming Activities
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Your scheduled activities will appear here.
                Add your first activity to get started.
              </Typography>
            </Paper>
          </Grid>
        </Grid>
      </Box>
    </AppLayout>
  );
};

export default Dashboard; 