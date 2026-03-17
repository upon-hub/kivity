import React, { useEffect } from 'react';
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
  Chip,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  IconButton,
  CircularProgress,
  Tooltip
} from '@mui/material';
import {
  DarkMode as DarkModeIcon,
  LightMode as LightModeIcon,
  Notifications as NotificationsIcon,
  CalendarMonth as CalendarIcon,
  People as PeopleIcon,
  Star as StarIcon,
  Close as CloseIcon,
  Receipt as ReceiptIcon,
  CreditCard as CreditCardIcon
} from '@mui/icons-material';
import { useThemeContext } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { hasFamilyAccess, hasFamilyPlusAccess, tierLabel } from '../utils/tierUtils';
import {
  getNotificationPreferences,
  updateNotificationPreferences
} from '../services/notificationService';

const Settings: React.FC = () => {
  const { t } = useLanguage();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { darkMode, toggleTheme } = useThemeContext();
  const { user, userProfile } = useAuth();
  const navigate = useNavigate();

  const [emailNotifications, setEmailNotifications] = React.useState(true);
  const [calendarSync] = React.useState(false);
  const [notifLoading, setNotifLoading] = React.useState(false);
  const [snackbarOpen, setSnackbarOpen] = React.useState(false);
  const [snackbarMessage, setSnackbarMessage] = React.useState('');
  const [snackbarSeverity, setSnackbarSeverity] = React.useState<'success' | 'error'>('success');

  useEffect(() => {
    if (!user?.uid) return;
    getNotificationPreferences(user.uid)
      .then((prefs) => {
        setEmailNotifications(prefs.emailNotifications);
      })
      .catch((error) => {
        console.error('Failed to load notification preferences', error);
      });
  }, [user?.uid]);

  const handleThemeToggle = () => {
    toggleTheme();
    setSnackbarMessage(darkMode ? t('settings.lightModeEnabled') : t('settings.darkModeEnabled'));
    setSnackbarSeverity('success');
    setSnackbarOpen(true);
  };

  const handleNotificationsToggle = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const checked = e.target.checked;
    setEmailNotifications(checked);
    setNotifLoading(true);
    try {
      await updateNotificationPreferences(user!.uid, { emailNotifications: checked });
      setSnackbarMessage(checked ? t('settings.emailNotificationsEnabled') : t('settings.emailNotificationsDisabled'));
      setSnackbarSeverity('success');
      setSnackbarOpen(true);
    } catch (error) {
      setSnackbarMessage('Failed to save notification preference');
      setSnackbarSeverity('error');
      setSnackbarOpen(true);
    } finally {
      setNotifLoading(false);
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbarOpen(false);
  };

  return (
    <Box sx={{
      p: 0,
      maxWidth: '1200px',
      mx: 'auto',
      minHeight: '100vh',
      color: theme.palette.mode === 'dark' ? '#EAEAEA' : '#333333',
    }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <Typography
          variant="h6"
          sx={{
            fontWeight: 700,
            fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
            background: theme.palette.mode === 'dark'
              ? 'linear-gradient(135deg, #ffffff 0%, #e0e0e0 50%, #ffffff 100%)'
              : 'linear-gradient(135deg, #06B6D4 0%, #3B82F6 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}
        >
          {t('settings.title')}
        </Typography>
      </Box>

      <Paper
        sx={{
          p: 3,
          mb: 3,
          transition: 'all 0.3s ease-in-out',
          boxShadow: theme.shadows[2],
          '&:hover': {
            boxShadow: theme.shadows[4]
          },
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <Box sx={{
          display: 'flex',
          alignItems: 'center',
          mb: 2
        }}>
          <NotificationsIcon sx={{ mr: 1, color: theme.palette.primary.main }} />
          <Typography variant="h6">
            {t('settings.notifications')}
          </Typography>
        </Box>

        <Divider sx={{ mb: 2 }} />

        <FormControlLabel
          control={
            <Switch
              checked={emailNotifications}
              onChange={handleNotificationsToggle}
              color="primary"
              disabled={notifLoading}
            />
          }
          label={
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
              <Box>
                <Typography variant="body1">{t('settings.emailNotifications')}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  {t('settings.emailNotificationsDesc')}
                </Typography>
              </Box>
              {notifLoading && (
                <CircularProgress size={16} sx={{ mt: 0.5, flexShrink: 0 }} />
              )}
            </Box>
          }
          sx={{
            display: 'flex',
            alignItems: 'flex-start',
            '.MuiFormControlLabel-label': {
              mt: 0.5
            }
          }}
        />

        <Box sx={{ mt: 3, pt: 2, borderTop: `1px solid ${theme.palette.divider}` }}>
          <Button
            component={Link}
            to="/notification-settings"
            variant="contained"
            startIcon={<NotificationsIcon />}
            sx={{
              background: 'linear-gradient(45deg, #06B6D4 30%, #3B82F6 90%)',
              borderRadius: '12px',
              fontWeight: 500,
              textTransform: 'none',
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
              boxShadow: '0 4px 12px rgba(6, 182, 212, 0.3)',
              '&:hover': {
                boxShadow: '0 6px 16px rgba(6, 182, 212, 0.45)',
              }
            }}
          >
            {t('settings.configureSmartReminders')}
          </Button>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {t('settings.configureSmartRemindersDesc')}
          </Typography>
        </Box>
      </Paper>

      <Paper
        sx={{
          p: 3,
          mb: 3,
          transition: 'all 0.3s ease-in-out',
          boxShadow: theme.shadows[2],
          '&:hover': {
            boxShadow: theme.shadows[4]
          },
          position: 'relative',
          overflow: 'hidden',
          backgroundColor: darkMode
            ? alpha(theme.palette.primary.main, 0.1)
            : alpha(theme.palette.primary.main, 0.05)
        }}
      >
        <Box sx={{
          display: 'flex',
          alignItems: 'center',
          mb: 2
        }}>
          {darkMode
            ? <DarkModeIcon sx={{ mr: 1, color: theme.palette.primary.main }} />
            : <LightModeIcon sx={{ mr: 1, color: theme.palette.primary.main }} />
          }
          <Typography variant="h6">
            {t('settings.appearance')}
          </Typography>
        </Box>

        <Divider sx={{ mb: 2 }} />

        <FormControlLabel
          control={
            <Switch
              checked={darkMode}
              onChange={handleThemeToggle}
              color="primary"
            />
          }
          label={
            <Box>
              <Typography variant="body1">{t('settings.darkMode')}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {t('settings.darkModeDesc')}
              </Typography>
            </Box>
          }
          sx={{
            display: 'flex',
            alignItems: 'flex-start',
            '.MuiFormControlLabel-label': {
              mt: 0.5
            }
          }}
        />

        <Box sx={{ mt: 3, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Button
            variant={!darkMode ? "contained" : "outlined"}
            onClick={() => {
              if (darkMode) {
                toggleTheme();
                setSnackbarMessage(t('settings.lightModeEnabled'));
                setSnackbarSeverity('success');
                setSnackbarOpen(true);
              }
            }}
            startIcon={<LightModeIcon />}
            sx={{ minWidth: '120px' }}
          >
            {t('settings.light')}
          </Button>

          <Button
            variant={darkMode ? "contained" : "outlined"}
            onClick={() => {
              if (!darkMode) {
                toggleTheme();
                setSnackbarMessage(t('settings.darkModeEnabled'));
                setSnackbarSeverity('success');
                setSnackbarOpen(true);
              }
            }}
            startIcon={<DarkModeIcon />}
            sx={{ minWidth: '120px' }}
          >
            {t('settings.dark')}
          </Button>
        </Box>
      </Paper>

      <Paper
        sx={{
          p: 3,
          transition: 'all 0.3s ease-in-out',
          boxShadow: theme.shadows[2],
          '&:hover': {
            boxShadow: theme.shadows[4]
          },
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <Box sx={{
          display: 'flex',
          alignItems: 'center',
          mb: 2
        }}>
          <CalendarIcon sx={{ mr: 1, color: theme.palette.primary.main }} />
          <Typography variant="h6">
            {t('settings.calendarIntegration')}
          </Typography>
        </Box>

        <Divider sx={{ mb: 2 }} />

        <FormControlLabel
          control={
            <Tooltip title="External calendar sync coming soon">
              <span>
                <Switch
                  checked={calendarSync}
                  color="primary"
                  disabled
                />
              </span>
            </Tooltip>
          }
          label={
            <Box>
              <Typography variant="body1">{t('settings.syncExternalCalendars')}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {t('settings.syncExternalCalendarsDesc')}
              </Typography>
            </Box>
          }
          sx={{
            display: 'flex',
            alignItems: 'flex-start',
            '.MuiFormControlLabel-label': {
              mt: 0.5
            }
          }}
        />
      </Paper>

      <Box sx={{ mb: 5 }} />

      <Paper
        sx={{
          p: 3,
          transition: 'all 0.3s ease-in-out',
          boxShadow: theme.shadows[2],
          '&:hover': { boxShadow: theme.shadows[4] },
          position: 'relative',
          overflow: 'hidden',
          backgroundColor: hasFamilyAccess(userProfile?.tier, userProfile?.isPremium)
            ? alpha(theme.palette.success.main, 0.1)
            : alpha(theme.palette.secondary.main, 0.05),
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <StarIcon sx={{ mr: 1, color: hasFamilyAccess(userProfile?.tier, userProfile?.isPremium) ? theme.palette.success.main : theme.palette.secondary.main }} />
          <Typography variant="h6">{t('settings.premiumFeatures')}</Typography>
          <Chip
            label={tierLabel(userProfile?.tier, userProfile?.isPremium)}
            color={hasFamilyAccess(userProfile?.tier, userProfile?.isPremium) ? 'success' : 'default'}
            size="small"
            sx={{ ml: 2 }}
          />
        </Box>

        <Divider sx={{ mb: 2 }} />

        <Box>
          {hasFamilyPlusAccess(userProfile?.tier, userProfile?.isPremium) ? (
            <>
              <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
                Family+ — Full Access
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1, mb: 2 }}>
                You have lifetime access to all Kivity features including Chores, Messages, Grocery, unlimited children and co-parent coordination.
              </Typography>
              <Button
                variant="outlined"
                color="primary"
                startIcon={<PeopleIcon />}
                onClick={() => navigate('/co-parent-management')}
                sx={{ mt: 1 }}
              >
                Manage Co-Parents
              </Button>
            </>
          ) : hasFamilyAccess(userProfile?.tier, userProfile?.isPremium) ? (
            <>
              <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
                Family Plan — Active
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1, mb: 2 }}>
                You have unlimited children, co-parent coordination, and shared activity management.
                {userProfile?.nextBillingDate && (
                  <> Next billing: <strong>{new Date(userProfile.nextBillingDate).toLocaleDateString()}</strong>.</>
                )}
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mt: 2 }}>
                <Button
                  variant="outlined"
                  color="primary"
                  startIcon={<PeopleIcon />}
                  onClick={() => navigate('/co-parent-management')}
                >
                  Manage Co-Parents
                </Button>
                <Button
                  variant="contained"
                  color="secondary"
                  startIcon={<StarIcon />}
                  onClick={() => navigate('/premium-upgrade')}
                >
                  Upgrade to Family+
                </Button>
              </Box>
            </>
          ) : (
            <>
              <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
                {t('settings.upgradeToPremium')}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1, mb: 2 }}>
                {t('settings.premiumUnlockDesc')}
              </Typography>
              <Button
                variant="contained"
                color="secondary"
                fullWidth
                startIcon={<StarIcon />}
                onClick={() => navigate('/premium-upgrade')}
                sx={{ mt: 3 }}
              >
                View Plans
              </Button>
            </>
          )}
        </Box>
      </Paper>

      {/* Billing & Payment History Section */}
      {hasFamilyAccess(userProfile?.tier, userProfile?.isPremium) && (
        <Paper
          sx={{
            p: 3,
            mt: 3,
            transition: 'all 0.3s ease-in-out',
            boxShadow: theme.shadows[2],
            '&:hover': {
              boxShadow: theme.shadows[4]
            },
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          <Box sx={{
            display: 'flex',
            alignItems: 'center',
            mb: 2
          }}>
            <CreditCardIcon sx={{ mr: 1, color: theme.palette.primary.main }} />
            <Typography variant="h6">
              {t('settings.billingPayments')}
            </Typography>
          </Box>

          <Divider sx={{ mb: 2 }} />

          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            {t('settings.billingPaymentsDesc')}
          </Typography>

          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <Button
              component={Link}
              to="/payment-history"
              variant="contained"
              startIcon={<ReceiptIcon />}
              sx={{
                background: 'linear-gradient(45deg, #2196F3 30%, #1976D2 90%)',
                borderRadius: '12px',
                fontWeight: 500,
                textTransform: 'none',
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                boxShadow: '0 4px 12px rgba(33, 150, 243, 0.3)',
                '&:hover': {
                  boxShadow: '0 6px 16px rgba(33, 150, 243, 0.45)',
                }
              }}
            >
              {t('settings.paymentHistory')}
            </Button>

            <Tooltip title="Invoice downloads coming soon">
              <span>
                <Button
                  variant="outlined"
                  startIcon={<ReceiptIcon />}
                  disabled
                  sx={{
                    borderRadius: '12px',
                    borderColor: theme.palette.divider,
                    color: 'text.secondary',
                  }}
                >
                  {t('settings.downloadAllInvoices')}
                </Button>
              </span>
            </Tooltip>
          </Box>

          <Box sx={{ mt: 3, pt: 2, borderTop: `1px solid ${theme.palette.divider}` }}>
            <Typography variant="body2" color="text.secondary">
              <strong>{t('settings.currentPlan')}:</strong> {t('settings.premiumOneTime')} •
              <span style={{ color: theme.palette.success.main }}> {t('settings.active')}</span>
            </Typography>
            {userProfile?.premiumUpgradeDate && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                <strong>{t('settings.upgraded')}:</strong> {new Date(
                  typeof userProfile.premiumUpgradeDate?.toDate === 'function'
                    ? userProfile.premiumUpgradeDate.toDate()
                    : userProfile.premiumUpgradeDate
                ).toLocaleDateString('en-NZ', { year: 'numeric', month: 'long', day: 'numeric' })}
              </Typography>
            )}
          </Box>
        </Paper>
      )}

      <Snackbar
        open={snackbarOpen}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={snackbarSeverity}
          variant="filled"
          sx={{ width: '100%' }}
          action={
            <IconButton size="small" color="inherit" onClick={handleCloseSnackbar}>
              <CloseIcon fontSize="small" />
            </IconButton>
          }
        >
          {snackbarMessage}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Settings;
