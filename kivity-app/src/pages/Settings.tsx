import React from 'react';
import { Box, Typography, Paper, Switch, FormControlLabel, Divider } from '@mui/material';

const Settings: React.FC = () => {
  // These would be connected to actual state management in a real implementation
  const [emailNotifications, setEmailNotifications] = React.useState(true);
  const [darkMode, setDarkMode] = React.useState(false);
  const [calendarSync, setCalendarSync] = React.useState(false);

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Settings
      </Typography>
      
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Notifications
        </Typography>
        <FormControlLabel
          control={
            <Switch 
              checked={emailNotifications} 
              onChange={(e) => setEmailNotifications(e.target.checked)} 
              color="primary"
            />
          }
          label="Email Notifications"
        />
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Receive email notifications about upcoming activities and schedule changes.
        </Typography>
      </Paper>
      
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Appearance
        </Typography>
        <FormControlLabel
          control={
            <Switch 
              checked={darkMode} 
              onChange={(e) => setDarkMode(e.target.checked)} 
              color="primary"
            />
          }
          label="Dark Mode"
        />
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Switch between light and dark theme.
        </Typography>
      </Paper>
      
      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Calendar Integration
        </Typography>
        <FormControlLabel
          control={
            <Switch 
              checked={calendarSync} 
              onChange={(e) => setCalendarSync(e.target.checked)} 
              color="primary"
            />
          }
          label="Sync with External Calendars"
        />
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Synchronize activities with Google Calendar, Apple Calendar, or Outlook.
        </Typography>
      </Paper>
    </Box>
  );
};

export default Settings; 