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
  GlobalStyles,
  Stack,
  Skeleton,
  Tooltip,
  Chip,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  Add as AddIcon,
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
import DashboardHero from '../components/Dashboard/DashboardHero';
import { WeekStrip } from '../components/Dashboard/WeekStrip';
import { ChildQuickStatusRow } from '../components/Dashboard/ChildQuickStatusRow';
import { TodayActivities } from '../components/Dashboard/TodayActivities';
import { UpcomingActivities } from '../components/Dashboard/UpcomingActivities';
import { NextActivityCountdown } from '../components/Dashboard/NextActivityCountdown';
import { DashboardAlerts } from '../components/Dashboard/DashboardAlerts';
import { ChoresWidget } from '../components/Dashboard/ChoresWidget';
import { TasksWidget } from '../components/Dashboard/TasksWidget';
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
  const isDarkMode = theme.palette.mode === 'dark';

  // Onboarding state
  const [showOnboarding, setShowOnboarding] = useState(false);

  // Invitation modal state
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteSnackbar, setInviteSnackbar] = useState<{ open: boolean; childName?: string }>({ open: false });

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
    if (!loading && user && children.length === 0 && firestoreActivities.length === 0 && !hasCoParents) {
      const hasCompletedOnboarding = localStorage.getItem(`kivity_onboarding_${user.uid}`);
      if (!hasCompletedOnboarding) {
        // Delay slightly to allow page to render first
        const timer = setTimeout(() => setShowOnboarding(true), 1000);
        return () => clearTimeout(timer);
      }
    }
  }, [loading, user, children.length, firestoreActivities.length, hasCoParents]);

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

  // Derived stats — use getTodayActivities so recurring activities are counted correctly
  const activitiesToday = getTodayActivities(uiActivities).length;
  const tasksPending = tasks.filter(t => !t.isCompleted).length;

  const coParentStatus: 'synced' | 'pending' | 'none' =
    hasCoParents === false || hasCoParents === null ? 'none'
    : coParentPreviews.length > 0 ? 'synced'
    : 'pending';

  const getRelativeTime = (dateStr: string): string => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return t('common.justNow');
    if (minutes < 60) return `${minutes}${t('common.minAgoSuffix')}`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}${t('common.hourAgoSuffix')}`;
    const days = Math.floor(hours / 24);
    return `${days}${t('common.dayAgoSuffix')}`;
  };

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
        {/* Hero Banner */}
        <DashboardHero
          displayName={userProfile?.displayName?.split(' ')[0] || user?.email?.split('@')[0] || ''}
          activitiesToday={activitiesToday}
          tasksPending={tasksPending}
          coParentStatus={coParentStatus}
          loading={loading}
        />

        {/* Alerts Widget */}
        {!loading && (
          <ErrorBoundary>
            <DashboardAlerts alerts={alerts} userProfile={userProfile} />
          </ErrorBoundary>
        )}

        {/* Week Insights */}
        <WeekInsightsWidget
          activities={firestoreActivities}
          conflicts={alerts.conflicts}
          children={children}
        />

        {/* Week Strip */}
        <WeekStrip
          activities={firestoreActivities}
          children={children}
          onDayClick={(d) => navigate(`/calendar?date=${d}`)}
        />

        {/* Children Quick Status */}
        <Box sx={{ mb: 2 }}>
          <ChildQuickStatusRow
            children={children}
            activities={firestoreActivities}
            loading={loading}
          />
        </Box>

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
            {t('dashboard.quickAddActivity')}
          </Button>
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={() => navigate('/tasks?action=add')}
            sx={{ borderRadius: '6px', textTransform: 'none', fontWeight: 600 }}
          >
            {t('dashboard.quickAddTask')}
          </Button>
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={() => navigate('/chores?action=add')}
            sx={{ borderRadius: '6px', textTransform: 'none', fontWeight: 600 }}
          >
            {t('dashboard.quickAddChore')}
          </Button>
          <Button
            variant="outlined"
            startIcon={<ChatIcon />}
            onClick={() => navigate('/messages?action=add')}
            sx={{ borderRadius: '6px', textTransform: 'none', fontWeight: 600 }}
          >
            {t('dashboard.quickAddMessage')}
          </Button>
        </Stack>

        {/* 4-Quadrant Grid */}
        <Grid container spacing={2}>
          {/* Today's Activities — full width, primary feature */}
          <Grid item xs={12}>
            <ErrorBoundary>
              {loading ? (
                <Paper sx={{
                  p: 3,
                  borderRadius: '12px',
                  background: isDarkMode ? 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.01) 100%)' : 'rgba(255,255,255,0.7)',
                  border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'}`,
                  backdropFilter: 'blur(20px)',
                  boxShadow: isDarkMode ? '0 8px 32px 0 rgba(0,0,0,0.3)' : '0 8px 32px 0 rgba(31,38,135,0.07)',
                }}>
                  <Stack spacing={1}>
                    <Skeleton variant="rectangular" height={72} sx={{ borderRadius: '12px' }} />
                    <Skeleton variant="rectangular" height={72} sx={{ borderRadius: '12px' }} />
                  </Stack>
                </Paper>
              ) : (
                <TodayActivities
                  activities={getTodayActivities(uiActivities)}
                  loading={loading}
                  t={t}
                />
              )}
            </ErrorBoundary>
          </Grid>

          {/* Quadrant 1: SCHEDULES (Upcoming Activities) */}
          <Grid item xs={12} md={6}>
            <ErrorBoundary>
              <Paper sx={{
                p: 3,
                borderRadius: '12px',
                height: '100%',
                background: isDarkMode ? 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.01) 100%)' : 'rgba(255,255,255,0.7)',
                border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'}`,
                borderLeft: '4px solid #06B6D4',
                backdropFilter: 'blur(20px)',
                boxShadow: isDarkMode ? '0 8px 32px 0 rgba(0,0,0,0.3)' : '0 8px 32px 0 rgba(31,38,135,0.07)',
              }}>
                <Typography variant="overline" sx={{ fontWeight: 700, letterSpacing: 1.5, color: '#06B6D4', mb: 2, display: 'block' }}>{t('dashboard.schedules').toUpperCase()}</Typography>
                {loading ? (
                  <Stack spacing={1}>
                    <Skeleton variant="rectangular" height={72} sx={{ borderRadius: '12px' }} />
                    <Skeleton variant="rectangular" height={72} sx={{ borderRadius: '12px' }} />
                    <Skeleton variant="rectangular" height={72} sx={{ borderRadius: '12px' }} />
                  </Stack>
                ) : (
                  <UpcomingActivities activities={getUpcomingActivities(uiActivities)} loading={loading} t={t} />
                )}
              </Paper>
            </ErrorBoundary>
          </Grid>

          {/* Quadrant 2: CHORES */}
          <Grid item xs={12} md={6}>
            <ErrorBoundary>
              {loading ? (
                <Paper sx={{
                  p: 3,
                  borderRadius: '12px',
                  height: '100%',
                  background: isDarkMode ? 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.01) 100%)' : 'rgba(255,255,255,0.7)',
                  border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'}`,
                  backdropFilter: 'blur(20px)',
                  boxShadow: isDarkMode ? '0 8px 32px 0 rgba(0,0,0,0.3)' : '0 8px 32px 0 rgba(31,38,135,0.07)',
                }}>
                  <Stack spacing={1}>
                    <Skeleton variant="rectangular" height={80} sx={{ borderRadius: '12px', mb: 1 }} />
                    <Skeleton variant="rectangular" height={80} sx={{ borderRadius: '12px', mb: 1 }} />
                  </Stack>
                </Paper>
              ) : (
                <ChoresWidget chores={chores} childrenList={children} t={t} />
              )}
            </ErrorBoundary>
          </Grid>

          {/* Quadrant 3: HOUSEHOLD (Children Quick Status) */}
          <Grid item xs={12} md={6}>
            <ErrorBoundary>
              <Paper sx={{
                p: 3,
                borderRadius: '12px',
                height: '100%',
                background: isDarkMode ? 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.01) 100%)' : 'rgba(255,255,255,0.7)',
                border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'}`,
                borderLeft: '4px solid #8B5CF6',
                backdropFilter: 'blur(20px)',
                boxShadow: isDarkMode ? '0 8px 32px 0 rgba(0,0,0,0.3)' : '0 8px 32px 0 rgba(31,38,135,0.07)',
              }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="overline" sx={{ fontWeight: 700, letterSpacing: 1.5, color: '#8B5CF6' }}>{t('dashboard.householdDirectory').toUpperCase()}</Typography>
                  <IconButton component={Link} to="/children" size="small" sx={{ bgcolor: alpha('#8B5CF6', 0.1) }}>
                    <AddIcon fontSize="small" sx={{ color: '#8B5CF6' }} />
                  </IconButton>
                </Box>
                <ChildQuickStatusRow
                  children={children}
                  activities={firestoreActivities}
                  loading={loading}
                />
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
                borderLeft: '4px solid #0EA5E9',
                backdropFilter: 'blur(20px)',
                boxShadow: isDarkMode ? '0 8px 32px 0 rgba(0,0,0,0.3)' : '0 8px 32px 0 rgba(31,38,135,0.07)',
              }}>
                <Typography variant="overline" sx={{ fontWeight: 700, letterSpacing: 1.5, color: '#0EA5E9', mb: 2, display: 'block' }}>{t('dashboard.upNext').toUpperCase()}</Typography>
                {loading ? (
                  <Stack spacing={1}>
                    <Skeleton variant="rectangular" height={80} sx={{ borderRadius: '12px', mb: 1 }} />
                  </Stack>
                ) : (
                  <NextActivityCountdown activities={uiActivities} children={children} />
                )}
              </Paper>
            </ErrorBoundary>
          </Grid>

          {/* Tasks Widget — full width */}
          <Grid item xs={12}>
            <ErrorBoundary>
              {loading ? (
                <Skeleton variant="rectangular" height={220} sx={{ borderRadius: '24px' }} />
              ) : (
                <TasksWidget tasks={tasks} t={t} />
              )}
            </ErrorBoundary>
          </Grid>
        </Grid>

        {/* Messages Preview Widget */}
        <Box sx={{ mt: 2 }}>
          <Badge
            badgeContent={alerts.pendingInvites?.length ?? 0}
            color="error"
            invisible={(alerts.pendingInvites?.length ?? 0) === 0}
            sx={{
              width: '100%',
              display: 'block',
              '& .MuiBadge-badge': { fontSize: '0.7rem', fontWeight: 700, right: 8, top: 8 }
            }}
          >
          <Paper
            sx={{
              p: 3,
              borderRadius: '12px',
              background: isDarkMode ? 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.01) 100%)' : 'rgba(255,255,255,0.7)',
              border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'}`,
              borderLeft: '4px solid #06B6D4',
              backdropFilter: 'blur(20px)',
              boxShadow: isDarkMode ? '0 8px 32px 0 rgba(0,0,0,0.3)' : '0 8px 32px 0 rgba(31,38,135,0.07)',
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Box>
                  <Typography variant="overline" sx={{ fontWeight: 700, letterSpacing: 1.5, color: '#06B6D4' }}>{t('nav.messages').toUpperCase()}</Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1, mt: -0.5 }}>
                    {(alerts.pendingInvites?.length ?? 0) > 0
                      ? `${alerts.pendingInvites.length} ${alerts.pendingInvites.length > 1 ? t('dashboard.invitationsWaitingPlural') : t('dashboard.invitationsWaiting')}`
                      : coParentPreviews.length > 0
                        ? `${coParentPreviews.length} ${coParentPreviews.length > 1 ? t('dashboard.activeCoParentPlural') : t('dashboard.activeCoParent')}`
                        : t('dashboard.coParentMessaging')}
                  </Typography>
                </Box>
                {alerts.pendingInvites.length > 0 && (
                  <Badge badgeContent={alerts.pendingInvites.length} color="error">
                    <Button
                      variant="outlined"
                      size="small"
                      color="error"
                      onClick={() => setInviteModalOpen(true)}
                      sx={{ borderRadius: '6px', textTransform: 'none', fontWeight: 600, fontSize: '0.72rem', py: 0.25, px: 1 }}
                    >
                      {t('dashboard.invites')}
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
                  {t('dashboard.viewAll')}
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
                  {t('dashboard.noCoParentConnected')}
                </Typography>
                <Button
                  variant="outlined"
                  component={Link}
                  to="/co-parent"
                  endIcon={<ArrowForwardIcon />}
                  sx={{ borderRadius: '6px', textTransform: 'none', fontWeight: 600 }}
                >
                  {t('dashboard.connectCoParent')}
                </Button>
              </Box>
            ) : coParentPreviews.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>
                {t('dashboard.noMessagesStart')}
              </Typography>
            ) : (
              <Stack spacing={1.5}>
                {/* CoParent sync visual */}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
                  <Avatar
                    sx={{
                      width: 32,
                      height: 32,
                      fontSize: '0.8rem',
                      bgcolor: theme.palette.primary.main,
                      fontWeight: 700,
                    }}
                  >
                    {(user?.displayName?.charAt(0) || user?.email?.charAt(0) || 'A').toUpperCase()}
                  </Avatar>
                  <Box sx={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <Box
                      sx={{
                        width: '100%',
                        height: 2,
                        background: 'linear-gradient(90deg, #06B6D4, #10B981)',
                        borderRadius: 1,
                      }}
                    />
                    <Chip
                      label="Synced"
                      size="small"
                      sx={{
                        position: 'absolute',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        bgcolor: '#10B981',
                        color: '#fff',
                        fontWeight: 700,
                        fontSize: '0.65rem',
                        height: 20,
                        '& .MuiChip-label': { px: 1 },
                      }}
                    />
                  </Box>
                  <Avatar
                    sx={{
                      width: 32,
                      height: 32,
                      fontSize: '0.8rem',
                      bgcolor: '#10B981',
                      fontWeight: 700,
                    }}
                  >
                    {coParentPreviews[0].coParent.name.charAt(0).toUpperCase()}
                  </Avatar>
                </Box>
                {coParentPreviews[0].lastMessage && (
                  <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center', display: 'block', mt: -0.5 }}>
                    Synced {getRelativeTime(coParentPreviews[0].lastMessage.createdAt)} ago
                  </Typography>
                )}
                {coParentPreviews.map(({ coParent, lastMessage }) => {
                  const fullPreviewText = lastMessage ? lastMessage.content : t('dashboard.noMessages');
                  return (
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
                        <Tooltip title={fullPreviewText}>
                          <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                            {fullPreviewText}
                          </Typography>
                        </Tooltip>
                      </Box>
                      {lastMessage && (
                        <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0, ml: 1 }}>
                          {getRelativeTime(lastMessage.createdAt)}
                        </Typography>
                      )}
                    </Box>
                  );
                })}
                <Box sx={{ pt: 0.5 }}>
                  <Button
                    component={Link}
                    to="/messages"
                    endIcon={<ArrowForwardIcon />}
                    size="small"
                    sx={{ textTransform: 'none', fontWeight: 600, color: '#06B6D4', p: 0 }}
                  >
                    {t('dashboard.viewAllMessages')}
                  </Button>
                </Box>
              </Stack>
            )}
          </Paper>
          </Badge>
        </Box>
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
        onAccepted={(childName?: string) => {
          setInviteModalOpen(false);
          setInviteSnackbar({ open: true, childName });
        }}
      />

      <Snackbar
        open={inviteSnackbar.open}
        autoHideDuration={4000}
        onClose={() => setInviteSnackbar({ open: false })}
        message={
          inviteSnackbar.childName
            ? t('dashboard.coParentInviteAcceptedChild').replace('{childName}', inviteSnackbar.childName)
            : t('dashboard.coParentInviteAccepted')
        }
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />
    </>
  );
};

export default Dashboard;
