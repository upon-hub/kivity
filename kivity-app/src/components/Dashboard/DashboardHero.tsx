import React from 'react';
import { Box, Paper, Typography, Chip, Skeleton, useTheme } from '@mui/material';
import { alpha } from '@mui/material/styles';

interface DashboardHeroProps {
  displayName: string;
  activitiesToday: number;
  tasksPending: number;
  coParentStatus: 'synced' | 'pending' | 'none';
  loading: boolean;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

const DashboardHero: React.FC<DashboardHeroProps> = ({
  displayName,
  activitiesToday,
  tasksPending,
  coParentStatus,
  loading,
}) => {
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';
  const today = new Date().toLocaleDateString('en-NZ', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2.5, sm: 3 },
        mb: 2,
        borderRadius: '20px',
        background: isDarkMode
          ? `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.18)} 0%, ${alpha(theme.palette.primary.main, 0.05)} 60%, transparent 100%)`
          : `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.10)} 0%, ${alpha(theme.palette.primary.main, 0.03)} 60%, transparent 100%)`,
        border: `1px solid ${isDarkMode
          ? alpha(theme.palette.primary.main, 0.2)
          : alpha(theme.palette.primary.main, 0.12)}`,
      }}
    >
      {loading ? (
        <Box>
          <Skeleton variant="text" width="45%" height={36} sx={{ mb: 1 }} />
          <Skeleton variant="text" width="65%" height={22} sx={{ mb: 1.5 }} />
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Skeleton variant="rounded" width={120} height={24} sx={{ borderRadius: '8px' }} />
            <Skeleton variant="rounded" width={100} height={24} sx={{ borderRadius: '8px' }} />
          </Box>
        </Box>
      ) : (
        <>
          <Typography
            variant="h5"
            sx={{
              fontWeight: 800,
              lineHeight: 1.2,
              mb: 0.5,
              color: theme.palette.text.primary,
              fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
            }}
          >
            {getGreeting()}{displayName ? `, ${displayName}` : ''} 👋
          </Typography>
          <Typography
            variant="body2"
            sx={{ color: theme.palette.text.secondary, mb: 1.5, fontWeight: 500 }}
          >
            {today}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            <Chip
              size="small"
              label={`${activitiesToday} ${activitiesToday === 1 ? 'activity' : 'activities'} today`}
              sx={{
                bgcolor: alpha(theme.palette.primary.main, isDarkMode ? 0.2 : 0.1),
                color: theme.palette.primary.main,
                fontWeight: 600,
                borderRadius: '8px',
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
                  fontWeight: 600,
                  borderRadius: '8px',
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
                  fontWeight: 600,
                  borderRadius: '8px',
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
                  fontWeight: 600,
                  borderRadius: '8px',
                  border: `1px solid ${alpha(theme.palette.warning.main, 0.25)}`,
                }}
              />
            )}
          </Box>
        </>
      )}
    </Paper>
  );
};

export default DashboardHero;
