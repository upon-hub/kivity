import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Typography,
  Paper,
  Avatar,
  Chip,
  useTheme,
  alpha,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  Timer as TimerIcon,
  LocationOn as LocationIcon,
  Schedule as ScheduleIcon,
  PlayArrow as StartIcon,
  NotificationsActive as AlertIcon
} from '@mui/icons-material';
import { Activity } from '../../types/activity';
import { Child } from '../../types/child';
import { useLanguage } from '../../contexts/LanguageContext';

interface NextActivityCountdownProps {
  activities: Activity[];
  children: Child[];
}

export const NextActivityCountdown: React.FC<NextActivityCountdownProps> = ({
  activities,
  children
}) => {
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';
  const { t } = useLanguage();
  const [timeRemaining, setTimeRemaining] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
  } | null>(null);
  const [isStartingSoon, setIsStartingSoon] = useState(false);

  // Find the next upcoming activity
  const nextActivity = useMemo(() => {
    const now = new Date();
    const upcomingActivities = activities
      .filter(activity => {
        // Extract just the date part (YYYY-MM-DD) to avoid double "T" issue
        const datePart = activity.date.split('T')[0];
        const activityDateTime = new Date(`${datePart}T${activity.startTime || '00:00'}`);
        return activityDateTime > now && activity.status !== 'cancelled' && activity.status !== 'completed';
      })
      .sort((a, b) => {
        const dateA = new Date(`${a.date.split('T')[0]}T${a.startTime || '00:00'}`);
        const dateB = new Date(`${b.date.split('T')[0]}T${b.startTime || '00:00'}`);
        return dateA.getTime() - dateB.getTime();
      });

    return upcomingActivities[0] || null;
  }, [activities]);

  // Get child info for the activity
  const activityChildren = useMemo(() => {
    if (!nextActivity) return [];
    const childIds = nextActivity.children?.length
      ? nextActivity.children
      : nextActivity.childId
      ? [nextActivity.childId]
      : [];
    return childIds
      .map(id => children.find(c => c.id === id))
      .filter(Boolean) as Child[];
  }, [nextActivity, children]);

  // Update countdown timer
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

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeRemaining({ days, hours, minutes, seconds });
      setIsStartingSoon(diff < 30 * 60 * 1000); // Less than 30 minutes
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, [nextActivity]);

  // Format time display
  const formatTimeUnit = (value: number, unit: string) => (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        minWidth: { xs: 44, sm: 52 }
      }}
    >
      <Typography
        variant="h4"
        sx={{
          fontWeight: 700,
          color: isStartingSoon ? '#FF5722' : theme.palette.primary.main,
          fontSize: { xs: '1.25rem', sm: '1.5rem' },
          fontFamily: 'monospace'
        }}
      >
        {String(value).padStart(2, '0')}
      </Typography>
      <Typography
        variant="caption"
        sx={{
          color: theme.palette.text.secondary,
          textTransform: 'uppercase',
          fontSize: '0.7rem',
          fontWeight: 600
        }}
      >
        {unit}
      </Typography>
    </Box>
  );

  // Count activities that are scheduled but marked as completed (data issue indicator)
  const completedFutureActivities = useMemo(() => {
    const now = new Date();
    return activities.filter(activity => {
      const datePart = activity.date.split('T')[0];
      const activityDateTime = new Date(`${datePart}T${activity.startTime || '00:00'}`);
      return activityDateTime > now && activity.status === 'completed';
    }).length;
  }, [activities]);

  if (!nextActivity || !timeRemaining) {
    return (
      <Paper
        sx={{
          p: { xs: 2, sm: 3 },
          borderRadius: '16px',
          height: '100%',
          background: isDarkMode
            ? alpha('#121212', 0.8)
            : 'linear-gradient(135deg, #ffffff 0%, #f5f5f5 100%)',
          boxShadow: isDarkMode
            ? '0 4px 20px rgba(0, 0, 0, 0.3)'
            : '0 4px 20px rgba(0, 0, 0, 0.08)',
          textAlign: 'center'
        }}
      >
        <TimerIcon sx={{ fontSize: 48, color: theme.palette.text.disabled, mb: 1 }} />
        <Typography variant="h6" color="text.secondary">
          {t('countdown.noUpcoming')}
        </Typography>
        <Typography variant="body2" color="text.disabled">
          {completedFutureActivities > 0
            ? `${completedFutureActivities} future activities are marked as completed`
            : t('countdown.createActivity')}
        </Typography>
      </Paper>
    );
  }

  return (
    <Paper
      sx={{
        p: { xs: 2, sm: 3 },
        borderRadius: '16px',
        height: '100%',
        background: isDarkMode
          ? alpha('#121212', 0.9)
          : 'linear-gradient(135deg, #ffffff 0%, #f0f9ff 100%)',
        boxShadow: isDarkMode
          ? '0 8px 32px rgba(0, 0, 0, 0.4)'
          : '0 8px 32px rgba(6, 182, 212, 0.15)',
        border: `2px solid ${alpha(
          isStartingSoon ? '#FF5722' : theme.palette.primary.main,
          0.2
        )}`,
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* Animated background for urgent activities */}
      {isStartingSoon && (
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '4px',
            background: 'linear-gradient(90deg, #FF5722 0%, #FF9800 50%, #FF5722 100%)',
            animation: 'urgentPulse 2s infinite',
            '@keyframes urgentPulse': {
              '0%, 100%': { opacity: 1 },
              '50%': { opacity: 0.5 }
            }
          }}
        />
      )}

      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          mb: 1.5
        }}
      >
        <Typography
          variant="subtitle1"
          sx={{
            fontWeight: 600,
            color: theme.palette.text.primary,
            display: 'flex',
            alignItems: 'center',
            gap: 1
          }}
        >
          <TimerIcon sx={{ color: isStartingSoon ? '#FF5722' : theme.palette.primary.main }} />
          {t('countdown.whatsNext')}
        </Typography>
        {isStartingSoon && (
          <Chip
            icon={<AlertIcon />}
            label={t('countdown.startingSoon')}
            size="small"
            sx={{
              backgroundColor: alpha('#FF5722', 0.15),
              color: '#FF5722',
              fontWeight: 600,
              animation: 'pulse 1.5s infinite',
              '@keyframes pulse': {
                '0%, 100%': { transform: 'scale(1)' },
                '50%': { transform: 'scale(1.05)' }
              }
            }}
          />
        )}
      </Box>

      {/* Activity Title */}
      <Typography
        variant="h5"
        sx={{
          fontWeight: 700,
          color: theme.palette.text.primary,
          mb: 1,
          fontSize: { xs: '1.25rem', sm: '1.5rem' }
        }}
      >
        {nextActivity.title}
      </Typography>

      {/* Children chips */}
      {activityChildren.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 2 }}>
          {activityChildren.map((child) => (
            <Chip
              key={child.id}
              label={child.name}
              size="small"
              sx={{
                backgroundColor: alpha(child.colorCode || '#06B6D4', 0.15),
                color: child.colorCode || '#06B6D4',
                fontWeight: 500,
                fontSize: '0.75rem'
              }}
            />
          ))}
        </Box>
      )}

      {/* Countdown Timer */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: { xs: 1, sm: 2 },
          my: 2,
          p: 2,
          backgroundColor: alpha(
            isStartingSoon ? '#FF5722' : theme.palette.primary.main,
            0.05
          ),
          borderRadius: '12px'
        }}
      >
        {timeRemaining.days > 0 && formatTimeUnit(timeRemaining.days, t('countdown.days'))}
        {formatTimeUnit(timeRemaining.hours, t('countdown.hours'))}
        <Typography
          variant="h4"
          sx={{
            color: theme.palette.text.secondary,
            fontWeight: 300,
            alignSelf: 'flex-start',
            mt: 0.5
          }}
        >
          :
        </Typography>
        {formatTimeUnit(timeRemaining.minutes, t('countdown.mins'))}
        <Typography
          variant="h4"
          sx={{
            color: theme.palette.text.secondary,
            fontWeight: 300,
            alignSelf: 'flex-start',
            mt: 0.5
          }}
        >
          :
        </Typography>
        {formatTimeUnit(timeRemaining.seconds, t('countdown.secs'))}
      </Box>

      {/* Activity Details */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          gap: 2,
          justifyContent: 'center',
          alignItems: 'center',
          color: theme.palette.text.secondary
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <ScheduleIcon sx={{ fontSize: '1rem' }} />
          <Typography variant="body2">
            {nextActivity.startTime} - {nextActivity.endTime}
          </Typography>
        </Box>
        {nextActivity.location && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <LocationIcon sx={{ fontSize: '1rem' }} />
            <Typography variant="body2">{nextActivity.location}</Typography>
          </Box>
        )}
      </Box>
    </Paper>
  );
};

export default NextActivityCountdown;
