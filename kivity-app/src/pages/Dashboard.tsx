import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Box,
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
  useMediaQuery,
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
import { updateUserProfile } from '../services/userService';
import { getCoParents } from '../services/coParentService';
import { getMessages } from '../services/messageService';
import { CoParent } from '../types/coParent';
import { Message } from '../types/message';

interface CoParentPreview {
  coParent: CoParent;
  lastMessage: Message | null;
}

/* ------------------------------------------------------------------ */
/*  Shared glass card style — used by every bento cell                */
/* ------------------------------------------------------------------ */
const glassCard = (isDark: boolean) => ({
  p: { xs: 2, sm: 3 },
  borderRadius: '16px',
  height: '100%',
  background: isDark
    ? 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.01) 100%)'
    : 'rgba(255,255,255,0.7)',
  border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'}`,
  backdropFilter: 'blur(20px)',
  boxShadow: isDark
    ? '0 8px 32px 0 rgba(0,0,0,0.3)'
    : '0 8px 32px 0 rgba(31,38,135,0.07)',
});

const Dashboard: React.FC = () => {
  const { user, userProfile } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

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

  // Profile nudge state — show if onboarding was skipped
  const [showProfileNudge, setShowProfileNudge] = useState(false);

  // Check if user needs onboarding (no children and first time)
  useEffect(() => {
    if (!loading && user) {
      const dbCompleted = userProfile?.onboardingCompleted === true;
      const localCompleted = localStorage.getItem(`kivity_onboarding_${user.uid}`) === 'true';

      if (!dbCompleted && !localCompleted && children.length === 0 && firestoreActivities.length === 0 && !hasCoParents) {
        const timer = setTimeout(() => setShowOnboarding(true), 1000);
        return () => clearTimeout(timer);
      }

      // Show nudge if skipped (localStorage set but DB not complete)
      if (!dbCompleted && localCompleted) {
        setShowProfileNudge(true);
      } else {
        setShowProfileNudge(false);
      }
    }
  }, [loading, user, userProfile, children.length, firestoreActivities.length, hasCoParents]);

  const handleOnboardingComplete = async () => {
    if (user) {
      localStorage.setItem(`kivity_onboarding_${user.uid}`, 'true');
      try {
        await updateUserProfile(user.uid, { onboardingCompleted: true });
      } catch {
        // Non-critical — localStorage is the fast path
      }
    }
    setShowOnboarding(false);
    setShowProfileNudge(false);
  };

  const handleOnboardingClose = () => {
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

    setUiState(prev => ({ ...prev, isInitialized: true }));
  }, []);

  // Setup offline listeners
  useEffect(() => {
    const cleanup = setupOfflineListeners(
      () => {
        setUiState(prev => ({ ...prev, isOffline: false }));
        syncPendingChanges(async () => { }).catch(() => { });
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
      {/* ---- Bento stagger keyframes ---- */}
      <GlobalStyles
        styles={{
          '@keyframes bentoFadeUp': {
            '0%': { opacity: 0, transform: 'translateY(16px)' },
            '100%': { opacity: 1, transform: 'translateY(0)' },
          },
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
          p: { xs: 1.5, sm: 2, md: 3 },
          maxWidth: '1200px',
          mx: 'auto',
          minHeight: 'calc(100vh - 120px)',
        }}
      >
        {/* ============================================================ */}
        {/*  BENTO GRID — CSS Grid with named areas                      */}
        {/* ============================================================ */}
        <Box
          sx={{
            display: 'grid',
            gap: { xs: 1.5, sm: 2 },
            gridTemplateColumns: { xs: '1fr', md: '2fr 1fr' },
            gridTemplateAreas: isMobile
              ? `
                "hero"
                "alerts"
                "insights"
                "weekstrip"
                "children"
                "actions"
                "today"
                "upcoming"
                "countdown"
                "chores"
                "tasks"
                "messages"
              `
              : `
                "hero       countdown"
                "alerts     alerts"
                "insights   insights"
                "weekstrip  weekstrip"
                "children   actions"
                "today      upcoming"
                "chores     tasks"
                "messages   messages"
              `,
          }}
        >
          {/* ---- HERO (large, spans 2 cols on mobile via single col) ---- */}
          <Box
            sx={{
              gridArea: 'hero',
              animation: 'bentoFadeUp 0.5s ease-out both',
              animationDelay: '0s',
            }}
          >
            <DashboardHero
              displayName={userProfile?.displayName?.split(' ')[0] || user?.email?.split('@')[0] || ''}
              activitiesToday={activitiesToday}
              tasksPending={tasksPending}
              coParentStatus={coParentStatus}
              loading={loading}
            />
          </Box>

          {/* ---- COUNTDOWN (right column on desktop) ---- */}
          <Box
            sx={{
              gridArea: 'countdown',
              animation: 'bentoFadeUp 0.5s ease-out both',
              animationDelay: '0.06s',
            }}
          >
            <ErrorBoundary>
              <Paper sx={{
                ...glassCard(isDarkMode),
                borderLeft: '4px solid #0EA5E9',
              }}>
                <Typography variant="overline" sx={{ fontWeight: 700, letterSpacing: 1.5, color: '#0EA5E9', mb: 1, display: 'block' }}>
                  {t('dashboard.upNext').toUpperCase()}
                </Typography>
                {loading ? (
                  <Skeleton variant="rectangular" height={80} sx={{ borderRadius: '12px' }} />
                ) : (
                  <NextActivityCountdown activities={uiActivities} children={children} />
                )}
              </Paper>
            </ErrorBoundary>
          </Box>

          {/* ---- ALERTS ---- */}
          <Box
            sx={{
              gridArea: 'alerts',
              animation: 'bentoFadeUp 0.5s ease-out both',
              animationDelay: '0.08s',
            }}
          >
            {!loading && (
              <ErrorBoundary>
                <DashboardAlerts alerts={alerts} userProfile={userProfile} />
              </ErrorBoundary>
            )}
            {showProfileNudge && (
              <Alert
                severity="info"
                sx={{ mt: 2, borderRadius: '12px' }}
                onClose={() => setShowProfileNudge(false)}
                action={
                  <Button
                    color="inherit"
                    size="small"
                    onClick={() => {
                      setShowProfileNudge(false);
                      setShowOnboarding(true);
                    }}
                    sx={{ textTransform: 'none', fontWeight: 600 }}
                  >
                    Complete Setup
                  </Button>
                }
              >
                Complete your profile setup to get the most out of Kivity.
              </Alert>
            )}
          </Box>

          {/* ---- WEEK INSIGHTS ---- */}
          <Box
            sx={{
              gridArea: 'insights',
              animation: 'bentoFadeUp 0.5s ease-out both',
              animationDelay: '0.1s',
            }}
          >
            <WeekInsightsWidget
              activities={firestoreActivities}
              conflicts={alerts.conflicts}
              children={children}
            />
          </Box>

          {/* ---- WEEK STRIP ---- */}
          <Box
            sx={{
              gridArea: 'weekstrip',
              animation: 'bentoFadeUp 0.5s ease-out both',
              animationDelay: '0.12s',
            }}
          >
            <WeekStrip
              activities={firestoreActivities}
              children={children}
              onDayClick={(d) => navigate(`/calendar?date=${d}`)}
            />
          </Box>

          {/* ---- CHILDREN QUICK STATUS ---- */}
          <Box
            sx={{
              gridArea: 'children',
              animation: 'bentoFadeUp 0.5s ease-out both',
              animationDelay: '0.14s',
            }}
          >
            <ErrorBoundary>
              <Paper sx={{
                ...glassCard(isDarkMode),
                borderLeft: '4px solid #8B5CF6',
              }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="overline" sx={{ fontWeight: 700, letterSpacing: 1.5, color: '#8B5CF6' }}>
                    {t('dashboard.householdDirectory').toUpperCase()}
                  </Typography>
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
          </Box>

          {/* ---- QUICK ACTIONS (desktop right column, hidden xs) ---- */}
          <Box
            sx={{
              gridArea: 'actions',
              display: { xs: 'none', sm: 'block' },
              animation: 'bentoFadeUp 0.5s ease-out both',
              animationDelay: '0.16s',
            }}
          >
            <Paper sx={{ ...glassCard(isDarkMode) }}>
              <Typography variant="overline" sx={{ fontWeight: 700, letterSpacing: 1.5, color: theme.palette.text.secondary, mb: 1.5, display: 'block' }}>
                {t('dashboard.quickActions') || 'QUICK ACTIONS'}
              </Typography>
              <Stack spacing={1}>
                <Button
                  variant="outlined"
                  fullWidth
                  startIcon={<AddIcon />}
                  onClick={() => navigate('/activities?action=add')}
                  sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 600, justifyContent: 'flex-start' }}
                >
                  {t('dashboard.quickAddActivity')}
                </Button>
                <Button
                  variant="outlined"
                  fullWidth
                  startIcon={<AddIcon />}
                  onClick={() => navigate('/tasks?action=add')}
                  sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 600, justifyContent: 'flex-start' }}
                >
                  {t('dashboard.quickAddTask')}
                </Button>
                <Button
                  variant="outlined"
                  fullWidth
                  startIcon={<AddIcon />}
                  onClick={() => navigate('/chores?action=add')}
                  sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 600, justifyContent: 'flex-start' }}
                >
                  {t('dashboard.quickAddChore')}
                </Button>
                <Button
                  variant="outlined"
                  fullWidth
                  startIcon={<ChatIcon />}
                  onClick={() => navigate('/messages?action=add')}
                  sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 600, justifyContent: 'flex-start' }}
                >
                  {t('dashboard.quickAddMessage')}
                </Button>
              </Stack>
            </Paper>
          </Box>

          {/* ---- TODAY'S ACTIVITIES ---- */}
          <Box
            sx={{
              gridArea: 'today',
              animation: 'bentoFadeUp 0.5s ease-out both',
              animationDelay: '0.18s',
            }}
          >
            <ErrorBoundary>
              {loading ? (
                <Paper sx={glassCard(isDarkMode)}>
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
          </Box>

          {/* ---- UPCOMING ACTIVITIES ---- */}
          <Box
            sx={{
              gridArea: 'upcoming',
              animation: 'bentoFadeUp 0.5s ease-out both',
              animationDelay: '0.2s',
            }}
          >
            <ErrorBoundary>
              <Paper sx={{
                ...glassCard(isDarkMode),
                borderLeft: '4px solid #06B6D4',
              }}>
                <Typography variant="overline" sx={{ fontWeight: 700, letterSpacing: 1.5, color: '#06B6D4', mb: 2, display: 'block' }}>
                  {t('dashboard.schedules').toUpperCase()}
                </Typography>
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
          </Box>

          {/* ---- CHORES ---- */}
          <Box
            sx={{
              gridArea: 'chores',
              animation: 'bentoFadeUp 0.5s ease-out both',
              animationDelay: '0.22s',
            }}
          >
            <ErrorBoundary>
              {loading ? (
                <Paper sx={glassCard(isDarkMode)}>
                  <Stack spacing={1}>
                    <Skeleton variant="rectangular" height={80} sx={{ borderRadius: '12px' }} />
                    <Skeleton variant="rectangular" height={80} sx={{ borderRadius: '12px' }} />
                  </Stack>
                </Paper>
              ) : (
                <ChoresWidget chores={chores} childrenList={children} t={t} />
              )}
            </ErrorBoundary>
          </Box>

          {/* ---- TASKS ---- */}
          <Box
            sx={{
              gridArea: 'tasks',
              animation: 'bentoFadeUp 0.5s ease-out both',
              animationDelay: '0.24s',
            }}
          >
            <ErrorBoundary>
              {loading ? (
                <Skeleton variant="rectangular" height={220} sx={{ borderRadius: '16px' }} />
              ) : (
                <TasksWidget tasks={tasks} t={t} />
              )}
            </ErrorBoundary>
          </Box>

          {/* ---- MESSAGES PREVIEW ---- */}
          <Box
            sx={{
              gridArea: 'messages',
              animation: 'bentoFadeUp 0.5s ease-out both',
              animationDelay: '0.26s',
            }}
          >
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
              <Paper sx={{
                ...glassCard(isDarkMode),
                borderLeft: '4px solid #06B6D4',
              }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Box>
                      <Typography variant="overline" sx={{ fontWeight: 700, letterSpacing: 1.5, color: '#06B6D4' }}>
                        {t('nav.messages').toUpperCase()}
                      </Typography>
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
                          width: 32, height: 32, fontSize: '0.8rem',
                          bgcolor: theme.palette.primary.main, fontWeight: 700,
                        }}
                      >
                        {(user?.displayName?.charAt(0) || user?.email?.charAt(0) || 'A').toUpperCase()}
                      </Avatar>
                      <Box sx={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <Box sx={{ width: '100%', height: 2, background: 'linear-gradient(90deg, #06B6D4, #10B981)', borderRadius: 1 }} />
                        <Chip
                          label="Synced"
                          size="small"
                          sx={{
                            position: 'absolute', left: '50%', transform: 'translateX(-50%)',
                            bgcolor: '#10B981', color: '#fff', fontWeight: 700,
                            fontSize: '0.65rem', height: 20,
                            '& .MuiChip-label': { px: 1 },
                          }}
                        />
                      </Box>
                      <Avatar
                        sx={{
                          width: 32, height: 32, fontSize: '0.8rem',
                          bgcolor: '#10B981', fontWeight: 700,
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
                            display: 'flex', alignItems: 'center', gap: 2,
                            p: 1.5, borderRadius: '8px',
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
      </Box>

      {/* Onboarding Wizard for new users */}
      <OnboardingWizard
        open={showOnboarding}
        onClose={handleOnboardingClose}
        onComplete={handleOnboardingComplete}
        onRefreshProfile={() => {
          // Trigger a data refetch by re-mounting dashboard data
          if (user) {
            localStorage.setItem(`kivity_onboarding_${user.uid}`, 'true');
          }
        }}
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
