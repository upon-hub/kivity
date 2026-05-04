import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Box,
  Paper,
  Typography,
  Alert,
  AlertTitle,
  Button,
  IconButton,
  useTheme,
  GlobalStyles,
  Stack,
  Skeleton,
  useMediaQuery,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Add as AddIcon } from '@mui/icons-material';
import Snackbar from '@mui/material/Snackbar';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  isOnline,
  setupOfflineListeners,
  syncPendingChanges,
} from '../services/offlineService';
import { useDashboardData } from '../hooks/useDashboardData';
import { useDashboardAlerts } from '../hooks/useDashboardAlerts';
import { useActivityFilters } from '../hooks/useActivityFilters';
import DashboardHeader from '../components/Dashboard/DashboardHeader';
import { WeekStrip } from '../components/Dashboard/WeekStrip';
import { ChildQuickStatusRow } from '../components/Dashboard/ChildQuickStatusRow';
import { ActivityTimeline } from '../components/Dashboard/ActivityTimeline';
import { DashboardAlerts } from '../components/Dashboard/DashboardAlerts';
import { TodoSummaryWidget } from '../components/Dashboard/TodoSummaryWidget';
import WeekInsightsWidget from '../components/Dashboard/WeekInsightsWidget';
import { MessagesPreviewWidget } from '../components/Dashboard/MessagesPreviewWidget';
import { DashboardQuickFab } from '../components/Dashboard/DashboardQuickFab';
import InvitationQuickModal from '../components/CoParent/InvitationQuickModal';
import OnboardingWizard from '../components/OnboardingWizard';
import ErrorBoundary from '../components/ErrorBoundary';
import { updateUserProfile } from '../services/userService';
import { getCoParents } from '../services/coParentService';
import { getMessages } from '../services/messageService';
import { glassCardStyle } from '../styles/glassmorphism';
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
    notificationPermission: typeof window !== 'undefined' && window.Notification
      ? window.Notification.permission
      : 'default' as NotificationPermission,
  });

  const { children, activities: firestoreActivities, chores, tasks, loading, error } = useDashboardData(user, uiState.isOffline);
  const alerts = useDashboardAlerts(user);

  // Profile nudge state
  const [showProfileNudge, setShowProfileNudge] = useState(false);

  // Check if user needs onboarding
  useEffect(() => {
    if (!loading && user) {
      const dbCompleted = userProfile?.preferences?.onboardingCompleted === true;
      const localCompleted = localStorage.getItem(`kivity_onboarding_${user.uid}`) === 'true';

      if (!dbCompleted && !localCompleted && children.length === 0 && firestoreActivities.length === 0 && !hasCoParents) {
        const timer = setTimeout(() => setShowOnboarding(true), 1000);
        return () => clearTimeout(timer);
      }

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
        await updateUserProfile(user.uid, { preferences: { onboardingCompleted: true } });
      } catch {
        // Non-critical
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

  // Activity filters
  const { uiActivities, getTodayActivities, getUpcomingActivities } = useActivityFilters(firestoreActivities, children);

  // Safari fix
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

  // Offline listeners
  useEffect(() => {
    const cleanup = setupOfflineListeners(
      () => {
        setUiState(prev => ({ ...prev, isOffline: false }));
        syncPendingChanges(async () => {}).catch(() => {});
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
                lastMessage: messages.length > 0 ? messages[messages.length - 1] : null,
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
    return () => { cancelled = true; };
  }, [user?.uid]);

  // Derived stats
  const activitiesToday = getTodayActivities(uiActivities).length;
  const tasksPending = tasks.filter(t => !t.isCompleted).length;

  const coParentStatus: 'synced' | 'pending' | 'none' =
    hasCoParents === false || hasCoParents === null
      ? 'none'
      : coParentPreviews.length > 0
        ? 'synced'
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

  const glassCardSx = glassCardStyle(theme) as Record<string, unknown>;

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
      {/* Bento stagger keyframes */}
      <GlobalStyles
        styles={{
          '@keyframes bentoFadeUp': {
            '0%': { opacity: 0, transform: 'translateY(12px)' },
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
        {/* BENTO GRID — CSS Grid with named areas */}
        <Box
          sx={{
            display: 'grid',
            gap: { xs: 1.5, sm: 2 },
            gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
            gridTemplateAreas: isMobile
              ? `
                "header"
                "alerts"
                "insights"
                "weekstrip"
                "children"
                "timeline"
                "todo"
                "messages"
              `
              : `
                "header     header"
                "alerts     alerts"
                "insights   insights"
                "weekstrip  weekstrip"
                "children   children"
                "timeline   todo"
                "messages   messages"
              `,
          }}
        >
          {/* HEADER (full-width merged hero+countdown) */}
          <Box sx={{ gridArea: 'header', animation: 'bentoFadeUp 0.3s ease-out both', animationDelay: '0s' }}>
            <ErrorBoundary>
              <DashboardHeader
                displayName={userProfile?.displayName?.split(' ')[0] || user?.email?.split('@')[0] || ''}
                activitiesToday={activitiesToday}
                tasksPending={tasksPending}
                coParentStatus={coParentStatus}
                loading={loading}
                activities={firestoreActivities}
                children={children}
              />
            </ErrorBoundary>
          </Box>

          {/* ALERTS */}
          <Box sx={{ gridArea: 'alerts', animation: 'bentoFadeUp 0.3s ease-out both', animationDelay: '0.03s' }}>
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
                    onClick={() => { setShowProfileNudge(false); setShowOnboarding(true); }}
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

          {/* WEEK INSIGHTS */}
          <Box sx={{ gridArea: 'insights', animation: 'bentoFadeUp 0.3s ease-out both', animationDelay: '0.05s' }}>
            <WeekInsightsWidget
              activities={firestoreActivities}
              conflicts={alerts.conflicts}
              children={children}
            />
          </Box>

          {/* WEEK STRIP */}
          <Box sx={{ gridArea: 'weekstrip', animation: 'bentoFadeUp 0.3s ease-out both', animationDelay: '0.07s' }}>
            <WeekStrip
              activities={firestoreActivities}
              children={children}
              onDayClick={(d) => navigate(`/calendar?date=${d}`)}
            />
          </Box>

          {/* CHILDREN QUICK STATUS */}
          <Box sx={{ gridArea: 'children', animation: 'bentoFadeUp 0.3s ease-out both', animationDelay: '0.09s' }}>
            <ErrorBoundary>
              <Paper sx={{ ...glassCardSx, borderLeft: '4px solid #8B5CF6' }}>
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

          {/* ACTIVITY TIMELINE (merged today+upcoming) */}
          <Box sx={{ gridArea: 'timeline', animation: 'bentoFadeUp 0.3s ease-out both', animationDelay: '0.11s' }}>
            <ErrorBoundary>
              {loading ? (
                <Paper sx={glassCardSx}>
                  <Stack spacing={1}>
                    <Skeleton variant="rectangular" height={72} sx={{ borderRadius: '12px' }} />
                    <Skeleton variant="rectangular" height={72} sx={{ borderRadius: '12px' }} />
                    <Skeleton variant="rectangular" height={72} sx={{ borderRadius: '12px' }} />
                  </Stack>
                </Paper>
              ) : (
                <ActivityTimeline
                  todayActivities={getTodayActivities(uiActivities)}
                  upcomingActivities={getUpcomingActivities(uiActivities)}
                  loading={loading}
                  t={t}
                />
              )}
            </ErrorBoundary>
          </Box>

          {/* TODO SUMMARY (merged tasks+chores) */}
          <Box sx={{ gridArea: 'todo', animation: 'bentoFadeUp 0.3s ease-out both', animationDelay: '0.13s' }}>
            <ErrorBoundary>
              {loading ? (
                <Paper sx={glassCardSx}>
                  <Stack spacing={1}>
                    <Skeleton variant="rectangular" height={80} sx={{ borderRadius: '12px' }} />
                    <Skeleton variant="rectangular" height={80} sx={{ borderRadius: '12px' }} />
                  </Stack>
                </Paper>
              ) : (
                <TodoSummaryWidget
                  tasks={tasks}
                  chores={chores}
                  childrenList={children}
                  t={t}
                />
              )}
            </ErrorBoundary>
          </Box>

          {/* MESSAGES PREVIEW */}
          <Box sx={{ gridArea: 'messages', animation: 'bentoFadeUp 0.3s ease-out both', animationDelay: '0.15s' }}>
            <ErrorBoundary>
              <MessagesPreviewWidget
                coParentPreviews={coParentPreviews}
                messagesLoading={messagesLoading}
                hasCoParents={hasCoParents}
                pendingInvites={alerts.pendingInvites}
                userDisplayName={user?.displayName || ''}
                userEmail={user?.email || ''}
                onOpenInviteModal={() => setInviteModalOpen(true)}
                getRelativeTime={getRelativeTime}
                t={t}
                glassCardSx={glassCardSx}
              />
            </ErrorBoundary>
          </Box>
        </Box>
      </Box>

      {/* SpeedDial FAB replacing Quick Actions column */}
      <DashboardQuickFab />

      {/* Onboarding Wizard */}
      <OnboardingWizard
        open={showOnboarding}
        onClose={handleOnboardingClose}
        onComplete={handleOnboardingComplete}
        onRefreshProfile={() => {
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
