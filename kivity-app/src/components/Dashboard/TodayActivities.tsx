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
import { alpha } from '@mui/material/styles';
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

interface TodayActivitiesProps {
  activities: Activity[];
  loading: boolean;
  t: (key: string) => string;
}

export const TodayActivities: React.FC<TodayActivitiesProps> = ({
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
          <span style={{ WebkitTextFillColor: 'initial' }}>📅</span> {t('dashboard.todayActivities')}
        </Typography>
        <Button
          component={Link}
          to="/activities"
          endIcon={<ArrowIcon />}
          sx={{ textTransform: 'none', fontSize: '0.875rem' }}
        >
          {t('dashboard.viewAll')}
        </Button>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <Typography variant="body2" color="text.secondary">
            {t('common.loading')}
          </Typography>
        </Box>
      ) : activities.length > 0 ? (
        <Box
          sx={{
            borderLeft: '2px solid',
            borderColor: alpha(theme.palette.primary.main, 0.15),
            pl: 2,
            ml: 1,
            flex: 1,
            overflow: 'auto',
            maxHeight: { xs: 200, sm: 260 },
          }}
        >
          <List disablePadding>
            {activities.slice(0, 3).map((activity) => (
              <ActivityCard
                key={activity.id}
                activity={activity}
                isDarkMode={isDarkMode}
                t={t}
              />
            ))}
          </List>
        </Box>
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
          <Typography sx={{ fontSize: '2rem', mb: 1, lineHeight: 1 }}>📅</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {t('dashboard.noActivitiesToday')}
          </Typography>
          <Button
            component={Link}
            to="/activities"
            variant="outlined"
            startIcon={<AddIcon />}
            sx={{ textTransform: 'none' }}
          >
            {t('dashboard.addActivity')}
          </Button>
        </Box>
      )}
    </Paper>
  );
};
