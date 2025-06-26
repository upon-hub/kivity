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

const Settings: React.FC = () => {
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
    setSnackbarMessage(`${darkMode ? 'Light' : 'Dark'} mode enabled`);
    setSnackbarOpen(true);
  };

  const handleNotificationsToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmailNotifications(e.target.checked);
    setSnackbarMessage(`Email notifications ${e.target.checked ? 'enabled' : 'disabled'}`);
    setSnackbarOpen(true);
  };

  const handleCalendarSyncToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCalendarSync(e.target.checked);
    setSnackbarMessage(`Calendar sync ${e.target.checked ? 'enabled' : 'disabled'}`);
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
      <Typography variant="h4" gutterBottom sx={{ mb: 3 }}>
        Settings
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
            Notifications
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
              <Typography variant="body1">Email Notifications</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Receive email notifications about upcoming activities and schedule changes.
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
            Configure Smart Reminders
          </Button>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Set up advanced notification preferences, reminder timing, and conflict alerts.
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
            Appearance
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
              <Typography variant="body1">Dark Mode</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Switch between light and dark theme.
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
                setSnackbarMessage('Light mode enabled');
                setSnackbarOpen(true);
              }
            }}
            startIcon={<LightModeIcon />}
            sx={{ minWidth: '120px' }}
          >
            Light
          </Button>
          
          <Button 
            variant={darkMode ? "contained" : "outlined"}
            onClick={() => {
              if (!darkMode) {
                toggleTheme();
                setSnackbarMessage('Dark mode enabled');
                setSnackbarOpen(true);
              }
            }}
            startIcon={<DarkModeIcon />}
            sx={{ minWidth: '120px' }}
          >
            Dark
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
            Calendar Integration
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
              <Typography variant="body1">Sync with External Calendars</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Synchronize activities with Google Calendar, Apple Calendar, or Outlook.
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
            Premium Features
          </Typography>
          {userProfile?.isPremium && (
            <Chip 
              label="Active" 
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
              ? 'Your Premium Account' 
              : 'Upgrade to Premium'}
          </Typography>
          
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1, mb: 2 }}>
            {userProfile?.isPremium 
              ? 'Thank you for supporting Kivity! You have access to all premium features.' 
              : 'Unlock advanced features to make managing your children\'s activities even easier.'}
          </Typography>
          
          <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle1" gutterBottom>
              Premium Features Include:
            </Typography>
            
            <List dense>
              <ListItem disablePadding>
                <ListItemIcon sx={{ minWidth: 40 }}>
                  <PeopleIcon color="secondary" />
                </ListItemIcon>
                <ListItemText 
                  primary="Co-Parent Coordination" 
                  secondary="Share schedules with other caregivers"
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
                  primary="Calendar Sync" 
                  secondary="Sync with external calendars"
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
              Upgrade to Premium
            </Button>
          ) : (
            <Button 
              variant="outlined" 
              color="primary"
              startIcon={<PeopleIcon />}
              onClick={() => navigate('/children')}
              sx={{ mt: 3 }}
            >
              Manage Co-Parents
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
              Billing & Payments
            </Typography>
          </Box>
          
          <Divider sx={{ mb: 2 }} />
          
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            View your payment history, download invoices, and manage billing information.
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
              Payment History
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
                setSnackbarMessage('Download invoices feature coming soon!');
                setSnackbarOpen(true);
              }}
            >
              Download All Invoices
            </Button>
          </Box>
          
          <Box sx={{ mt: 3, pt: 2, borderTop: `1px solid ${theme.palette.divider}` }}>
            <Typography variant="body2" color="text.secondary">
              <strong>Current Plan:</strong> Premium (One-time payment) • 
              <span style={{ color: theme.palette.success.main }}> Active</span>
            </Typography>
            {userProfile.premiumUpgradeDate && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                <strong>Upgraded:</strong> {new Date(userProfile.premiumUpgradeDate.toDate()).toLocaleDateString('en-NZ', {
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