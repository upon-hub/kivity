import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Paper,
  Typography,
  Chip,
  Skeleton,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  Timer as TimerIcon,
  LocationOn as LocationIcon,
  Schedule as ScheduleIcon,
  NotificationsActive as AlertIcon,
} from '@mui/icons-material';
import { Activity } from '../../types/activity';
import { Child } from '../../types/child';
import { useLanguage } from '../../contexts/LanguageContext';

interface DashboardHeaderProps {
  displayName: string;
  activitiesToday: number;
  tasksPending: number;
  coParentStatus: 'synced' | 'pending' | 'none';
  loading: boolean;
  activities: Activity[];
  children: Child[];
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  displayName,
  activitiesToday,
  tasksPending,
  coParentStatus,
  loading,
  activities,
  children: childrenList,
}) => {
  const theme = useTheme();
  const { t } = useLanguage();
  const isDarkMode = theme.palette.mode === 'dark';
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const today = new Date().toLocaleDateString('en-NZ', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  // --- Countdown logic (from NextActivityCountdown) ---
  const [timeRemaining, setTimeRemaining] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
  } | null>(null);
  const [isStartingSoon, setIsStartingSoon] = useState(false);

  const nextActivity = useMemo(() => {
    const now = new Date();
    const upcoming = activities
      .filter(activity => {
        const datePart = activity.date.split('T')[0];
        const activityDateTime = new Date(`${datePart}T${activity.startTime || '00:00'}`);
        return activityDateTime > now && activity.status !== 'cancelled' && activity.status !== 'completed';
      })
      .sort((a, b) => {
        const dateA = new Date(`${a.date.split('T')[0]}T${a.startTime || '00:00'}`);
        const dateB = new Date(`${b.date.split('T')[0]}T${b.startTime || '00:00'}`);
        return dateA.getTime() - dateB.getTime();
      });
    return upcoming[0] || null;
  }, [activities]);

  const activityChildren = useMemo(() => {
    if (!nextActivity) return [];
    const childIds = nextActivity.children?.length
      ? nextActivity.children
      : nextActivity.childId
        ? [nextActivity.childId]
        : [];
    return childIds
      .map(id => childrenList.find(c => c.id === id))
      .filter(Boolean) as Child[];
  }, [nextActivity, childrenList]);

  useEffect(() => {
    if (!nextActivity) {
      setTimeRemaining(null);
      return;
    }

    const updateCountdown = () => {
      const now = new Date();
      const datePart = nextActivity.date.split('T')[0];
      const activityDateTime = new Date(`${datePart}T${nextActivity.startTime || '00:00'}`);
      const diff = activityDateTime.getTime() - now.getTime();

      if (diff <= 0) {
        setTimeRemaining(null);
        setIsStartingSoon(false);
        return;
      }

      setTimeRemaining({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((diff % (1000 * 60)) / 1000),
      });
      setIsStartingSoon(diff < 30 * 60 * 1000);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [nextActivity]);

  const formatTimeUnit = (value: number, unit: string) => (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 36 }}>
      <Typography
        variant="h5"
        sx={{
          fontWeight: 700,
          color: isStartingSoon ? '#FF5722' : theme.palette.primary.main,
          fontSize: { xs: '1.1rem', sm: '1.25rem' },
          fontFamily: 'monospace',
          lineHeight: 1,
        }}
      >
        {String(value).padStart(2, '0')}
      </Typography>
      <Typography variant="caption" sx={{ color: theme.palette.text.secondary, textTransform: 'uppercase', fontSize: '0.6rem', fontWeight: 600 }}>
        {unit}
      </Typography>
    </Box>
  );

  const colonSep = (
    <Typography sx={{ color: theme.palette.text.secondary, fontWeight: 300, fontSize: '1.1rem', lineHeight: 1 }}>:</Typography>
  );

  // --- Render ---
  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2, sm: 2.5 },
        borderRadius: '20px',
        background: isDarkMode
          ? `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.18)} 0%, ${alpha(theme.palette.primary.main, 0.05)} 60%, transparent 100%)`
          : `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.10)} 0%, ${alpha(theme.palette.primary.main, 0.03)} 60%, transparent 100%)`,
        border: `1px solid ${isDarkMode
          ? alpha(theme.palette.primary.main, 0.2)
          : alpha(theme.palette.primary.main, 0.12)}`,
        position: 'relative',
        overflow: 'hidden',
        ...(isStartingSoon && {
          borderColor: alpha('#FF5722', 0.3),
        }),
      }}
    >
      {/* Urgent pulse bar */}
      {isStartingSoon && (
        <Box
          sx={{
            position: 'absolute', top: 0, left: 0, right: 0, height: '3px',
            background: 'linear-gradient(90deg, #FF5722 0%, #FF9800 50%, #FF5722 100%)',
            animation: 'pulse 2s infinite',
          }}
        />
      )}

      {loading ? (
        <Box sx={{ display: 'flex', gap: 3, flexDirection: { xs: 'column', md: 'row' } }}>
          <Box sx={{ flex: 1 }}>
            <Skeleton variant="text" width="45%" height={32} sx={{ mb: 0.5 }} />
            <Skeleton variant="text" width="55%" height={20} sx={{ mb: 1 }} />
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Skeleton variant="rounded" width={110} height={24} sx={{ borderRadius: '8px' }} />
              <Skeleton variant="rounded" width={90} height={24} sx={{ borderRadius: '8px' }} />
            </Box>
          </Box>
          <Skeleton variant="rounded" width={isMobile ? '100%' : 240} height={60} sx={{ borderRadius: '12px' }} />
        </Box>
      ) : (
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            alignItems: { xs: 'stretch', md: 'center' },
            gap: { xs: 2, md: 3 },
          }}
        >
          {/* Left: Greeting + date + stat chips */}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              variant="h5"
              sx={{
                fontWeight: 700, lineHeight: 1.2, mb: 0.25,
                color: theme.palette.text.primary,
                fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
              }}
            >
              {getGreeting()}{displayName ? `, ${displayName}` : ''}
            </Typography>
            <Typography variant="body2" sx={{ color: theme.palette.text.secondary, mb: 1, fontWeight: 500 }}>
              {today}
            </Typography>
            <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', alignItems: 'center' }}>
              <Chip
                size="small"
                label={`${activitiesToday} ${activitiesToday === 1 ? 'activity' : 'activities'} today`}
                sx={{
                  bgcolor: alpha(theme.palette.primary.main, isDarkMode ? 0.2 : 0.1),
                  color: theme.palette.primary.main,
                  fontWeight: 600, borderRadius: '8px',
                  border: `1px solid ${alpha(theme.palette.primary.main, 0.25)}`,
                }}
              />
              {tasksPending > 0 && (
                <Chip
                  size="small"
                  label={`${tasksPending} ${tasksPending === 1 ? 'task' : 'tasks'} pending`}
                  sx={{
                    bgcolor: alpha(theme.palette.warning.main, isDarkMode ? 0.2 : 0.1),
                    color: theme.palette.warning.main,
                    fontWeight: 600, borderRadius: '8px',
                    border: `1px solid ${alpha(theme.palette.warning.main, 0.25)}`,
                  }}
                />
              )}
              {coParentStatus === 'synced' && (
                <Chip
                  size="small"
                  label="Co-parent synced"
                  sx={{
                    bgcolor: alpha('#10B981', isDarkMode ? 0.2 : 0.1),
                    color: '#10B981',
                    fontWeight: 600, borderRadius: '8px',
                    border: `1px solid ${alpha('#10B981', 0.25)}`,
                  }}
                />
              )}
              {coParentStatus === 'pending' && (
                <Chip
                  size="small"
                  label="Co-parent invite pending"
                  sx={{
                    bgcolor: alpha(theme.palette.warning.main, isDarkMode ? 0.2 : 0.1),
                    color: theme.palette.warning.main,
                    fontWeight: 600, borderRadius: '8px',
                    border: `1px solid ${alpha(theme.palette.warning.main, 0.25)}`,
                  }}
                />
              )}
            </Box>
          </Box>

          {/* Right: Countdown (condensed) */}
          {nextActivity && timeRemaining ? (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: { xs: 'flex-start', md: 'flex-end' },
                flexShrink: 0,
                minWidth: { md: 220 },
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.5 }}>
                <TimerIcon sx={{ fontSize: 16, color: isStartingSoon ? '#FF5722' : theme.palette.primary.main }} />
                <Typography variant="caption" sx={{ fontWeight: 600, color: theme.palette.text.secondary, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  {t('countdown.whatsNext')}
                </Typography>
                {isStartingSoon && (
                  <Chip
                    icon={<AlertIcon sx={{ fontSize: '14px !important' }} />}
                    label={t('countdown.startingSoon')}
                    size="small"
                    sx={{
                      height: 20, fontSize: '0.65rem',
                      backgroundColor: alpha('#FF5722', 0.15),
                      color: '#FF5722', fontWeight: 600,
                      '& .MuiChip-icon': { ml: 0.5 },
                    }}
                  />
                )}
              </Box>
              <Typography
                variant="subtitle2"
                sx={{ fontWeight: 700, color: theme.palette.text.primary, mb: 0.5, maxWidth: 220 }}
                noWrap
              >
                {nextActivity.title}
              </Typography>
              {activityChildren.length > 0 && (
                <Box sx={{ display: 'flex', gap: 0.5, mb: 0.75 }}>
                  {activityChildren.slice(0, 3).map(child => (
                    <Chip
                      key={child.id}
                      label={child.name}
                      size="small"
                      sx={{
                        height: 20, fontSize: '0.65rem',
                        backgroundColor: alpha(child.colorCode || '#06B6D4', 0.15),
                        color: child.colorCode || '#06B6D4',
                        fontWeight: 500,
                      }}
                    />
                  ))}
                </Box>
              )}
              {/* Timer digits */}
              <Box
                sx={{
                  display: 'flex', alignItems: 'center', gap: 0.5,
                  p: 1, borderRadius: '10px',
                  bgcolor: alpha(isStartingSoon ? '#FF5722' : theme.palette.primary.main, 0.06),
                }}
                role="timer"
                aria-live="polite"
                aria-label={`${timeRemaining.days} days ${timeRemaining.hours} hours ${timeRemaining.minutes} minutes remaining`}
              >
                {timeRemaining.days > 0 && (
                  <>
                    {formatTimeUnit(timeRemaining.days, t('countdown.days'))}
                    {colonSep}
                  </>
                )}
                {formatTimeUnit(timeRemaining.hours, t('countdown.hours'))}
                {colonSep}
                {formatTimeUnit(timeRemaining.minutes, t('countdown.mins'))}
                {colonSep}
                {formatTimeUnit(timeRemaining.seconds, t('countdown.secs'))}
              </Box>
              {/* Time + location */}
              <Box sx={{ display: 'flex', gap: 1.5, mt: 0.5, color: theme.palette.text.secondary }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
                  <ScheduleIcon sx={{ fontSize: 12 }} />
                  <Typography variant="caption" sx={{ fontSize: '0.7rem' }}>
                    {nextActivity.startTime} - {nextActivity.endTime}
                  </Typography>
                </Box>
                {nextActivity.location && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
                    <LocationIcon sx={{ fontSize: 12 }} />
                    <Typography variant="caption" noWrap sx={{ fontSize: '0.7rem', maxWidth: 120 }}>
                      {nextActivity.location}
                    </Typography>
                  </Box>
                )}
              </Box>
            </Box>
          ) : !loading && (
            <Box
              sx={{
                display: 'flex', alignItems: 'center', gap: 1,
                p: 1.5, borderRadius: '10px',
                bgcolor: alpha(theme.palette.text.secondary, 0.04),
                flexShrink: 0,
              }}
            >
              <TimerIcon sx={{ fontSize: 20, color: theme.palette.text.disabled }} />
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
                {t('countdown.noUpcoming')}
              </Typography>
            </Box>
          )}
        </Box>
      )}
    </Paper>
  );
};

export default DashboardHeader;
