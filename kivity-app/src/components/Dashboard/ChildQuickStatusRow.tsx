import React, { useMemo } from 'react';
import {
  Box,
  Typography,
  Avatar,
  CircularProgress,
  Chip,
  Skeleton,
  useTheme,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useNavigate } from 'react-router-dom';
import { Activity } from '../../types/activity';
import { Child } from '../../types/child';

interface ChildQuickStatusRowProps {
  children: Child[];
  activities: Activity[];
  loading: boolean;
  weeklyTargetHours?: number;
}

function getWeekBounds(): { weekStartStr: string; weekEndStr: string } {
  const today = new Date();
  const dayOfWeek = today.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() + diffToMonday);
  weekStart.setHours(0, 0, 0, 0);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);
  return {
    weekStartStr: weekStart.toISOString().slice(0, 10),
    weekEndStr: weekEnd.toISOString().slice(0, 10),
  };
}

function calculateWeeklyHours(
  childId: string,
  activities: Activity[],
  weekStartStr: string,
  weekEndStr: string
): number {
  return activities
    .filter(a =>
      (a.childId === childId || a.children?.includes(childId)) &&
      a.date >= weekStartStr &&
      a.date <= weekEndStr
    )
    .reduce((sum, a) => {
      if (!a.startTime || !a.endTime) return sum;
      const [sh, sm] = a.startTime.split(':').map(Number);
      const [eh, em] = a.endTime.split(':').map(Number);
      return sum + Math.max(0, (eh + em / 60) - (sh + sm / 60));
    }, 0);
}

function calculateStreak(childId: string, activities: Activity[]): number {
  const childActivities = activities.filter(
    a => a.childId === childId || a.children?.includes(childId)
  );
  if (childActivities.length === 0) return 0;

  let streak = 0;
  const base = new Date();
  base.setHours(0, 0, 0, 0);

  for (let offset = 0; offset < 8; offset++) {
    const weekStart = new Date(base);
    const dayOfWeek = base.getDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    weekStart.setDate(base.getDate() + diffToMonday - offset * 7);
    weekStart.setHours(0, 0, 0, 0);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);

    const ws = weekStart.toISOString().slice(0, 10);
    const we = weekEnd.toISOString().slice(0, 10);
    const hasActivity = childActivities.some(a => a.date >= ws && a.date <= we);

    if (hasActivity) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

function getNextActivity(childId: string, activities: Activity[]): Activity | null {
  const todayStr = new Date().toISOString().slice(0, 10);
  const upcoming = activities
    .filter(
      a =>
        (a.childId === childId || a.children?.includes(childId)) &&
        a.date >= todayStr
    )
    .sort((a, b) => {
      const dateCompare = a.date.localeCompare(b.date);
      if (dateCompare !== 0) return dateCompare;
      return (a.startTime || '').localeCompare(b.startTime || '');
    });
  return upcoming[0] ?? null;
}

function formatNextActivity(act: Activity | null): string {
  if (!act) return 'No upcoming';
  const date = new Date(act.date + 'T12:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((date.getTime() - today.getTime()) / 86400000);
  const when =
    diffDays === 0
      ? 'Today'
      : diffDays === 1
      ? 'Tomorrow'
      : date.toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' });
  return `${when} · ${act.title}`;
}

export const ChildQuickStatusRow: React.FC<ChildQuickStatusRowProps> = ({
  children,
  activities,
  loading,
  weeklyTargetHours = 10,
}) => {
  const theme = useTheme();
  const navigate = useNavigate();
  const isDarkMode = theme.palette.mode === 'dark';

  const childStats = useMemo(() => {
    const { weekStartStr, weekEndStr } = getWeekBounds();
    return children.map(child => {
      const id = child.id ?? '';
      const weeklyHours = calculateWeeklyHours(id, activities, weekStartStr, weekEndStr);
      const weeklyPercent = Math.min(100, Math.round((weeklyHours / weeklyTargetHours) * 100));
      const streak = calculateStreak(id, activities);
      const nextActivity = getNextActivity(id, activities);
      return { child, weeklyPercent, streak, nextActivity };
    });
  }, [children, activities, weeklyTargetHours]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', gap: 2, overflowX: 'auto', pb: 1 }}>
        {[0, 1, 2].map(i => (
          <Box key={i} sx={{ textAlign: 'center', minWidth: 72, flexShrink: 0 }}>
            <Skeleton variant="circular" width={56} height={56} sx={{ mx: 'auto', mb: 0.5 }} />
            <Skeleton variant="text" width={48} sx={{ mx: 'auto' }} />
            <Skeleton variant="text" width={64} sx={{ mx: 'auto' }} />
          </Box>
        ))}
      </Box>
    );
  }

  if (children.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
        No children yet
      </Typography>
    );
  }

  return (
    <Box sx={{ display: 'flex', gap: 2, overflowX: 'auto', pb: 1 }}>
      {childStats.map(({ child, weeklyPercent, streak, nextActivity }) => (
        <Box
          key={child.id}
          onClick={() => navigate('/children')}
          sx={{
            minWidth: 72,
            maxWidth: 90,
            textAlign: 'center',
            flexShrink: 0,
            cursor: 'pointer',
            '&:hover .cqsr-ring': {
              transform: 'scale(1.06)',
            },
          }}
        >
          {/* Ring + Avatar */}
          <Box
            className="cqsr-ring"
            sx={{
              position: 'relative',
              width: 56,
              height: 56,
              mx: 'auto',
              mb: 0.5,
              transition: 'transform 0.2s ease',
            }}
          >
            {/* Gray track */}
            <CircularProgress
              variant="determinate"
              value={100}
              size={56}
              thickness={3}
              sx={{
                color: alpha(
                  theme.palette.text.disabled,
                  isDarkMode ? 0.2 : 0.15
                ),
                position: 'absolute',
                top: 0,
                left: 0,
              }}
            />
            {/* Colored progress arc */}
            <CircularProgress
              variant="determinate"
              value={weeklyPercent}
              size={56}
              thickness={3}
              sx={{
                color: child.colorCode || theme.palette.primary.main,
                position: 'absolute',
                top: 0,
                left: 0,
              }}
            />
            {/* Avatar centered */}
            <Box
              sx={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
              }}
            >
              <Avatar
                sx={{
                  bgcolor: child.colorCode || theme.palette.primary.main,
                  width: 42,
                  height: 42,
                  fontSize: '1rem',
                  fontWeight: 700,
                  color: theme.palette.getContrastText(
                    child.colorCode || theme.palette.primary.main
                  ),
                }}
              >
                {child.name.charAt(0).toUpperCase()}
              </Avatar>
            </Box>
            {/* Streak badge */}
            {streak > 0 && (
              <Chip
                label={`🔥${streak}`}
                size="small"
                sx={{
                  position: 'absolute',
                  top: -4,
                  right: -8,
                  height: 18,
                  fontSize: '0.6rem',
                  fontWeight: 700,
                  bgcolor: alpha('#F97316', isDarkMode ? 0.25 : 0.15),
                  color: '#F97316',
                  border: `1px solid ${alpha('#F97316', 0.35)}`,
                  '& .MuiChip-label': { px: 0.5 },
                }}
              />
            )}
          </Box>

          <Typography
            variant="caption"
            sx={{
              display: 'block',
              fontWeight: 600,
              color: theme.palette.text.primary,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {child.name}
          </Typography>
          <Typography
            variant="caption"
            sx={{
              display: 'block',
              fontSize: '0.62rem',
              color: theme.palette.text.secondary,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {formatNextActivity(nextActivity)}
          </Typography>
        </Box>
      ))}
    </Box>
  );
};
