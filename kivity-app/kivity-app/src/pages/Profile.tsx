import React from 'react';
import {
  Typography,
  Paper,
  Box,
  Grid,
  Button,
  Divider,
} from '@mui/material';
import AppLayout from '../components/Layout/AppLayout';
import { useAuth } from '../contexts/AuthContext';

const Profile = () => {
  const { currentUser } = useAuth();

  return (
    <AppLayout>
      <Box sx={{ flexGrow: 1 }}>
        <Typography variant="h4" gutterBottom>
          Account Settings
        </Typography>

        <Grid container spacing={3}>
          <Grid item xs={12} md={8}>
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Profile Information
              </Typography>
              <Box sx={{ mb: 3 }}>
                <Typography variant="body1" gutterBottom>
                  Email: {currentUser?.email}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Account Type: Free Tier
                </Typography>
              </Box>

              <Divider sx={{ my: 3 }} />

              <Typography variant="h6" gutterBottom>
                Subscription
              </Typography>
              <Box sx={{ mb: 3 }}>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Upgrade to Premium to unlock advanced features:
                </Typography>
                <ul>
                  <li>Co-parent coordination</li>
                  <li>Multiple children profiles</li>
                  <li>Advanced scheduling</li>
                  <li>Calendar sync</li>
                </ul>
                <Button
                  variant="contained"
                  color="primary"
                  sx={{ mt: 2 }}
                >
                  Upgrade to Premium
                </Button>
              </Box>

              <Divider sx={{ my: 3 }} />

              <Typography variant="h6" gutterBottom>
                Account Security
              </Typography>
              <Box sx={{ mb: 3 }}>
                <Button
                  variant="outlined"
                  color="primary"
                  sx={{ mr: 2 }}
                >
                  Change Password
                </Button>
                <Button
                  variant="outlined"
                  color="error"
                >
                  Delete Account
                </Button>
              </Box>
            </Paper>
          </Grid>
          <Grid item xs={12} md={4}>
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Usage Summary
              </Typography>
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  Children Profiles: 1/1
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Activities: 10/20
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Storage Used: 2MB/10MB
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary">
                Free tier limits apply. Upgrade to Premium for unlimited usage.
              </Typography>
            </Paper>
          </Grid>
        </Grid>
      </Box>
    </AppLayout>
  );
};

export default Profile; 