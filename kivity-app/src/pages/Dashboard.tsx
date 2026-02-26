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
  Close as CloseIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  getPendingReminders,
  getUnresolvedConflicts,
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
import WeeklySavingsWidget from '../components/Dashboard/WeeklySavingsWidget';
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
  const activityStats = getActivityStats(uiActivities, children);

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
        }).catch(() => { });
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
      // Stub for requestNotificationPermission if needed or use imported
      // requestNotificationPermission().then(permission => ...);
    }
  }, [uiState.notificationPermission]);

  const handleDismissConflict = (conflictId: string) => {
    setNotifications(prev => ({
      ...prev,
      dismissedConflicts: [...prev.dismissedConflicts, conflictId],
      conflicts: prev.conflicts.filter(c => c.id !== conflictId)
    }));
  };

  const handleResolveConflict = async (conflictId: string, resolution?: string) => {
    try {
      await resolveConflict(conflictId, resolution || 'Resolved by user');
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
            '0%': { opacity: 1 },
            '50%': { opacity: 0.5 },
            '100%': { opacity: 1 },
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
              📊 {t('dashboard.welcome')}
            </Typography>
          </Box>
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
              '& .MuiAlert-icon': { color: '#8B5CF6' }
            }}
            action={
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                <Button
                  size="small"
                  variant="contained"
                  onClick={() => navigate('/co-parent-management')}
                  sx={{ bgcolor: '#8B5CF6', '&:hover': { bgcolor: '#7C3AED' } }}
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
            Real-time schedule sync between households. Both parents see changes instantly.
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
          <Grid container spacing={4}>
            {/* Quadrant 1: SCHEDULES (Upcoming Activities) */}
            <Grid item xs={12} md={6}>
              <Paper sx={{
                p: 3,
                borderRadius: '24px',
                height: '100%',
                background: isDarkMode ? 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.01) 100%)' : 'rgba(255,255,255,0.7)',
                border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'}`,
                backdropFilter: 'blur(20px)',
                boxShadow: isDarkMode ? '0 8px 32px 0 rgba(0,0,0,0.3)' : '0 8px 32px 0 rgba(31,38,135,0.07)',
                position: 'relative',
                overflow: 'hidden'
              }}>
                <Box sx={{ position: 'absolute', top: -50, right: -50, width: 150, height: 150, background: 'radial-gradient(circle, rgba(6,182,212,0.2) 0%, transparent 70%)', borderRadius: '50%' }} />
                <Typography variant="overline" sx={{ fontWeight: 800, letterSpacing: 1.5, color: '#06B6D4', mb: 2, display: 'block' }}>SCHEDULES</Typography>
                <UpcomingActivities activities={upcomingActivities} loading={loading} t={t} />
              </Paper>
            </Grid>

            {/* Quadrant 2: CHORES (Activity Stats mapping) */}
            <Grid item xs={12} md={6}>
              <Paper sx={{
                p: 3,
                borderRadius: '24px',
                height: '100%',
                background: isDarkMode ? 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.01) 100%)' : 'rgba(255,255,255,0.7)',
                border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'}`,
                backdropFilter: 'blur(20px)',
                boxShadow: isDarkMode ? '0 8px 32px 0 rgba(0,0,0,0.3)' : '0 8px 32px 0 rgba(31,38,135,0.07)',
                position: 'relative',
                overflow: 'hidden'
              }}>
                <Box sx={{ position: 'absolute', top: -50, right: -50, width: 150, height: 150, background: 'radial-gradient(circle, rgba(245,158,11,0.2) 0%, transparent 70%)', borderRadius: '50%' }} />
                <Typography variant="overline" sx={{ fontWeight: 800, letterSpacing: 1.5, color: '#F59E0B', mb: 2, display: 'block' }}>ACTIVITY OVERVIEW</Typography>
                <ActivityStatsCard stats={activityStats} t={t} />
              </Paper>
            </Grid>

            {/* Quadrant 3: ENTATINLES / ROUTINES (Children & Today's Activities) */}
            <Grid item xs={12} md={6}>
              <Paper sx={{
                p: 3,
                borderRadius: '24px',
                height: '100%',
                background: isDarkMode ? 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.01) 100%)' : 'rgba(255,255,255,0.7)',
                border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'}`,
                backdropFilter: 'blur(20px)',
                boxShadow: isDarkMode ? '0 8px 32px 0 rgba(0,0,0,0.3)' : '0 8px 32px 0 rgba(31,38,135,0.07)',
                position: 'relative',
                overflow: 'hidden'
              }}>
                <Box sx={{ position: 'absolute', top: -50, right: -50, width: 150, height: 150, background: 'radial-gradient(circle, rgba(139,92,246,0.2) 0%, transparent 70%)', borderRadius: '50%' }} />
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="overline" sx={{ fontWeight: 800, letterSpacing: 1.5, color: '#8B5CF6' }}>HOUSEHOLD DIRECTORY</Typography>
                  <IconButton component={Link} to="/children" size="small" sx={{ bgcolor: alpha(theme.palette.primary.main, 0.1) }}>
                    <AddIcon fontSize="small" sx={{ color: '#8B5CF6' }} />
                  </IconButton>
                </Box>
                {children.length === 0 ? (
                  <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>{t('dashboard.noChildren')}</Typography>
                ) : (
                  <Grid container spacing={2}>
                    {children.map(child => (
                      <Grid item xs={12} key={child.id}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 1.5, borderRadius: '12px', bgcolor: isDarkMode ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)', '&:hover': { bgcolor: isDarkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)', cursor: 'pointer' } }} onClick={() => navigate('/children')}>
                          <Avatar sx={{ bgcolor: child.colorCode || '#8B5CF6', width: 40, height: 40 }}>{child.name.charAt(0)}</Avatar>
                          <Box>
                            <Typography variant="subtitle2" fontWeight="bold">{child.name}</Typography>
                            <Typography variant="caption" color="text.secondary">{child.age ? `${child.age} yrs` : 'Family Member'}</Typography>
                          </Box>
                        </Box>
                      </Grid>
                    ))}
                  </Grid>
                )}
              </Paper>
            </Grid>

            {/* Quadrant 4: MEAL PLANS / NEXT ACTIVITY (Next Activity Countdown) */}
            <Grid item xs={12} md={6}>
              <Paper sx={{
                p: 3,
                borderRadius: '24px',
                height: '100%',
                background: isDarkMode ? 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.01) 100%)' : 'rgba(255,255,255,0.7)',
                border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'}`,
                backdropFilter: 'blur(20px)',
                boxShadow: isDarkMode ? '0 8px 32px 0 rgba(0,0,0,0.3)' : '0 8px 32px 0 rgba(31,38,135,0.07)',
                position: 'relative',
                overflow: 'hidden'
              }}>
                <Box sx={{ position: 'absolute', top: -50, right: -50, width: 150, height: 150, background: 'radial-gradient(circle, rgba(236,72,153,0.2) 0%, transparent 70%)', borderRadius: '50%' }} />
                <Typography variant="overline" sx={{ fontWeight: 800, letterSpacing: 1.5, color: '#EC4899', mb: 2, display: 'block' }}>UP NEXT</Typography>
                <NextActivityCountdown activities={uiActivities} children={children} />
              </Paper>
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