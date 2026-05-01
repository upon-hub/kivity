import React from 'react';
import { Link } from 'react-router-dom';
import {
  Box,
  Paper,
  Typography,
  List,
  Button,
  useTheme
} from '@mui/material';
import { ArrowForward as ArrowIcon, Add as AddIcon } from '@mui/icons-material';
import { ActivityCard } from './ActivityCard';

interface Activity {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  location?: string;
  childName: string;
  childColor: string;
  status?: string;
}

interface UpcomingActivitiesProps {
  activities: Activity[];
  loading: boolean;
  t: (key: string) => string;
}

export const UpcomingActivities: React.FC<UpcomingActivitiesProps> = ({
  activities,
  loading,
  t
}) => {
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2, sm: 3 },
        borderRadius: '16px',
        borderLeft: '4px solid #06B6D4',
        background: isDarkMode
          ? 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)'
          : 'linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%)',
        border: `1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)'}`,
        backdropFilter: 'blur(20px)',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6" sx={{
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
          background: isDarkMode
            ? 'linear-gradient(135deg, #ffffff 0%, #e0e0e0 50%, #ffffff 100%)'
            : 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 50%, #EC4899 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
        }}>
          <span style={{ WebkitTextFillColor: 'initial' }}>⏰</span> {t('dashboard.upcomingActivities')}
        </Typography>
        <Button
          component={Link}
          to="/calendar"
          endIcon={<ArrowIcon />}
          sx={{ textTransform: 'none', fontSize: '0.875rem' }}
        >
          {t('dashboard.viewCalendar')}
        </Button>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <Typography variant="body2" color="text.secondary">
            {t('common.loading')}
          </Typography>
        </Box>
      ) : activities.length > 0 ? (
        <>
          <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
            {t('upcoming.next14days')} ({activities.length} {activities.length === 1 ? t('upcoming.activity') : t('upcoming.activities')})
          </Typography>
          <List sx={{ flex: 1, overflow: 'auto', maxHeight: { xs: 220, sm: 300 } }}>
            {activities.slice(0, 5).map((activity) => (
              <ActivityCard
                key={activity.id}
                activity={activity}
                isDarkMode={isDarkMode}
                t={t}
              />
            ))}
          </List>
          {activities.length > 5 && (
            <Button
              component={Link}
              to="/calendar"
              size="small"
              sx={{ textTransform: 'none', mt: 1 }}
            >
              +{activities.length - 5} {t('upcoming.moreActivities')}
            </Button>
          )}
        </>
      ) : (
        <Box
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            py: 4,
            textAlign: 'center',
          }}
        >
          <Box
            sx={{
              width: 60,
              height: 60,
              borderRadius: '50%',
              bgcolor: isDarkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.04)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mb: 2,
              fontSize: '1.5rem'
            }}
          >
            📅
          </Box>
          <Typography variant="body1" sx={{ fontWeight: 500, mb: 0.5 }}>
            {t('dashboard.noUpcomingActivities')}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {t('upcoming.noActivities')}
          </Typography>
          <Button
            component={Link}
            to="/activities"
            variant="contained"
            startIcon={<AddIcon />}
            sx={{
              textTransform: 'none',
              background: 'linear-gradient(45deg, #06B6D4 30%, #8B5CF6 90%)',
              borderRadius: '10px',
            }}
          >
            {t('dashboard.scheduleActivity')}
          </Button>
        </Box>
      )}
    </Paper>
  );
};
