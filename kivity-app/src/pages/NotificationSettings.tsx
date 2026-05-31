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
  AlertTitle,
  Stack,
  Grid,
  Tooltip
} from '@mui/material';
import {
  Notifications as NotificationsIcon,
  Email as EmailIcon,
  Schedule as ScheduleIcon,
  Warning as WarningIcon,
  Assessment as ReportIcon,
  CheckCircle as CheckIcon,
  Settings as SettingsIcon,
  ArrowBack as BackIcon,
  CalendarMonth as CalendarIcon,
  PhoneAndroid as MobileIcon,
  Download as DownloadIcon,
  Share as ShareIcon,
  Vibration as VibrationIcon,
  VolumeUp as SoundIcon,
  Badge as BadgeIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../config/supabase';
import {
  getNotificationPreferences,
  updateNotificationPreferences,
  requestNotificationPermission,
  downloadCalendarFile,
  createMobileCalendarShareUrl,
  subscribeToPush,
  type NotificationPreferences,
  type QuietHours
} from '../services/notificationService';
import { testEmailConfiguration } from '../services/emailService';
import QuietHoursConfig from '../components/Notifications/QuietHoursConfig';
import NotificationHistory from '../components/Notifications/NotificationHistory';
import CalendarSyncCard from '../components/Notifications/CalendarSyncCard';
import GoogleSyncCard from '../components/Notifications/GoogleSyncCard';

const NotificationSettings: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isDarkMode = theme.palette.mode === 'dark';
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [preferences, setPreferences] = useState<NotificationPreferences>({
    emailNotifications: true,
    pushNotifications: false,
    reminderTiming: 30,
    conflictAlerts: true,
    weeklyDigest: true,
    mobileCalendarIntegration: true,
    autoDownloadICS: false,
    showCalendarActions: true,
    quietHours: {
      enabled: false,
      startTime: '22:00',
      endTime: '08:00',
      days: []
    },
    notificationSounds: true,
    vibration: true,
    badgeCount: true
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error' | 'info' | 'warning'
  });
  const notificationSupported = typeof window !== 'undefined' && 'Notification' in window;
  const [browserNotificationPermission, setBrowserNotificationPermission] = useState<string>(() => {
    // Safari/iOS compatibility check
    if (typeof window !== 'undefined' && window.Notification && typeof window.Notification === 'function') {
      return window.Notification.permission;
    }
    return 'default';
  });
  const [testingEmail, setTestingEmail] = useState(false);
  const [testingPush, setTestingPush] = useState(false);
  const [isPushSubscribed, setIsPushSubscribed] = useState(false);
  const vapidConfigured = !!import.meta.env.VITE_VAPID_PUBLIC_KEY;
  const pushManagerSupported = typeof window !== 'undefined' && 'PushManager' in window;

  // Load user preferences on mount
  useEffect(() => {
    const loadPreferences = async () => {
      if (!user?.uid) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        console.log('Loading notification preferences for user:', user.uid);

        const userPrefs = await getNotificationPreferences(user.uid);
        console.log('Loaded preferences:', userPrefs);

        setPreferences(userPrefs);
      } catch (error) {
        console.error('Error loading notification preferences:', error);

        // Set default preferences as fallback
        setPreferences({
          emailNotifications: true,
          pushNotifications: false,
          reminderTiming: 30,
          conflictAlerts: true,
          weeklyDigest: true,
          mobileCalendarIntegration: true,
          autoDownloadICS: false,
          showCalendarActions: true,
          quietHours: {
            enabled: false,
            startTime: '22:00',
            endTime: '08:00',
            days: []
          },
          notificationSounds: true,
          vibration: true,
          badgeCount: true
        });

        setSnackbar({
          open: true,
          message: 'Using default notification settings. Some features may be limited.',
          severity: 'warning'
        });
      } finally {
        setLoading(false);
      }
    };

    // Add a small delay to ensure user is fully loaded
    const timeoutId = setTimeout(loadPreferences, 100);

    return () => clearTimeout(timeoutId);
  }, [user?.uid]);

  const handlePreferenceChange = async (key: keyof NotificationPreferences, value: any) => {
    if (!user?.uid) {
      setSnackbar({
        open: true,
        message: 'Please log in to update settings',
        severity: 'error'
      });
      return;
    }

    try {
      setSaving(true);

      // Optimistically update UI
      const updatedPreferences = { ...preferences, [key]: value };
      setPreferences(updatedPreferences);

      // Update in database
      await updateNotificationPreferences(user.uid, { [key]: value });

      setSnackbar({
        open: true,
        message: `${key.charAt(0).toUpperCase() + key.slice(1)} updated successfully`,
        severity: 'success'
      });
    } catch (error) {
      console.error('Error updating preferences:', error);

      // Revert the optimistic update
      setPreferences(prev => ({ ...prev, [key]: typeof value === 'boolean' ? !value : prev[key] }));

      setSnackbar({
        open: true,
        message: `Failed to update ${key}. Please try again.`,
        severity: 'error'
      });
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
        // Subscribe to Web Push (VAPID) after browser permission is granted
        if (user?.uid) {
          subscribeToPush(user.uid).catch(() => {
            // Non-fatal — tab-open notifications still work without VAPID
          });
        }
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

  const handleQuietHoursChange = async (quietHours: QuietHours) => {
    await handlePreferenceChange('quietHours', quietHours);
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
        message: '⚠️ Email service is currently in demo mode. Configure SMTP credentials in your backend environment variables for production email delivery.',
        severity: 'info'
      });
    } finally {
      setTestingEmail(false);
    }
  };

  // Check if push subscription exists in the browser
  useEffect(() => {
    if (!pushManagerSupported || browserNotificationPermission !== 'granted') {
      setIsPushSubscribed(false);
      return;
    }
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => setIsPushSubscribed(!!sub))
      .catch(() => setIsPushSubscribed(false));
  }, [browserNotificationPermission, pushManagerSupported]);

  const handleTestPush = async () => {
    if (!user?.uid) return;
    try {
      setTestingPush(true);
      const { data: { session } } = await supabase.auth.getSession();
      const response = await fetch('/api/push/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify({ userId: user.uid }),
      });
      if (response.ok) {
        setSnackbar({ open: true, message: 'Test notification sent! Check your browser notifications.', severity: 'success' });
      } else {
        const err = await response.json().catch(() => ({}));
        setSnackbar({ open: true, message: err.error || 'Failed to send test notification', severity: 'error' });
      }
    } catch {
      setSnackbar({ open: true, message: 'Failed to send test notification', severity: 'error' });
    } finally {
      setTestingPush(false);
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

        {!notificationSupported && (
          <Alert
            severity="info"
            sx={{
              mb: 2,
              backgroundColor: isDarkMode ? alpha('#06B6D4', 0.15) : alpha('#06B6D4', 0.08),
              color: isDarkMode ? '#FFFFFF' : '#333333',
              border: `1px solid ${isDarkMode ? 'rgba(6, 182, 212, 0.4)' : 'rgba(6, 182, 212, 0.2)'}`,
            }}
          >
            <AlertTitle>Push notifications not supported</AlertTitle>
            Push notifications are not supported in this browser. Install Kivity as a PWA (Add to Home Screen) to enable them.
          </Alert>
        )}

        {notificationSupported && browserNotificationPermission === 'denied' && (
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
            Notifications have been denied. To re-enable, go to your browser Settings → Site Settings → Notifications.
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
              disabled={saving || !notificationSupported || browserNotificationPermission === 'denied'}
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

        {/* Push status banner */}
        <Box sx={{ mt: 2 }}>
          {!pushManagerSupported ? (
            <Alert severity="info" sx={{ borderRadius: '8px' }}>
              Push notifications are not supported in this browser. Try Chrome or Edge, or install Kivity as a PWA.
            </Alert>
          ) : !vapidConfigured ? (
            <Alert severity="error" sx={{ borderRadius: '8px' }}>
              <AlertTitle>Server setup required</AlertTitle>
              VAPID keys are not configured. See <strong>Settings → Notifications setup guide</strong> to complete the one-time server configuration.
            </Alert>
          ) : browserNotificationPermission === 'granted' && isPushSubscribed ? (
            <Alert severity="success" icon={<CheckIcon />} sx={{ borderRadius: '8px' }}>
              Push notifications are active. You will receive reminders before activities.
            </Alert>
          ) : browserNotificationPermission === 'granted' && !isPushSubscribed ? (
            <Alert severity="warning" sx={{ borderRadius: '8px' }}>
              Permission granted but not yet subscribed. Toggle the switch above to complete setup.
            </Alert>
          ) : null}
        </Box>

        {/* Test push button — only shown when subscription is active */}
        {vapidConfigured && isPushSubscribed && browserNotificationPermission === 'granted' && (
          <Box sx={{ mt: 2, pt: 2, borderTop: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}` }}>
            <Typography variant="body2" sx={{ color: isDarkMode ? '#9CA3AF' : '#666666', mb: 1, fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif' }}>
              Send a test notification to confirm everything is working end-to-end.
            </Typography>
            <Button
              variant="outlined"
              size="small"
              onClick={handleTestPush}
              disabled={testingPush}
              startIcon={testingPush ? <CircularProgress size={16} /> : <NotificationsIcon />}
              sx={{
                textTransform: 'none',
                borderColor: '#10B981',
                color: '#10B981',
                '&:hover': { borderColor: '#059669', backgroundColor: alpha('#10B981', 0.05) },
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
              }}
            >
              {testingPush ? 'Sending...' : 'Send Test Notification'}
            </Button>
          </Box>
        )}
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

      {/* Calendar Sync Feed (ICS) — subscribe in Apple/Google/Android, no app needed */}
      <CalendarSyncCard />

      {/* Google Calendar two-way sync (OAuth) */}
      <GoogleSyncCard />

      {/* Mobile Calendar Integration */}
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
          <MobileIcon sx={{ mr: 1, color: '#06B6D4' }} />
          <Typography
            variant="h6"
            sx={{
              fontWeight: 600,
              color: isDarkMode ? '#FFFFFF' : '#333333',
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            }}
          >
            Mobile Calendar Integration
          </Typography>
        </Box>

        <Divider sx={{ mb: 2, backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' }} />

        <List sx={{ p: 0 }}>
          <ListItem sx={{ px: 0, py: 1 }}>
            <ListItemIcon>
              <CalendarIcon sx={{ color: '#06B6D4' }} />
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
                  Enable Mobile Calendar Features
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
                  Show calendar export and mobile sharing options
                </Typography>
              }
            />
            <Switch
              checked={preferences.mobileCalendarIntegration}
              onChange={(e) => handlePreferenceChange('mobileCalendarIntegration', e.target.checked)}
              color="primary"
              disabled={saving}
            />
          </ListItem>

          {preferences.mobileCalendarIntegration && (
            <>
              <Divider sx={{ backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' }} />

              <ListItem sx={{ px: 0, py: 1 }}>
                <ListItemIcon>
                  <DownloadIcon sx={{ color: '#10B981' }} />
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
                      Auto-Download Calendar Files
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
                      Automatically download .ics files for easy mobile import
                    </Typography>
                  }
                />
                <Switch
                  checked={preferences.autoDownloadICS}
                  onChange={(e) => handlePreferenceChange('autoDownloadICS', e.target.checked)}
                  color="primary"
                  disabled={saving}
                />
              </ListItem>

              <Divider sx={{ backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' }} />

              <ListItem sx={{ px: 0, py: 1 }}>
                <ListItemIcon>
                  <ShareIcon sx={{ color: '#8B5CF6' }} />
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
                      Show Calendar Actions in Notifications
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
                      Include "Add to Calendar" buttons in push notifications
                    </Typography>
                  }
                />
                <Switch
                  checked={preferences.showCalendarActions}
                  onChange={(e) => handlePreferenceChange('showCalendarActions', e.target.checked)}
                  color="primary"
                  disabled={saving}
                />
              </ListItem>
            </>
          )}
        </List>
      </Paper>

      {/* Notification Preferences */}
      <Card sx={{
        borderRadius: '16px',
        background: isDarkMode
          ? alpha('#1E293B', 0.6)
          : alpha('#FFFFFF', 0.9),
        backdropFilter: 'blur(20px)',
        border: `1px solid ${isDarkMode ? alpha('#06B6D4', 0.2) : alpha('#06B6D4', 0.1)}`,
        boxShadow: isDarkMode
          ? '0 8px 32px rgba(0, 0, 0, 0.4)'
          : '0 4px 24px rgba(0, 0, 0, 0.06)',
        mb: 3,
        transition: 'all 0.3s ease',
        '&:hover': {
          boxShadow: isDarkMode
            ? '0 12px 40px rgba(6, 182, 212, 0.2)'
            : '0 8px 32px rgba(6, 182, 212, 0.15)',
          transform: 'translateY(-2px)'
        }
      }}>
        <CardContent sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
            <Box
              sx={{
                p: 1.5,
                borderRadius: '12px',
                background: isDarkMode
                  ? alpha('#3B82F6', 0.2)
                  : alpha('#3B82F6', 0.1),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <SettingsIcon sx={{ color: '#3B82F6', fontSize: '1.5rem' }} />
            </Box>
            <Box>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 600,
                  color: isDarkMode ? '#FFFFFF' : '#1E293B',
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif'
                }}
              >
                Notification Preferences
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  color: isDarkMode ? alpha('#FFFFFF', 0.6) : alpha('#1E293B', 0.6),
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif'
                }}
              >
                Customize notification behavior
              </Typography>
            </Box>
          </Box>

          <Stack spacing={2}>
            <Box sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              p: 2,
              borderRadius: '12px',
              backgroundColor: isDarkMode ? alpha('#FFFFFF', 0.05) : alpha('#000000', 0.02),
              transition: 'all 0.2s ease',
              '&:hover': {
                backgroundColor: isDarkMode ? alpha('#FFFFFF', 0.08) : alpha('#000000', 0.04)
              }
            }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <SoundIcon sx={{ color: '#F59E0B', fontSize: '1.5rem' }} />
                <Box>
                  <Typography
                    variant="body1"
                    sx={{
                      fontWeight: 500,
                      color: isDarkMode ? '#FFFFFF' : '#1E293B',
                      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif'
                    }}
                  >
                    Notification Sounds
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      color: isDarkMode ? alpha('#FFFFFF', 0.6) : alpha('#1E293B', 0.6),
                      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif'
                    }}
                  >
                    Play sound when notifications arrive
                  </Typography>
                </Box>
              </Box>
              <Switch
                checked={preferences.notificationSounds}
                onChange={(e) => handlePreferenceChange('notificationSounds', e.target.checked)}
                color="primary"
                disabled={saving}
              />
            </Box>

            <Box sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              p: 2,
              borderRadius: '12px',
              backgroundColor: isDarkMode ? alpha('#FFFFFF', 0.05) : alpha('#000000', 0.02),
              transition: 'all 0.2s ease',
              '&:hover': {
                backgroundColor: isDarkMode ? alpha('#FFFFFF', 0.08) : alpha('#000000', 0.04)
              }
            }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <VibrationIcon sx={{ color: '#8B5CF6', fontSize: '1.5rem' }} />
                <Box>
                  <Typography
                    variant="body1"
                    sx={{
                      fontWeight: 500,
                      color: isDarkMode ? '#FFFFFF' : '#1E293B',
                      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif'
                    }}
                  >
                    Vibration
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      color: isDarkMode ? alpha('#FFFFFF', 0.6) : alpha('#1E293B', 0.6),
                      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif'
                    }}
                  >
                    Vibrate on mobile notifications
                  </Typography>
                </Box>
              </Box>
              <Switch
                checked={preferences.vibration}
                onChange={(e) => handlePreferenceChange('vibration', e.target.checked)}
                color="primary"
                disabled={saving}
              />
            </Box>

            <Box sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              p: 2,
              borderRadius: '12px',
              backgroundColor: isDarkMode ? alpha('#FFFFFF', 0.05) : alpha('#000000', 0.02),
              transition: 'all 0.2s ease',
              '&:hover': {
                backgroundColor: isDarkMode ? alpha('#FFFFFF', 0.08) : alpha('#000000', 0.04)
              }
            }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <BadgeIcon sx={{ color: '#EF4444', fontSize: '1.5rem' }} />
                <Box>
                  <Typography
                    variant="body1"
                    sx={{
                      fontWeight: 500,
                      color: isDarkMode ? '#FFFFFF' : '#1E293B',
                      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif'
                    }}
                  >
                    Badge Count
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      color: isDarkMode ? alpha('#FFFFFF', 0.6) : alpha('#1E293B', 0.6),
                      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif'
                    }}
                  >
                    Show unread count on app icon
                  </Typography>
                </Box>
              </Box>
              <Switch
                checked={preferences.badgeCount}
                onChange={(e) => handlePreferenceChange('badgeCount', e.target.checked)}
                color="primary"
                disabled={saving}
              />
            </Box>
          </Stack>
        </CardContent>
      </Card>

      {/* Quiet Hours */}
      <Box sx={{ mb: 3 }}>
        <QuietHoursConfig
          quietHours={preferences.quietHours}
          onChange={handleQuietHoursChange}
          disabled={saving}
        />
      </Box>

      {/* Notification History */}
      {user?.uid && (
        <Box sx={{ mb: 3 }}>
          <NotificationHistory userId={user.uid} />
        </Box>
      )}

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
              label={preferences.emailNotifications ? t('notification.emailEnabled') : t('notification.emailDisabled')}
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

            <Chip
              icon={<MobileIcon />}
              label={preferences.mobileCalendarIntegration ? 'Mobile Calendar On' : 'Mobile Calendar Off'}
              color={preferences.mobileCalendarIntegration ? 'info' : 'default'}
              variant={preferences.mobileCalendarIntegration ? 'filled' : 'outlined'}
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