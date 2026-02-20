import React from 'react';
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
  IconButton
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

const Settings: React.FC = () => {
  const { t } = useLanguage();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { darkMode, toggleTheme } = useThemeContext();
  const { user, userProfile } = useAuth();
  const navigate = useNavigate();

  // These would be connected to actual state management in a real implementation
  const [emailNotifications, setEmailNotifications] = React.useState(true);
  const [calendarSync, setCalendarSync] = React.useState(false);
  const [snackbarOpen, setSnackbarOpen] = React.useState(false);
  const [snackbarMessage, setSnackbarMessage] = React.useState('');

  const handleThemeToggle = () => {
    toggleTheme();
    setSnackbarMessage(darkMode ? t('settings.lightModeEnabled') : t('settings.darkModeEnabled'));
    setSnackbarOpen(true);
  };

  const handleNotificationsToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmailNotifications(e.target.checked);
    setSnackbarMessage(e.target.checked ? t('settings.emailNotificationsEnabled') : t('settings.emailNotificationsDisabled'));
    setSnackbarOpen(true);
  };

  const handleCalendarSyncToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCalendarSync(e.target.checked);
    setSnackbarMessage(e.target.checked ? t('settings.calendarSyncEnabled') : t('settings.calendarSyncDisabled'));
    setSnackbarOpen(true);
  };

  const handleCloseSnackbar = () => {
    setSnackbarOpen(false);
  };

  const handleUpgradeToPremium = () => {
    // This would connect to your payment processing in the real app
    setSnackbarMessage('Premium upgrade feature coming soon!');
    setSnackbarOpen(true);
  };

  return (
    <Box sx={{
      p: { xs: 2, sm: 3 },
      maxWidth: '800px',
      margin: '0 auto'
    }}>
      <Typography
        variant="h4"
        gutterBottom
        sx={{
          mb: 3,
          fontWeight: 800,
          fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
          background: theme.palette.mode === 'dark'
            ? 'linear-gradient(135deg, #ffffff 0%, #e0e0e0 50%, #ffffff 100%)'
            : 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 50%, #EC4899 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          letterSpacing: '-0.02em',
        }}
      >
        ⚙️ {t('settings.title')}
      </Typography>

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
            />
          }
          label={
            <Box>
              <Typography variant="body1">{t('settings.emailNotifications')}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {t('settings.emailNotificationsDesc')}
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
            <Switch
              checked={calendarSync}
              onChange={handleCalendarSyncToggle}
              color="primary"
            />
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
          '&:hover': {
            boxShadow: theme.shadows[4]
          },
          position: 'relative',
          overflow: 'hidden',
          backgroundColor: userProfile?.isPremium
            ? alpha(theme.palette.success.main, 0.1)
            : alpha(theme.palette.secondary.main, 0.05)
        }}
      >
        <Box sx={{
          display: 'flex',
          alignItems: 'center',
          mb: 2
        }}>
          <StarIcon sx={{ mr: 1, color: userProfile?.isPremium ? theme.palette.success.main : theme.palette.secondary.main }} />
          <Typography variant="h6">
            {t('settings.premiumFeatures')}
          </Typography>
          {userProfile?.isPremium && (
            <Chip
              label={t('settings.active')}
              color="success"
              size="small"
              sx={{ ml: 2 }}
            />
          )}
        </Box>

        <Divider sx={{ mb: 2 }} />

        <Box>
          <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
            {userProfile?.isPremium
              ? t('settings.yourPremiumAccount')
              : t('settings.upgradeToPremium')}
          </Typography>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 1, mb: 2 }}>
            {userProfile?.isPremium
              ? t('settings.premiumThankYou')
              : t('settings.premiumUnlockDesc')}
          </Typography>

          <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle1" gutterBottom>
              {t('settings.premiumFeaturesInclude')}
            </Typography>

            <List dense>
              <ListItem disablePadding>
                <ListItemIcon sx={{ minWidth: 40 }}>
                  <PeopleIcon color="secondary" />
                </ListItemIcon>
                <ListItemText
                  primary={t('settings.coParentCoordination')}
                  secondary={t('settings.coParentCoordinationDesc')}
                  sx={{
                    '& .MuiListItemText-primary': {
                      fontWeight: 'medium',
                    }
                  }}
                />
              </ListItem>

              <ListItem disablePadding>
                <ListItemIcon sx={{ minWidth: 40 }}>
                  <CalendarIcon color="secondary" />
                </ListItemIcon>
                <ListItemText
                  primary={t('settings.calendarSync')}
                  secondary={t('settings.calendarSyncDesc')}
                  sx={{
                    '& .MuiListItemText-primary': {
                      fontWeight: 'medium',
                    }
                  }}
                />
              </ListItem>
            </List>
          </Box>

          {!userProfile?.isPremium ? (
            <Button
              variant="contained"
              color="secondary"
              fullWidth
              startIcon={<StarIcon />}
              onClick={() => navigate('/premium-upgrade')}
              sx={{ mt: 3 }}
            >
              {t('settings.upgradeToPremium')}
            </Button>
          ) : (
            <Button
              variant="outlined"
              color="primary"
              startIcon={<PeopleIcon />}
              onClick={() => navigate('/children')}
              sx={{ mt: 3 }}
            >
              {t('settings.manageCoParents')}
            </Button>
          )}
        </Box>
      </Paper>

      {/* Billing & Payment History Section */}
      {userProfile?.isPremium && (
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

            <Button
              variant="outlined"
              startIcon={<ReceiptIcon />}
              sx={{
                borderRadius: '12px',
                borderColor: theme.palette.divider,
                color: 'text.secondary',
                '&:hover': {
                  borderColor: theme.palette.primary.main,
                  color: 'primary.main'
                }
              }}
              onClick={() => {
                setSnackbarMessage(t('settings.downloadInvoicesComingSoon'));
                setSnackbarOpen(true);
              }}
            >
              {t('settings.downloadAllInvoices')}
            </Button>
          </Box>

          <Box sx={{ mt: 3, pt: 2, borderTop: `1px solid ${theme.palette.divider}` }}>
            <Typography variant="body2" color="text.secondary">
              <strong>{t('settings.currentPlan')}:</strong> {t('settings.premiumOneTime')} •
              <span style={{ color: theme.palette.success.main }}> {t('settings.active')}</span>
            </Typography>
            {userProfile.premiumUpgradeDate && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                <strong>{t('settings.upgraded')}:</strong> {new Date(userProfile.premiumUpgradeDate.toDate()).toLocaleDateString('en-NZ', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </Typography>
            )}
          </Box>
        </Paper>
      )}

      <Snackbar
        open={snackbarOpen}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        message={snackbarMessage}
        action={
          <IconButton size="small" color="inherit" onClick={handleCloseSnackbar}>
            <CloseIcon fontSize="small" />
          </IconButton>
        }
      />
    </Box>
  );
};

export default Settings; 