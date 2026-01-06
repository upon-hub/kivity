import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Box, 
  Grid, 
  Paper, 
  Typography, 
  Card, 
  CardContent, 
  Avatar, 
  Button,
  Alert,
  AlertTitle,
  Badge,
  IconButton,
  Tooltip,
  useTheme,
  useMediaQuery,
  CircularProgress,
  GlobalStyles
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { 
  Dashboard as DashboardIcon,
  Add as AddIcon,
  Warning as WarningIcon,
  Sync as SyncIcon,
  Close as CloseIcon,
  OpenInNew as OpenInNewIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { Child } from '../types/child';
import { 
  getPendingReminders, 
  getUnresolvedConflicts, 
  detectSchedulingConflicts,
  requestNotificationPermission,
  scheduleActivityReminder,
  markReminderAsSent,
  resolveConflict,
  type SmartReminder,
  type ConflictDetection
} from '../services/notificationService';
import { 
  isOnline, 
  setupOfflineListeners,
  syncPendingChanges
} from '../services/offlineService';
import { useDashboardData } from '../hooks/useDashboardData';
import { useActivityFilters } from '../hooks/useActivityFilters';
import { TodayActivities } from '../components/Dashboard/TodayActivities';
import { UpcomingActivities } from '../components/Dashboard/UpcomingActivities';
import { NextActivityCountdown } from '../components/Dashboard/NextActivityCountdown';
import { ActivityStatsCard } from '../components/Dashboard/ActivityStatsCard';
import OnboardingWizard from '../components/OnboardingWizard';

const Dashboard: React.FC = () => {
  const { user, userProfile } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isDarkMode = theme.palette.mode === 'dark';

  // Onboarding state
  const [showOnboarding, setShowOnboarding] = useState(false);

  // Consolidated state
  const [uiState, setUiState] = useState({
    isOffline: !isOnline(),
    snackbar: { open: false, message: '', severity: 'success' as 'success' | 'error' },
    isInitialized: false,
    safariFixApplied: false,
    renderError: null as string | null,
    notificationPermission: typeof window !== 'undefined' && window.Notification ?
      window.Notification.permission : 'default' as NotificationPermission
  });

  // Use optimized data hook
  const { children, activities: firestoreActivities, loading, error } = useDashboardData(user, uiState.isOffline);

  // Check if user needs onboarding (no children and first time)
  useEffect(() => {
    if (!loading && user && children.length === 0 && firestoreActivities.length === 0) {
      const hasCompletedOnboarding = localStorage.getItem(`kivity_onboarding_${user.uid}`);
      if (!hasCompletedOnboarding) {
        // Delay slightly to allow page to render first
        const timer = setTimeout(() => setShowOnboarding(true), 1000);
        return () => clearTimeout(timer);
      }
    }
  }, [loading, user, children.length, firestoreActivities.length]);

  const handleOnboardingComplete = () => {
    if (user) {
      localStorage.setItem(`kivity_onboarding_${user.uid}`, 'true');
    }
    setShowOnboarding(false);
    // Refresh the page to load new data
    window.location.reload();
  };

  // Notification state - separate to avoid unnecessary re-renders
  const [notifications, setNotifications] = useState({
    pendingReminders: [] as SmartReminder[],
    conflicts: [] as ConflictDetection[],
    dismissedConflicts: [] as string[],
    showCoparentCTA: true
  });
  
  // Check if co-parent CTA was dismissed
  useEffect(() => {
    if (user) {
      const dismissed = localStorage.getItem('coparent_cta_dismissed');
      if (dismissed) {
        setNotifications(prev => ({ ...prev, showCoparentCTA: false }));
      }
    }
  }, [user]);

  // Use activity filters hook
  const { uiActivities, getTodayActivities, getUpcomingActivities, getActivityStats } = useActivityFilters(firestoreActivities, children);

  // Get filtered activities
  const todayActivities = getTodayActivities(uiActivities);
  const upcomingActivities = getUpcomingActivities(uiActivities);
  const activityStats = getActivityStats(firestoreActivities, children);

  // Optimized Safari/mobile detection (run once)
  useEffect(() => {
    const isMobileOrSafari = /iPad|iPhone|iPod|Safari/i.test(navigator.userAgent) && 
      !/Chrome|Android/i.test(navigator.userAgent);
    
    // Apply minimal CSS fixes if needed (only once, not on every render)
    if (isMobileOrSafari && !document.getElementById('safari-fixes')) {
      const style = document.createElement('style');
      style.id = 'safari-fixes';
      style.textContent = `
        body { -webkit-text-size-adjust: 100%; -webkit-tap-highlight-color: transparent; }
        .dashboard-container { -webkit-transform: translateZ(0); }
      `;
      document.head.appendChild(style);
      setUiState(prev => ({ ...prev, safariFixApplied: true }));
    }
    
    // Mark as initialized immediately
    setUiState(prev => ({ ...prev, isInitialized: true }));
  }, []);

  // Setup offline listeners
  useEffect(() => {
    const cleanup = setupOfflineListeners(
      () => {
        setUiState(prev => ({ ...prev, isOffline: false }));
        // Sync pending changes when back online
        syncPendingChanges(async (changes) => {
          // Implement actual sync logic here
        }).catch(() => {});
      },
      () => {
        setUiState(prev => ({ ...prev, isOffline: true }));
      }
    );

    return cleanup;
  }, []);

  // Load notifications and conflicts
  useEffect(() => {
    const loadNotifications = async () => {
      if (!user) return;
      
      try {
        const [pendingReminders, conflicts] = await Promise.all([
          getPendingReminders(user.uid),
          getUnresolvedConflicts(user.uid)
        ]);
        
        setNotifications(prev => ({
          ...prev,
          pendingReminders,
          conflicts: conflicts.filter(c => c.id && !prev.dismissedConflicts.includes(c.id))
        }));
      } catch (error) {
        console.error('Error loading notifications:', error);
      }
    };

    loadNotifications();
  }, [user, uiActivities]);

  // Request notification permission on first load
  useEffect(() => {
    if (uiState.notificationPermission === 'default') {
      requestNotificationPermission().then(permission => {
        setUiState(prev => ({ ...prev, notificationPermission: permission ? 'granted' : 'denied' as NotificationPermission }));
      });
    }
  }, [uiState.notificationPermission]);

  const handleDismissConflict = (conflictId: string) => {
    setNotifications(prev => ({
      ...prev,
      dismissedConflicts: [...prev.dismissedConflicts, conflictId],
      conflicts: prev.conflicts.filter(c => c.id !== conflictId)
    }));
  };

  const handleResolveConflict = async (conflictId: string) => {
    try {
      await resolveConflict(conflictId, 'Resolved by user');
      setNotifications(prev => ({
        ...prev,
        conflicts: prev.conflicts.filter(c => c.id !== conflictId)
      }));
    } catch (error) {
      console.error('Error resolving conflict:', error);
    }
  };

  if (loading && !uiState.isInitialized) {
    return (
      <Box 
        sx={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          minHeight: '60vh' 
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (error && !uiActivities.length && !children.length) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">
          <AlertTitle>{t('error.loadingDashboard')}</AlertTitle>
          {error}
        </Alert>
      </Box>
    );
  }

  return (
    <>
      <GlobalStyles 
        styles={{
          '@keyframes pulse': {
            '0%': {
              opacity: 1,
            },
            '50%': {
              opacity: 0.5,
            },
            '100%': {
              opacity: 1,
            },
          },
        }}
      />
      <Box 
        className="dashboard-container" 
        sx={{ 
          p: { xs: 2, sm: 3 }, 
          maxWidth: '1200px', 
          mx: 'auto',
          minHeight: 'calc(100vh - 120px)' 
        }}
      >
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <DashboardIcon sx={{ fontSize: 32, color: 'primary.main' }} />
          <Typography
            variant={isMobile ? "h5" : "h4"}
            sx={{
              fontWeight: 800,
              fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
              background: isDarkMode
                ? 'linear-gradient(135deg, #ffffff 0%, #e0e0e0 50%, #ffffff 100%)'
                : 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 50%, #EC4899 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              letterSpacing: '-0.02em',
            }}
          >
            {t('dashboard.welcome')}
          </Typography>
        </Box>
        <Tooltip title="Open Dashboard in New Window">
          <IconButton
            onClick={() => {
              const newWindow = window.open('/dashboard', '_blank', 'width=1200,height=800,scrollbars=yes,resizable=yes');
              if (newWindow) {
                newWindow.focus();
              }
            }}
            sx={{
              color: 'primary.main',
              '&:hover': {
                backgroundColor: alpha(theme.palette.primary.main, 0.1),
              }
            }}
          >
            <OpenInNewIcon />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Co-Parenting CTA Banner */}
      {userProfile && !userProfile.isPremium && notifications.showCoparentCTA && (
        <Alert 
          severity="info" 
          sx={{ 
            mb: 3, 
            borderRadius: '12px',
            bgcolor: alpha('#8B5CF6', 0.1),
            border: `1px solid ${alpha('#8B5CF6', 0.3)}`,
            '& .MuiAlert-icon': {
              color: '#8B5CF6'
            }
          }}
          action={
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <Button
                size="small"
                variant="contained"
                onClick={() => navigate('/co-parent-management')}
                sx={{
                  bgcolor: '#8B5CF6',
                  '&:hover': { bgcolor: '#7C3AED' }
                }}
              >
                Learn More
              </Button>
              <IconButton
                size="small"
                onClick={() => {
                  localStorage.setItem('coparent_cta_dismissed', 'true');
                  setNotifications(prev => ({ ...prev, showCoparentCTA: false }));
                }}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </Box>
          }
        >
          <AlertTitle sx={{ fontWeight: 600, color: '#8B5CF6' }}>
            Unlock Co-Parent Coordination
          </AlertTitle>
          Real-time schedule sync between households. Both parents see changes instantly. No hardware required - access anywhere on any device.
        </Alert>
      )}

      {/* Conflicts Alert */}
      {notifications.conflicts.length > 0 && (
        <Alert 
          severity="warning" 
          sx={{ mb: 3, borderRadius: '12px' }}
          action={
            <IconButton
              size="small"
              onClick={() => setNotifications(prev => ({ ...prev, conflicts: [] }))}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          }
        >
          <AlertTitle>{t('dashboard.schedulingConflicts')}</AlertTitle>
          {notifications.conflicts.length} scheduling conflict(s) detected.
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Grid container spacing={3}>
          {/* Children Summary */}
          <Grid item xs={12}>
            <Paper
              elevation={0}
              sx={{
                p: 3,
                borderRadius: '16px',
                background: isDarkMode
                  ? 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)'
                  : 'linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%)',
                border: `1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)'}`,
                backdropFilter: 'blur(20px)',
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1 }}>
                  👨‍👩‍👧‍👦 {t('dashboard.children')}
                </Typography>
                <Button
                  component={Link}
                  to="/children"
                  variant="outlined"
                  startIcon={<AddIcon />}
                  sx={{ textTransform: 'none', borderRadius: '8px' }}
                >
                  {t('dashboard.addChild')}
                </Button>
              </Box>
              
              {children.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 3 }}>
                  <Typography 
                    sx={{ 
                      color: isDarkMode ? '#9CA3AF' : '#666666',
                      mb: 2,
                    }}
                  >
                    {t('dashboard.noChildren')}
                  </Typography>
                  <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    component={Link}
                    to="/children"
                    sx={{
                      background: 'linear-gradient(45deg, #F472B6 30%, #A855F7 90%)',
                      borderRadius: '12px',
                      fontWeight: 500,
                      textTransform: 'none',
                      boxShadow: '0 4px 12px rgba(244, 114, 182, 0.3)',
                      '&:hover': {
                        boxShadow: '0 6px 16px rgba(244, 114, 182, 0.45)',
                      }
                    }}
                  >
                    {t('dashboard.addChild')}
                  </Button>
                </Box>
              ) : (
                <Grid container spacing={2}>
                  {children.slice(0, 4).map((child) => (
                    <Grid item xs={12} sm={6} key={child.id}>
                      <Card sx={{ 
                        borderRadius: '12px',
                        background: isDarkMode 
                          ? 'linear-gradient(to bottom, #121212, #121212)'
                          : 'linear-gradient(to bottom, rgba(255, 255, 255, 0.6), rgba(248, 249, 250, 0.6))',
                        boxShadow: isDarkMode
                          ? `0 4px 12px rgba(0, 0, 0, 0.2), 0 0 0 1px rgba(255, 255, 255, 0.05), 0 0 0 2px ${alpha(child.colorCode || '#F472B6', 0.2)}`
                          : `0 4px 12px rgba(0, 0, 0, 0.05), 0 0 0 1px rgba(0, 0, 0, 0.02), 0 0 0 2px ${alpha(child.colorCode || '#F472B6', 0.1)}`,
                        backdropFilter: 'blur(10px)',
                        transition: 'all 0.2s ease',
                        '&:hover': {
                          transform: 'translateY(-2px)',
                          boxShadow: isDarkMode
                            ? `0 6px 16px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(255, 255, 255, 0.07), 0 0 0 2px ${alpha(child.colorCode || '#F472B6', 0.25)}`
                            : `0 6px 16px rgba(0, 0, 0, 0.07), 0 0 0 1px rgba(0, 0, 0, 0.03), 0 0 0 2px ${alpha(child.colorCode || '#F472B6', 0.15)}`,
                        }
                      }}>
                        <CardContent sx={{ p: 2 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                            <Avatar 
                              sx={{ 
                                bgcolor: child.colorCode || '#F472B6',
                                width: 42,
                                height: 42,
                                fontSize: '1.2rem',
                                fontWeight: 'bold',
                              }}
                            >
                              {child.name.charAt(0).toUpperCase()}
                            </Avatar>
                            <Box>
                              <Typography 
                                variant="subtitle1" 
                                sx={{ 
                                  fontWeight: 'bold',
                                  color: isDarkMode ? '#FFFFFF' : '#333333',
                                }}
                              >
                                {child.name}
                              </Typography>
                              <Typography 
                                variant="body2" 
                                sx={{ 
                                  color: isDarkMode ? '#9CA3AF' : '#666666',
                                }}
                              >
                                {child.gender && child.age ? `${child.gender.charAt(0).toUpperCase() + child.gender.slice(1)}, ${child.age} years` : ''}
                              </Typography>
                            </Box>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              )}
            </Paper>
          </Grid>

          {/* Weekly Statistics */}
          <Grid item xs={12}>
            <ActivityStatsCard
              stats={activityStats}
              t={t}
            />
          </Grid>

          {/* What's Next? Countdown Timer */}
          <Grid item xs={12}>
            <NextActivityCountdown
              activities={uiActivities}
              children={children}
            />
          </Grid>

          {/* Today's Activities */}
          <Grid item xs={12} md={6}>
            <TodayActivities
              activities={todayActivities}
              loading={loading}
              t={t}
            />
          </Grid>

          {/* Upcoming Activities */}
          <Grid item xs={12} md={6}>
            <UpcomingActivities
              activities={upcomingActivities}
              loading={loading}
              t={t}
            />
          </Grid>
        </Grid>
      )}
    </Box>

    {/* Onboarding Wizard for new users */}
    <OnboardingWizard
      open={showOnboarding}
      onClose={() => setShowOnboarding(false)}
      onComplete={handleOnboardingComplete}
    />
    </>
  );
};

export default Dashboard;