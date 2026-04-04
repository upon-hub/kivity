import React from 'react';
import {
  Box,
  Paper,
  Typography,
  Grid,
  Avatar,
  useTheme,
  alpha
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

  // Smart Analysis Logic
  const getSmartInsights = () => {
    const insights = [];

    // Workload Analysis
    if (stats.totalHoursThisWeek > 15) {
      insights.push({
        type: 'warning',
        text: t('activityStats.highLoad'),
        color: '#F59E0B'
      });
    } else if (stats.totalHoursThisWeek > 0 && stats.totalHoursThisWeek < 5) {
      insights.push({
        type: 'info',
        text: t('activityStats.lightSchedule'),
        color: '#10B981'
      });
    }

    // Balance Analysis (Mock logic - would need real activity categories)
    const isBalanced = true; // Placeholder for logic
    if (isBalanced && stats.thisWeekCount > 0) {
      insights.push({
        type: 'success',
        text: t('activityStats.balanced'),
        color: '#8B5CF6'
      });
    }

    return insights;
  };

  const insights = getSmartInsights();

  const statItems = [
    {
      icon: <CalendarIcon sx={{ fontSize: 24 }} />,
      label: t('activityStats.thisWeek'),
      value: stats.thisWeekCount,
      suffix: stats.thisWeekCount === 1 ? t('activityStats.activity') : t('activityStats.activities'),
      color: '#06B6D4',
      bgGradient: 'linear-gradient(135deg, #06B6D4 0%, #3B82F6 100%)'
    },
    {
      icon: <TimeIcon sx={{ fontSize: 24 }} />,
      label: t('activityStats.scheduledHours'),
      value: stats.totalHoursThisWeek,
      suffix: t('activityStats.hrs'),
      color: '#8B5CF6',
      bgGradient: 'linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%)'
    },
    {
      icon: <PersonIcon sx={{ fontSize: 24 }} />,
      label: t('activityStats.mostActive'),
      value: stats.busiestChild?.name || t('activityStats.na'),
      suffix: stats.busiestChild ? `(${stats.busiestChild.count})` : '',
      color: stats.busiestChild?.color || '#F472B6',
      bgGradient: 'linear-gradient(135deg, #F472B6 0%, #FB7185 100%)'
    },
    {
      icon: <TrendingIcon sx={{ fontSize: 24 }} />,
      label: t('activityStats.totalChildren'),
      value: stats.totalChildren,
      suffix: stats.totalChildren === 1 ? t('activityStats.child') : t('activityStats.children'),
      color: '#10B981',
      bgGradient: 'linear-gradient(135deg, #10B981 0%, #34D399 100%)'
    }
  ];

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2,
        borderRadius: '24px',
        background: isDarkMode
          ? 'linear-gradient(135deg, rgba(30, 41, 59, 0.8) 0%, rgba(15, 23, 42, 0.9) 100%)'
          : 'white',
        border: `1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(241, 245, 249, 1)'}`,
        boxShadow: isDarkMode
          ? '0 10px 30px -10px rgba(0, 0, 0, 0.5)'
          : '0 10px 30px -10px rgba(0, 0, 0, 0.05)',
        backdropFilter: 'blur(20px)',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* Decorative gradient blob */}
      <Box sx={{
        position: 'absolute',
        top: -50,
        right: -50,
        width: 150,
        height: 150,
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(139, 92, 246, 0.1) 0%, rgba(139, 92, 246, 0) 70%)',
        zIndex: 0
      }} />

      <Typography variant="h6" sx={{
        fontWeight: 700,
        mb: 3,
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        position: 'relative',
        zIndex: 1,
        fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
        background: isDarkMode
          ? 'linear-gradient(135deg, #ffffff 0%, #e0e0e0 50%, #ffffff 100%)'
          : 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 50%, #EC4899 100%)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text',
      }}>
        <Box sx={{
          p: 0.8,
          borderRadius: '10px',
          bgcolor: alpha(theme.palette.primary.main, 0.1),
          color: theme.palette.primary.main,
          display: 'flex',
          // Reset text fill for icon container
          WebkitTextFillColor: 'initial',
          background: 'transparent'
        }}>
          <TrendingIcon fontSize="small" sx={{ color: theme.palette.primary.main }} />
        </Box>
        {t('activityStats.weeklyAnalysis')}
      </Typography>

      <Grid container spacing={2} sx={{ position: 'relative', zIndex: 1 }}>
        {statItems.map((item, index) => (
          <Grid item xs={6} sm={3} key={index}>
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                p: 2,
                borderRadius: '16px',
                bgcolor: isDarkMode ? 'rgba(255, 255, 255, 0.03)' : '#F8FAFC',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                border: '1px solid transparent',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  borderColor: alpha(item.color, 0.2),
                  bgcolor: isDarkMode ? alpha(item.color, 0.05) : '#FFFFFF',
                  boxShadow: `0 12px 24px -10px ${alpha(item.color, 0.3)}`
                }
              }}
            >
              <Box sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 40,
                height: 40,
                borderRadius: '12px',
                background: item.bgGradient,
                color: 'white',
                mb: 2,
                boxShadow: `0 4px 12px ${alpha(item.color, 0.4)}`
              }}>
                {React.cloneElement(item.icon, { fontSize: 'medium' })}
              </Box>

              <Typography
                variant="h4"
                sx={{
                  fontWeight: 700,
                  color: isDarkMode ? 'white' : '#1E293B',
                  letterSpacing: '-0.02em',
                  mb: 0.5
                }}
              >
                {item.value}
              </Typography>

              <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5, flexWrap: 'wrap' }}>
                <Typography variant="caption" sx={{ fontWeight: 600, color: item.color, fontSize: '0.75rem' }}>
                  {item.label}
                </Typography>
                {item.suffix && (
                  <Typography variant="caption" sx={{ color: theme.palette.text.secondary, fontSize: '0.7rem' }}>
                    {item.suffix}
                  </Typography>
                )}
              </Box>
            </Box>
          </Grid>
        ))}
      </Grid>

      {/* Smart Insights Section */}
      <Box sx={{ mt: 3, position: 'relative', zIndex: 1 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1.5, color: theme.palette.text.secondary }}>
          {t('activityStats.aiInsights')}
        </Typography>
        <Grid container spacing={2}>
          {insights.length > 0 ? insights.map((insight, idx) => (
            <Grid item xs={12} md={6} key={idx}>
              <Box sx={{
                p: 1.5,
                borderRadius: '12px',
                bgcolor: alpha(insight.color, 0.08),
                border: `1px solid ${alpha(insight.color, 0.15)}`,
                display: 'flex',
                alignItems: 'center',
                gap: 1.5
              }}>
                <Box sx={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  bgcolor: insight.color,
                  flexShrink: 0
                }} />
                <Typography variant="body2" sx={{ fontWeight: 500, color: isDarkMode ? '#E2E8F0' : '#475569' }}>
                  {insight.text}
                </Typography>
              </Box>
            </Grid>
          )) : (
            <Grid item xs={12}>
              <Typography variant="body2" color="text.secondary" fontStyle="italic">
                {t('activityStats.notEnoughData')}
              </Typography>
            </Grid>
          )}
        </Grid>
      </Box>

      {stats.thisWeekCount === 0 && (
        <Box
          sx={{
            mt: 2,
            p: 2,
            borderRadius: '12px',
            bgcolor: alpha('#F59E0B', 0.1),
            border: `1px solid ${alpha('#F59E0B', 0.2)}`,
            display: 'flex',
            alignItems: 'center',
            gap: 2
          }}
        >
          <Typography variant="body2" sx={{ color: '#D97706', fontWeight: 600 }}>
            {t('activityStats.noActivitiesWeek')}
          </Typography>
          <Typography variant="caption" sx={{ color: '#D97706', opacity: 0.8 }}>
            {t('activityStats.tapToAdd')}
          </Typography>
        </Box>
      )}
    </Paper>
  );
};
