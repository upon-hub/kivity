import React from 'react';
import {
  Box,
  Paper,
  Typography,
  Grid,
  Avatar,
  useTheme
} from '@mui/material';
import {
  TrendingUp as TrendingIcon,
  AccessTime as TimeIcon,
  Person as PersonIcon,
  CalendarMonth as CalendarIcon
} from '@mui/icons-material';

interface ActivityStats {
  thisWeekCount: number;
  totalHoursThisWeek: number;
  busiestChild: { name: string; count: number; color: string } | null;
  totalChildren: number;
}

interface ActivityStatsCardProps {
  stats: ActivityStats;
  t: (key: string) => string;
}

export const ActivityStatsCard: React.FC<ActivityStatsCardProps> = ({ stats, t }) => {
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';

  const statItems = [
    {
      icon: <CalendarIcon sx={{ fontSize: 24 }} />,
      label: 'This Week',
      value: stats.thisWeekCount,
      suffix: stats.thisWeekCount === 1 ? 'activity' : 'activities',
      color: '#06B6D4'
    },
    {
      icon: <TimeIcon sx={{ fontSize: 24 }} />,
      label: 'Scheduled Hours',
      value: stats.totalHoursThisWeek,
      suffix: 'hrs',
      color: '#8B5CF6'
    },
    {
      icon: <PersonIcon sx={{ fontSize: 24 }} />,
      label: 'Busiest Child',
      value: stats.busiestChild?.name || 'N/A',
      suffix: stats.busiestChild ? `(${stats.busiestChild.count})` : '',
      color: stats.busiestChild?.color || '#F472B6'
    },
    {
      icon: <TrendingIcon sx={{ fontSize: 24 }} />,
      label: 'Total Children',
      value: stats.totalChildren,
      suffix: stats.totalChildren === 1 ? 'child' : 'children',
      color: '#10B981'
    }
  ];

  return (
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
      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
        📊 Weekly Overview
      </Typography>

      <Grid container spacing={2}>
        {statItems.map((item, index) => (
          <Grid item xs={6} sm={3} key={index}>
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                p: 1.5,
                borderRadius: '12px',
                bgcolor: isDarkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                transition: 'transform 0.2s ease',
                '&:hover': {
                  transform: 'translateY(-2px)',
                }
              }}
            >
              <Avatar
                sx={{
                  bgcolor: `${item.color}20`,
                  color: item.color,
                  mb: 1,
                  width: 44,
                  height: 44
                }}
              >
                {item.icon}
              </Avatar>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                  color: item.color,
                  lineHeight: 1.2
                }}
              >
                {item.value}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
                {item.suffix}
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  color: isDarkMode ? '#9CA3AF' : '#666666',
                  fontWeight: 500,
                  mt: 0.5
                }}
              >
                {item.label}
              </Typography>
            </Box>
          </Grid>
        ))}
      </Grid>

      {stats.thisWeekCount === 0 && (
        <Box
          sx={{
            mt: 2,
            p: 2,
            borderRadius: '8px',
            bgcolor: isDarkMode ? 'rgba(255, 193, 7, 0.1)' : 'rgba(255, 193, 7, 0.08)',
            border: `1px solid ${isDarkMode ? 'rgba(255, 193, 7, 0.3)' : 'rgba(255, 193, 7, 0.2)'}`,
          }}
        >
          <Typography variant="body2" sx={{ color: '#F59E0B', fontWeight: 500 }}>
            No activities scheduled this week. Time to plan some activities!
          </Typography>
        </Box>
      )}
    </Paper>
  );
};
