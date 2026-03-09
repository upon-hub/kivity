import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Box,
  Grid,
  Paper,
  Typography,
  Avatar,
  Button,
  Alert,
  AlertTitle,
  IconButton,
  useTheme,
  useMediaQuery,
  CircularProgress,
  GlobalStyles,
  Stack,
  Skeleton
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  Add as AddIcon,
  Today as TodayIcon,
  Assignment as AssignmentIcon,
  TaskAlt as TaskAltIcon,
  Chat as ChatIcon,
  ArrowForward as ArrowForwardIcon,
} from '@mui/icons-material';
import Badge from '@mui/material/Badge';
import Snackbar from '@mui/material/Snackbar';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  isOnline,
  setupOfflineListeners,
  syncPendingChanges
} from '../services/offlineService';
import { useDashboardData } from '../hooks/useDashboardData';
import { useDashboardAlerts } from '../hooks/useDashboardAlerts';
import { useActivityFilters } from '../hooks/useActivityFilters';
import { TodayActivities } from '../components/Dashboard/TodayActivities';
import { UpcomingActivities } from '../components/Dashboard/UpcomingActivities';
import { NextActivityCountdown } from '../components/Dashboard/NextActivityCountdown';
import { DashboardAlerts } from '../components/Dashboard/DashboardAlerts';
import { ChoresWidget } from '../components/Dashboard/ChoresWidget';
import WeekInsightsWidget from '../components/Dashboard/WeekInsightsWidget';
import InvitationQuickModal from '../components/CoParent/InvitationQuickModal';
import OnboardingWizard from '../components/OnboardingWizard';
import ErrorBoundary from '../components/ErrorBoundary';
import { getCoParents } from '../services/coParentService';
import { getMessages } from '../services/messageService';
import { CoParent } from '../types/coParent';
import { Message } from '../types/message';

interface CoParentPreview {
  coParent: CoParent;
  lastMessage: Message | null;
}

const Dashboard: React.FC = () => {
  const { user, userProfile } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isDarkMode = theme.palette.mode === 'dark';

  // Onboarding state
  const [showOnboarding, setShowOnboarding] = useState(false);

  // Invitation modal state
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteSnackbar, setInviteSnackbar] = useState(false);

  // Messages preview state
  const [coParentPreviews, setCoParentPreviews] = useState<CoParentPreview[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(true);
  const [hasCoParents, setHasCoParents] = useState<boolean | null>(null);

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

  const { children, activities: firestoreActivities, chores, tasks, loading, error } = useDashboardData(user, uiState.isOffline);
  const alerts = useDashboardAlerts(user);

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
  };

  const handleOnboardingClose = () => {
    // Treat close / skip the same as complete — don't re-show the wizard
    if (user) {
      localStorage.setItem(`kivity_onboarding_${user.uid}`, 'true');
    }
    setShowOnboarding(false);
  };

  // Use activity filters hook
  const { uiActivities, getTodayActivities, getUpcomingActivities } = useActivityFilters(firestoreActivities, children);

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

  // Fetch co-parent message previews
  useEffect(() => {
    if (!user?.uid) {
      setMessagesLoading(false);
      return;
    }

    let cancelled = false;

    const fetchPreviews = async () => {
      try {
        setMessagesLoading(true);
        const coParents = await getCoParents(user.uid);

        if (cancelled) return;

        if (coParents.length === 0) {
          setHasCoParents(false);
          setCoParentPreviews([]);
          setMessagesLoading(false);
          return;
        }

        setHasCoParents(true);

        const previews: CoParentPreview[] = await Promise.all(
          coParents.slice(0, 2).map(async (cp): Promise<CoParentPreview> => {
            try {
              const conversationId = [user.uid, cp.userId].sort().join('_');
              const messages = await getMessages(conversationId, 1);
              return {
                coParent: cp,
                lastMessage: messages.length > 0 ? messages[messages.length - 1] : null
              };
            } catch {
              return { coParent: cp, lastMessage: null };
            }
          })
        );

        if (!cancelled) {
          setCoParentPreviews(previews);
          setMessagesLoading(false);
        }
      } catch {
        if (!cancelled) {
          setCoParentPreviews([]);
          setMessagesLoading(false);
        }
      }
    };

    fetchPreviews();

    return () => {
      cancelled = true;
    };
  }, [user?.uid]);

  // Derived stats
  const todayStr = new Date().toISOString().slice(0, 10);
  const activitiesToday = firestoreActivities.filter(a => a.date === todayStr).length;
  const tasksPending = tasks.filter(t => !t.isCompleted).length;
  const choresPending = chores.filter(c => !c.isCompleted).length;

  const getRelativeTime = (dateStr: string): string => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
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
                  : 'linear-gradient(135deg, #06B6D4 0%, #3B82F6 100%)',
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

        {/* Alerts Widget */}
        {!loading && (
          <ErrorBoundary>
            <DashboardAlerts alerts={alerts} userProfile={userProfile} />
          </ErrorBoundary>
        )}

        {/* Week Insights */}
        {!loading && (
          <WeekInsightsWidget
            activities={firestoreActivities}
            conflicts={alerts.conflicts}
            children={children}
          />
        )}

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            {/* Stats Strip */}
            <Grid container spacing={2} sx={{ mb: 2 }}>
              {/* Activities Today */}
              <Grid item xs={12} sm={4}>
                <Paper
                  elevation={0}
                  onClick={() => navigate('/activities')}
                  sx={{
                    p: 2,
                    borderRadius: '10px',
                    borderLeft: `4px solid ${theme.palette.primary.main}`,
                    background: isDarkMode
                      ? `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.15)} 0%, ${alpha(theme.palette.primary.main, 0.05)} 100%)`
                      : `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.08)} 0%, ${alpha(theme.palette.primary.main, 0.02)} 100%)`,
                    border: `1px solid ${isDarkMode ? alpha(theme.palette.primary.main, 0.2) : alpha(theme.palette.primary.main, 0.15)}`,
                    borderLeftWidth: '4px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 2,
                    transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                    '&:hover': {
                      transform: 'translateY(-2px)',
                      boxShadow: `0 4px 20px ${alpha(theme.palette.primary.main, 0.2)}`
                    }
                  }}
                >
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: '8px',
                      bgcolor: alpha(theme.palette.primary.main, 0.15),
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                  >
                    <TodayIcon sx={{ color: theme.palette.primary.main, fontSize: 24 }} />
                  </Box>
                  <Box>
                    <Typography variant="h4" fontWeight={800} sx={{ lineHeight: 1, color: theme.palette.primary.main }}>
                      {activitiesToday}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ textTransform: 'uppercase', letterSpacing: 0.8 }}>
                      Activities Today
                    </Typography>
                  </Box>
                </Paper>
              </Grid>

              {/* Tasks Pending */}
              <Grid item xs={12} sm={4}>
                <Paper
                  elevation={0}
                  onClick={() => navigate('/tasks')}
                  sx={{
                    p: 2,
                    borderRadius: '10px',
                    borderLeft: `4px solid ${theme.palette.warning.main}`,
                    background: isDarkMode
                      ? `linear-gradient(135deg, ${alpha(theme.palette.warning.main, 0.15)} 0%, ${alpha(theme.palette.warning.main, 0.05)} 100%)`
                      : `linear-gradient(135deg, ${alpha(theme.palette.warning.main, 0.08)} 0%, ${alpha(theme.palette.warning.main, 0.02)} 100%)`,
                    border: `1px solid ${isDarkMode ? alpha(theme.palette.warning.main, 0.2) : alpha(theme.palette.warning.main, 0.15)}`,
                    borderLeftWidth: '4px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 2,
                    transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                    '&:hover': {
                      transform: 'translateY(-2px)',
                      boxShadow: `0 4px 20px ${alpha(theme.palette.warning.main, 0.2)}`
                    }
                  }}
                >
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: '8px',
                      bgcolor: alpha(theme.palette.warning.main, 0.15),
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                  >
                    <AssignmentIcon sx={{ color: theme.palette.warning.main, fontSize: 24 }} />
                  </Box>
                  <Box>
                    <Typography variant="h4" fontWeight={800} sx={{ lineHeight: 1, color: theme.palette.warning.main }}>
                      {tasksPending}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ textTransform: 'uppercase', letterSpacing: 0.8 }}>
                      Tasks Pending
                    </Typography>
                  </Box>
                </Paper>
              </Grid>

              {/* Chores Pending */}
              <Grid item xs={12} sm={4}>
                <Paper
                  elevation={0}
                  onClick={() => navigate('/chores')}
                  sx={{
                    p: 2,
                    borderRadius: '10px',
                    borderLeft: `4px solid ${theme.palette.success.main}`,
                    background: isDarkMode
                      ? `linear-gradient(135deg, ${alpha(theme.palette.success.main, 0.15)} 0%, ${alpha(theme.palette.success.main, 0.05)} 100%)`
                      : `linear-gradient(135deg, ${alpha(theme.palette.success.main, 0.08)} 0%, ${alpha(theme.palette.success.main, 0.02)} 100%)`,
                    border: `1px solid ${isDarkMode ? alpha(theme.palette.success.main, 0.2) : alpha(theme.palette.success.main, 0.15)}`,
                    borderLeftWidth: '4px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 2,
                    transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                    '&:hover': {
                      transform: 'translateY(-2px)',
                      boxShadow: `0 4px 20px ${alpha(theme.palette.success.main, 0.2)}`
                    }
                  }}
                >
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: '8px',
                      bgcolor: alpha(theme.palette.success.main, 0.15),
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                  >
                    <TaskAltIcon sx={{ color: theme.palette.success.main, fontSize: 24 }} />
                  </Box>
                  <Box>
                    <Typography variant="h4" fontWeight={800} sx={{ lineHeight: 1, color: theme.palette.success.main }}>
                      {choresPending}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ textTransform: 'uppercase', letterSpacing: 0.8 }}>
                      Chores Pending
                    </Typography>
                  </Box>
                </Paper>
              </Grid>
            </Grid>

            {/* Quick Actions Bar — hidden on xs */}
            <Stack
              direction="row"
              spacing={1.5}
              sx={{ mb: 3, display: { xs: 'none', sm: 'flex' }, flexWrap: 'wrap', gap: 1.5 }}
            >
              <Button
                variant="outlined"
                startIcon={<AddIcon />}
                onClick={() => navigate('/activities?action=add')}
                sx={{ borderRadius: '6px', textTransform: 'none', fontWeight: 600 }}
              >
                Activity
              </Button>
              <Button
                variant="outlined"
                startIcon={<AddIcon />}
                onClick={() => navigate('/tasks?action=add')}
                sx={{ borderRadius: '6px', textTransform: 'none', fontWeight: 600 }}
              >
                Task
              </Button>
              <Button
                variant="outlined"
                startIcon={<AddIcon />}
                onClick={() => navigate('/chores?action=add')}
                sx={{ borderRadius: '6px', textTransform: 'none', fontWeight: 600 }}
              >
                Chore
              </Button>
              <Button
                variant="outlined"
                startIcon={<ChatIcon />}
                onClick={() => navigate('/messages?action=add')}
                sx={{ borderRadius: '6px', textTransform: 'none', fontWeight: 600 }}
              >
                Message
              </Button>
            </Stack>

            {/* 4-Quadrant Grid */}
            <Grid container spacing={2}>
              {/* Quadrant 1: SCHEDULES (Upcoming Activities) */}
              <Grid item xs={12} md={6}>
                <ErrorBoundary>
                  <Paper sx={{
                    p: 3,
                    borderRadius: '12px',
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
                    <UpcomingActivities activities={getUpcomingActivities(uiActivities)} loading={loading} t={t} />
                  </Paper>
                </ErrorBoundary>
              </Grid>

              {/* Quadrant 2: CHORES */}
              <Grid item xs={12} md={6}>
                <ErrorBoundary>
                  <ChoresWidget chores={chores} childrenList={children} t={t} />
                </ErrorBoundary>
              </Grid>

              {/* Quadrant 3: HOUSEHOLD DIRECTORY (Children) */}
              <Grid item xs={12} md={6}>
                <ErrorBoundary>
                  <Paper sx={{
                    p: 3,
                    borderRadius: '12px',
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
                      <Typography variant="overline" sx={{ fontWeight: 800, letterSpacing: 1.5, color: '#06B6D4' }}>HOUSEHOLD DIRECTORY</Typography>
                      <IconButton component={Link} to="/children" size="small" sx={{ bgcolor: alpha(theme.palette.primary.main, 0.1) }}>
                        <AddIcon fontSize="small" sx={{ color: '#06B6D4' }} />
                      </IconButton>
                    </Box>
                    {children.length === 0 ? (
                      <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>{t('dashboard.noChildren')}</Typography>
                    ) : (
                      <Grid container spacing={2}>
                        {children.map(child => (
                          <Grid item xs={12} key={child.id}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 1.5, borderRadius: '8px', bgcolor: isDarkMode ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)', '&:hover': { bgcolor: isDarkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)', cursor: 'pointer' } }} onClick={() => navigate('/children')}>
                              <Avatar sx={{ bgcolor: child.colorCode || '#06B6D4', width: 40, height: 40 }}>{child.name.charAt(0)}</Avatar>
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
                </ErrorBoundary>
              </Grid>

              {/* Quadrant 4: UP NEXT (Next Activity Countdown) */}
              <Grid item xs={12} md={6}>
                <ErrorBoundary>
                  <Paper sx={{
                    p: 3,
                    borderRadius: '12px',
                    height: '100%',
                    background: isDarkMode ? 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.01) 100%)' : 'rgba(255,255,255,0.7)',
                    border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'}`,
                    backdropFilter: 'blur(20px)',
                    boxShadow: isDarkMode ? '0 8px 32px 0 rgba(0,0,0,0.3)' : '0 8px 32px 0 rgba(31,38,135,0.07)',
                    position: 'relative',
                    overflow: 'hidden'
                  }}>
                    <Box sx={{ position: 'absolute', top: -50, right: -50, width: 150, height: 150, background: 'radial-gradient(circle, rgba(236,72,153,0.2) 0%, transparent 70%)', borderRadius: '50%' }} />
                    <Typography variant="overline" sx={{ fontWeight: 800, letterSpacing: 1.5, color: '#0EA5E9', mb: 2, display: 'block' }}>UP NEXT</Typography>
                    <NextActivityCountdown activities={uiActivities} children={children} />
                  </Paper>
                </ErrorBoundary>
              </Grid>
            </Grid>

            {/* Messages Preview Widget */}
            <Box sx={{ mt: 2 }}>
              <Paper
                sx={{
                  p: 3,
                  borderRadius: '12px',
                  background: isDarkMode ? 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.01) 100%)' : 'rgba(255,255,255,0.7)',
                  border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'}`,
                  backdropFilter: 'blur(20px)',
                  boxShadow: isDarkMode ? '0 8px 32px 0 rgba(0,0,0,0.3)' : '0 8px 32px 0 rgba(31,38,135,0.07)',
                  position: 'relative',
                  overflow: 'hidden'
                }}
              >
                <Box sx={{ position: 'absolute', top: -50, right: -50, width: 150, height: 150, background: 'radial-gradient(circle, rgba(6,182,212,0.15) 0%, transparent 70%)', borderRadius: '50%' }} />
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Typography variant="overline" sx={{ fontWeight: 800, letterSpacing: 1.5, color: '#06B6D4' }}>MESSAGES</Typography>
                    {alerts.pendingInvites.length > 0 && (
                      <Badge badgeContent={alerts.pendingInvites.length} color="error">
                        <Button
                          variant="outlined"
                          size="small"
                          color="error"
                          onClick={() => setInviteModalOpen(true)}
                          sx={{ borderRadius: '6px', textTransform: 'none', fontWeight: 600, fontSize: '0.72rem', py: 0.25, px: 1 }}
                        >
                          Invites
                        </Button>
                      </Badge>
                    )}
                  </Box>
                  {hasCoParents && (
                    <Button
                      component={Link}
                      to="/messages"
                      endIcon={<ArrowForwardIcon />}
                      size="small"
                      sx={{ textTransform: 'none', fontWeight: 600, color: '#06B6D4' }}
                    >
                      View all
                    </Button>
                  )}
                </Box>

                {messagesLoading ? (
                  <Stack spacing={2}>
                    <Skeleton variant="rounded" height={56} sx={{ borderRadius: '8px' }} />
                    <Skeleton variant="rounded" height={56} sx={{ borderRadius: '8px' }} />
                  </Stack>
                ) : hasCoParents === false ? (
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 2, gap: 1.5 }}>
                    <ChatIcon sx={{ fontSize: 40, color: alpha(theme.palette.text.secondary, 0.4) }} />
                    <Typography variant="body2" color="text.secondary" textAlign="center">
                      No co-parent connected yet.
                    </Typography>
                    <Button
                      variant="outlined"
                      component={Link}
                      to="/co-parent"
                      endIcon={<ArrowForwardIcon />}
                      sx={{ borderRadius: '6px', textTransform: 'none', fontWeight: 600 }}
                    >
                      Connect with your co-parent
                    </Button>
                  </Box>
                ) : coParentPreviews.length === 0 ? (
                  <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>
                    No messages yet. Start a conversation with your co-parent.
                  </Typography>
                ) : (
                  <Stack spacing={1.5}>
                    {coParentPreviews.map(({ coParent, lastMessage }) => (
                      <Box
                        key={coParent.userId}
                        onClick={() => navigate('/messages')}
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 2,
                          p: 1.5,
                          borderRadius: '8px',
                          bgcolor: isDarkMode ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                          cursor: 'pointer',
                          transition: 'background-color 0.15s ease',
                          '&:hover': {
                            bgcolor: isDarkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)'
                          }
                        }}
                      >
                        <Avatar sx={{ bgcolor: '#06B6D4', width: 40, height: 40, flexShrink: 0 }}>
                          {coParent.name.charAt(0).toUpperCase()}
                        </Avatar>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="subtitle2" fontWeight={700} noWrap>
                            {coParent.name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                            {lastMessage
                              ? lastMessage.content.length > 60
                                ? `${lastMessage.content.slice(0, 60)}…`
                                : lastMessage.content
                              : 'No messages yet'}
                          </Typography>
                        </Box>
                        {lastMessage && (
                          <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0, ml: 1 }}>
                            {getRelativeTime(lastMessage.createdAt)}
                          </Typography>
                        )}
                      </Box>
                    ))}
                    <Box sx={{ pt: 0.5 }}>
                      <Button
                        component={Link}
                        to="/messages"
                        endIcon={<ArrowForwardIcon />}
                        size="small"
                        sx={{ textTransform: 'none', fontWeight: 600, color: '#06B6D4', p: 0 }}
                      >
                        View all messages
                      </Button>
                    </Box>
                  </Stack>
                )}
              </Paper>
            </Box>
          </>
        )}
      </Box>

      {/* Onboarding Wizard for new users */}
      <OnboardingWizard
        open={showOnboarding}
        onClose={handleOnboardingClose}
        onComplete={handleOnboardingComplete}
      />

      {/* Co-Parent Invitation Quick Modal */}
      <InvitationQuickModal
        open={inviteModalOpen}
        onClose={() => setInviteModalOpen(false)}
        invitations={alerts.pendingInvites}
        onAccepted={() => {
          setInviteModalOpen(false);
          setInviteSnackbar(true);
        }}
      />

      <Snackbar
        open={inviteSnackbar}
        autoHideDuration={4000}
        onClose={() => setInviteSnackbar(false)}
        message="Co-parent invitation accepted"
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />
    </>
  );
};

export default Dashboard;
