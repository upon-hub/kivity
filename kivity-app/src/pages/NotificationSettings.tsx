import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Switch,
  FormControlLabel,
  Divider,
  useTheme,
  alpha,
  Button,
  Snackbar,
  Alert,
  useMediaQuery,
  Slider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Chip,
  CircularProgress,
  AlertTitle
} from '@mui/material';
import {
  Notifications as NotificationsIcon,
  Email as EmailIcon,
  Schedule as ScheduleIcon,
  Warning as WarningIcon,
  Assessment as ReportIcon,
  CheckCircle as CheckIcon,
  Settings as SettingsIcon,
  ArrowBack as BackIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  getNotificationPreferences,
  updateNotificationPreferences,
  requestNotificationPermission,
  type NotificationPreferences
} from '../services/notificationService';
import { testEmailConfiguration } from '../services/emailService';

const NotificationSettings: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isDarkMode = theme.palette.mode === 'dark';
  const { user } = useAuth();
  const navigate = useNavigate();

  const [preferences, setPreferences] = useState<NotificationPreferences>({
    emailNotifications: true,
    pushNotifications: false,
    reminderTiming: 30,
    conflictAlerts: true,
    weeklyDigest: true
  });
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error' | 'info'
  });
  const [browserNotificationPermission, setBrowserNotificationPermission] = useState(Notification.permission);
  const [testingEmail, setTestingEmail] = useState(false);

  // Load user preferences on mount
  useEffect(() => {
    const loadPreferences = async () => {
      if (!user) return;
      
      try {
        setLoading(true);
        const userPrefs = await getNotificationPreferences(user.uid);
        setPreferences(userPrefs);
      } catch (error) {
        console.error('Error loading notification preferences:', error);
        setSnackbar({
          open: true,
          message: 'Failed to load notification settings',
          severity: 'error'
        });
      } finally {
        setLoading(false);
      }
    };

    loadPreferences();
  }, [user]);

  const handlePreferenceChange = async (key: keyof NotificationPreferences, value: any) => {
    if (!user) return;

    try {
      setSaving(true);
      const updatedPreferences = { ...preferences, [key]: value };
      setPreferences(updatedPreferences);
      
      await updateNotificationPreferences(user.uid, { [key]: value });
      
      setSnackbar({
        open: true,
        message: 'Settings updated successfully',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error updating preferences:', error);
      setSnackbar({
        open: true,
        message: 'Failed to update settings',
        severity: 'error'
      });
      // Revert the change
      setPreferences(prev => ({ ...prev, [key]: !value }));
    } finally {
      setSaving(false);
    }
  };

  const handleRequestBrowserPermission = async () => {
    try {
      const granted = await requestNotificationPermission();
      setBrowserNotificationPermission(granted ? 'granted' : 'denied');
      
      if (granted) {
        await handlePreferenceChange('pushNotifications', true);
        setSnackbar({
          open: true,
          message: 'Browser notifications enabled successfully',
          severity: 'success'
        });
      } else {
        setSnackbar({
          open: true,
          message: 'Browser notification permission denied',
          severity: 'error'
        });
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      setSnackbar({
        open: true,
        message: 'Failed to enable browser notifications',
        severity: 'error'
      });
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar(prev => ({ ...prev, open: false }));
  };

  const handleTestEmail = async () => {
    if (!user?.email) {
      setSnackbar({
        open: true,
        message: 'No email address found for testing',
        severity: 'error'
      });
      return;
    }

    try {
      setTestingEmail(true);
      const success = await testEmailConfiguration(user.email);
      
      setSnackbar({
        open: true,
        message: success 
          ? '✅ Email test completed! Email notifications are currently in demo mode. Check the browser console for test details.' 
          : '❌ Email test failed. Email service is currently in demo mode - configure SMTP settings for production use.',
        severity: success ? 'info' : 'error'
      });
    } catch (error) {
      console.error('Email test error:', error);
      setSnackbar({
        open: true,
        message: '⚠️ Email service is currently in demo mode. Configure SMTP credentials in Firebase Functions for production email delivery.',
        severity: 'info'
      });
    } finally {
      setTestingEmail(false);
    }
  };

  const reminderTimingMarks = [
    { value: 5, label: '5 min' },
    { value: 15, label: '15 min' },
    { value: 30, label: '30 min' },
    { value: 60, label: '1 hour' },
    { value: 120, label: '2 hours' }
  ];

  if (loading) {
    return (
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '50vh' 
      }}>
        <CircularProgress sx={{ color: '#06B6D4' }} />
      </Box>
    );
  }

  return (
    <Box sx={{ 
      p: isMobile ? 2 : 3,
      backgroundColor: isDarkMode ? '#121212' : '#f5f5f5',
      minHeight: '100vh',
      color: isDarkMode ? '#EAEAEA' : '#333333'
    }}>
      {/* Header */}
      <Paper sx={{
        p: 3,
        mb: 3,
        borderRadius: '16px',
        background: isDarkMode 
          ? 'linear-gradient(135deg, rgba(6, 182, 212, 0.15) 0%, rgba(59, 130, 246, 0.15) 100%)'
          : 'linear-gradient(135deg, rgba(6, 182, 212, 0.05) 0%, rgba(59, 130, 246, 0.05) 100%)',
        backdropFilter: 'blur(10px)',
        border: isDarkMode 
          ? '1px solid rgba(6, 182, 212, 0.3)'
          : '1px solid rgba(6, 182, 212, 0.1)',
        boxShadow: isDarkMode
          ? '0 4px 20px rgba(0, 0, 0, 0.2)'
          : '0 4px 20px rgba(0, 0, 0, 0.05)',
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Button
            startIcon={<BackIcon />}
            onClick={() => navigate('/settings')}
            sx={{
              mr: 2,
              color: isDarkMode ? '#06B6D4' : '#06B6D4',
              textTransform: 'none',
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            }}
          >
            Back to Settings
          </Button>
        </Box>
        
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
          <NotificationsIcon sx={{ mr: 2, color: '#06B6D4', fontSize: '2rem' }} />
          <Typography 
            variant="h4" 
            sx={{ 
              fontWeight: 600,
              color: isDarkMode ? '#FFFFFF' : '#333333',
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            }}
          >
            Smart Reminders
          </Typography>
        </Box>
        
        <Typography 
          variant="body1" 
          sx={{ 
            color: isDarkMode ? '#9CA3AF' : '#666666',
            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
          }}
        >
          Never miss an activity with timely notifications and schedule alerts
        </Typography>
      </Paper>

      {/* Email Notifications */}
      <Paper sx={{
        p: 3,
        mb: 3,
        borderRadius: '16px',
        backgroundColor: isDarkMode ? '#121212' : '#ffffff',
        boxShadow: isDarkMode
          ? '0 4px 20px rgba(0, 0, 0, 0.25)'
          : '0 4px 20px rgba(0, 0, 0, 0.05)'
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <EmailIcon sx={{ mr: 1, color: '#06B6D4' }} />
          <Typography 
            variant="h6" 
            sx={{ 
              fontWeight: 600,
              color: isDarkMode ? '#FFFFFF' : '#333333',
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            }}
          >
            Email Notifications
          </Typography>
        </Box>
        
        <Divider sx={{ mb: 2, backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' }} />
        
        <FormControlLabel
          control={
            <Switch 
              checked={preferences.emailNotifications} 
              onChange={(e) => handlePreferenceChange('emailNotifications', e.target.checked)}
              color="primary"
              disabled={saving}
            />
          }
          label={
            <Box>
              <Typography 
                variant="body1" 
                sx={{ 
                  fontWeight: 500,
                  color: isDarkMode ? '#FFFFFF' : '#333333',
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                }}
              >
                Enable Email Reminders
              </Typography>
              <Typography 
                variant="body2" 
                sx={{ 
                  color: isDarkMode ? '#9CA3AF' : '#666666',
                  mt: 0.5,
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                }}
              >
                Receive email notifications about upcoming activities and schedule changes
              </Typography>
            </Box>
          }
          sx={{ 
            display: 'flex',
            alignItems: 'flex-start',
            '.MuiFormControlLabel-label': { mt: 0.5 }
          }}
        />
        
        {preferences.emailNotifications && (
          <Box sx={{ mt: 2, pt: 2, borderTop: `1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}` }}>
            <Typography 
              variant="body2" 
              sx={{ 
                color: isDarkMode ? '#9CA3AF' : '#666666',
                mb: 1,
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
              }}
            >
              Test your email notification setup
            </Typography>
            <Button
              variant="outlined"
              size="small"
              onClick={handleTestEmail}
              disabled={testingEmail || !user?.email}
              startIcon={testingEmail ? <CircularProgress size={16} /> : <EmailIcon />}
              sx={{
                textTransform: 'none',
                borderColor: '#06B6D4',
                color: '#06B6D4',
                '&:hover': {
                  borderColor: '#0891B2',
                  backgroundColor: alpha('#06B6D4', 0.05)
                },
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
              }}
            >
              {testingEmail ? 'Sending...' : 'Send Test Email'}
            </Button>
            {user?.email && (
              <Typography 
                variant="caption" 
                sx={{ 
                  display: 'block',
                  color: isDarkMode ? '#9CA3AF' : '#666666',
                  mt: 0.5,
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                }}
              >
                Test email will be sent to: {user.email}
              </Typography>
            )}
          </Box>
        )}
      </Paper>

      {/* Browser Notifications */}
      <Paper sx={{
        p: 3,
        mb: 3,
        borderRadius: '16px',
        backgroundColor: isDarkMode ? '#121212' : '#ffffff',
        boxShadow: isDarkMode
          ? '0 4px 20px rgba(0, 0, 0, 0.25)'
          : '0 4px 20px rgba(0, 0, 0, 0.05)'
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <NotificationsIcon sx={{ mr: 1, color: '#06B6D4' }} />
          <Typography 
            variant="h6" 
            sx={{ 
              fontWeight: 600,
              color: isDarkMode ? '#FFFFFF' : '#333333',
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            }}
          >
            Browser Notifications
          </Typography>
        </Box>
        
        <Divider sx={{ mb: 2, backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' }} />
        
        {browserNotificationPermission === 'denied' && (
          <Alert 
            severity="warning" 
            sx={{ 
              mb: 2,
              backgroundColor: isDarkMode ? alpha('#FF9800', 0.2) : alpha('#FF9800', 0.1),
              color: isDarkMode ? '#FFFFFF' : '#333333',
              border: `1px solid ${isDarkMode ? 'rgba(255, 152, 0, 0.4)' : 'rgba(255, 152, 0, 0.2)'}`,
            }}
          >
            <AlertTitle>Browser notifications are blocked</AlertTitle>
            Please enable notifications in your browser settings to receive push notifications.
          </Alert>
        )}
        
        <FormControlLabel
          control={
            <Switch 
              checked={preferences.pushNotifications && browserNotificationPermission === 'granted'} 
              onChange={(e) => {
                if (e.target.checked && browserNotificationPermission !== 'granted') {
                  handleRequestBrowserPermission();
                } else {
                  handlePreferenceChange('pushNotifications', e.target.checked);
                }
              }}
              color="primary"
              disabled={saving || browserNotificationPermission === 'denied'}
            />
          }
          label={
            <Box>
              <Typography 
                variant="body1" 
                sx={{ 
                  fontWeight: 500,
                  color: isDarkMode ? '#FFFFFF' : '#333333',
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                }}
              >
                Enable Browser Push Notifications
              </Typography>
              <Typography 
                variant="body2" 
                sx={{ 
                  color: isDarkMode ? '#9CA3AF' : '#666666',
                  mt: 0.5,
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                }}
              >
                Get instant notifications even when the app is closed
              </Typography>
            </Box>
          }
          sx={{ 
            display: 'flex',
            alignItems: 'flex-start',
            '.MuiFormControlLabel-label': { mt: 0.5 }
          }}
        />
      </Paper>

      {/* Reminder Timing */}
      <Paper sx={{
        p: 3,
        mb: 3,
        borderRadius: '16px',
        backgroundColor: isDarkMode ? '#121212' : '#ffffff',
        boxShadow: isDarkMode
          ? '0 4px 20px rgba(0, 0, 0, 0.25)'
          : '0 4px 20px rgba(0, 0, 0, 0.05)'
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <ScheduleIcon sx={{ mr: 1, color: '#06B6D4' }} />
          <Typography 
            variant="h6" 
            sx={{ 
              fontWeight: 600,
              color: isDarkMode ? '#FFFFFF' : '#333333',
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            }}
          >
            Reminder Timing
          </Typography>
        </Box>
        
        <Divider sx={{ mb: 3, backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' }} />
        
        <Typography 
          variant="body2" 
          sx={{ 
            mb: 3,
            color: isDarkMode ? '#9CA3AF' : '#666666',
            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
          }}
        >
          How far in advance would you like to be reminded about activities?
        </Typography>
        
        <Box sx={{ px: 2 }}>
          <Slider
            value={preferences.reminderTiming}
            onChange={(_, value) => handlePreferenceChange('reminderTiming', value as number)}
            min={5}
            max={120}
            marks={reminderTimingMarks}
            step={5}
            valueLabelDisplay="auto"
            valueLabelFormat={(value) => `${value} minutes`}
            sx={{
              color: '#06B6D4',
              '& .MuiSlider-thumb': {
                backgroundColor: '#06B6D4',
              },
              '& .MuiSlider-track': {
                backgroundColor: '#06B6D4',
              },
              '& .MuiSlider-rail': {
                backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)',
              },
              '& .MuiSlider-mark': {
                backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)',
              },
              '& .MuiSlider-markLabel': {
                color: isDarkMode ? '#9CA3AF' : '#666666',
                fontSize: '0.75rem',
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
              }
            }}
            disabled={saving}
          />
        </Box>
        
        <Typography 
          variant="body2" 
          sx={{ 
            mt: 2,
            textAlign: 'center',
            color: isDarkMode ? '#06B6D4' : '#06B6D4',
            fontWeight: 500,
            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
          }}
        >
          Current setting: {preferences.reminderTiming} minutes before activity
        </Typography>
      </Paper>

      {/* Additional Settings */}
      <Paper sx={{
        p: 3,
        mb: 3,
        borderRadius: '16px',
        backgroundColor: isDarkMode ? '#121212' : '#ffffff',
        boxShadow: isDarkMode
          ? '0 4px 20px rgba(0, 0, 0, 0.25)'
          : '0 4px 20px rgba(0, 0, 0, 0.05)'
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <SettingsIcon sx={{ mr: 1, color: '#06B6D4' }} />
          <Typography 
            variant="h6" 
            sx={{ 
              fontWeight: 600,
              color: isDarkMode ? '#FFFFFF' : '#333333',
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            }}
          >
            Additional Settings
          </Typography>
        </Box>
        
        <Divider sx={{ mb: 2, backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' }} />
        
        <List sx={{ p: 0 }}>
          <ListItem sx={{ px: 0, py: 1 }}>
            <ListItemIcon>
              <WarningIcon sx={{ color: '#F472B6' }} />
            </ListItemIcon>
            <ListItemText
              primary={
                <Typography 
                  variant="body1" 
                  sx={{ 
                    fontWeight: 500,
                    color: isDarkMode ? '#FFFFFF' : '#333333',
                    fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                  }}
                >
                  Conflict Alerts
                </Typography>
              }
              secondary={
                <Typography 
                  variant="body2" 
                  sx={{ 
                    color: isDarkMode ? '#9CA3AF' : '#666666',
                    fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                  }}
                >
                  Get notified when activities overlap or conflict
                </Typography>
              }
            />
            <Switch
              checked={preferences.conflictAlerts}
              onChange={(e) => handlePreferenceChange('conflictAlerts', e.target.checked)}
              color="primary"
              disabled={saving}
            />
          </ListItem>
          
          <Divider sx={{ backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' }} />
          
          <ListItem sx={{ px: 0, py: 1 }}>
            <ListItemIcon>
              <ReportIcon sx={{ color: '#A855F7' }} />
            </ListItemIcon>
            <ListItemText
              primary={
                <Typography 
                  variant="body1" 
                  sx={{ 
                    fontWeight: 500,
                    color: isDarkMode ? '#FFFFFF' : '#333333',
                    fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                  }}
                >
                  Weekly Digest
                </Typography>
              }
              secondary={
                <Typography 
                  variant="body2" 
                  sx={{ 
                    color: isDarkMode ? '#9CA3AF' : '#666666',
                    fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                  }}
                >
                  Receive a summary of the upcoming week's activities
                </Typography>
              }
            />
            <Switch
              checked={preferences.weeklyDigest}
              onChange={(e) => handlePreferenceChange('weeklyDigest', e.target.checked)}
              color="primary"
              disabled={saving}
            />
          </ListItem>
        </List>
      </Paper>

      {/* Status Summary */}
      <Card sx={{
        borderRadius: '16px',
        background: isDarkMode 
          ? 'linear-gradient(135deg, rgba(244, 114, 182, 0.15) 0%, rgba(168, 85, 247, 0.15) 100%)'
          : 'linear-gradient(135deg, rgba(244, 114, 182, 0.05) 0%, rgba(168, 85, 247, 0.05) 100%)',
        backdropFilter: 'blur(10px)',
        border: isDarkMode 
          ? '1px solid rgba(244, 114, 182, 0.3)'
          : '1px solid rgba(244, 114, 182, 0.1)',
        boxShadow: isDarkMode
          ? '0 4px 20px rgba(0, 0, 0, 0.2)'
          : '0 4px 20px rgba(0, 0, 0, 0.05)',
      }}>
        <CardContent sx={{ p: 3 }}>
          <Typography 
            variant="h6" 
            sx={{ 
              mb: 2,
              fontWeight: 600,
              color: isDarkMode ? '#FFFFFF' : '#333333',
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            }}
          >
            Smart Reminders Status
          </Typography>
          
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            <Chip
              icon={<CheckIcon />}
              label={preferences.emailNotifications ? 'Email Enabled' : 'Email Disabled'}
              color={preferences.emailNotifications ? 'success' : 'default'}
              variant={preferences.emailNotifications ? 'filled' : 'outlined'}
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                fontWeight: 500
              }}
            />
            
            <Chip
              icon={<CheckIcon />}
              label={preferences.pushNotifications && browserNotificationPermission === 'granted' ? 'Push Enabled' : 'Push Disabled'}
              color={preferences.pushNotifications && browserNotificationPermission === 'granted' ? 'success' : 'default'}
              variant={preferences.pushNotifications && browserNotificationPermission === 'granted' ? 'filled' : 'outlined'}
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                fontWeight: 500
              }}
            />
            
            <Chip
              icon={<ScheduleIcon />}
              label={`${preferences.reminderTiming}min before`}
              color="primary"
              variant="outlined"
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                fontWeight: 500
              }}
            />
            
            <Chip
              icon={<WarningIcon />}
              label={preferences.conflictAlerts ? 'Conflicts On' : 'Conflicts Off'}
              color={preferences.conflictAlerts ? 'warning' : 'default'}
              variant={preferences.conflictAlerts ? 'filled' : 'outlined'}
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                fontWeight: 500
              }}
            />
          </Box>
        </CardContent>
      </Card>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
      >
        <Alert 
          onClose={handleCloseSnackbar} 
          severity={snackbar.severity}
          sx={{ 
            width: '100%',
            backgroundColor: snackbar.severity === 'success' ? '#065F46' : 
                            snackbar.severity === 'error' ? '#991B1B' : '#1E40AF',
            color: '#FFFFFF',
            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            borderRadius: '10px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
            '.MuiAlert-icon': {
              color: '#FFFFFF'
            }
          }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default NotificationSettings; 