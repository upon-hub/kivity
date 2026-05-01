import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Box,
  Paper,
  Typography,
  List,
  Button,
  ToggleButtonGroup,
  ToggleButton,
  useTheme,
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
  date?: string;
  assignedParentId?: string;
  assignedParentName?: string;
}

interface ActivityTimelineProps {
  todayActivities: Activity[];
  upcomingActivities: Activity[];
  loading: boolean;
  t: (key: string) => string;
}

export const ActivityTimeline: React.FC<ActivityTimelineProps> = ({
  todayActivities,
  upcomingActivities,
  loading,
  t,
}) => {
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';

  // Default to "today" if there are activities today, else "upcoming"
  const [tab, setTab] = useState<'today' | 'upcoming'>(
    todayActivities.length > 0 ? 'today' : 'upcoming'
  );

  const activities = tab === 'today' ? todayActivities : upcomingActivities;
  const maxItems = 5;
  const displayed = activities.slice(0, maxItems);

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2, sm: 3 },
        borderRadius: '16px',
        background: isDarkMode
          ? 'linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.05) 100%)'
          : 'linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%)',
        border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'}`,
        backdropFilter: 'blur(20px)',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Header with toggle */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
        <ToggleButtonGroup
          value={tab}
          exclusive
          onChange={(_, v) => { if (v) setTab(v); }}
          size="small"
          aria-label="Activity time range"
          sx={{
            '& .MuiToggleButton-root': {
              textTransform: 'none',
              fontWeight: 600,
              fontSize: '0.8rem',
              px: 1.5,
              py: 0.5,
              borderRadius: '8px !important',
              border: 'none',
              color: theme.palette.text.secondary,
              '&.Mui-selected': {
                bgcolor: alpha(theme.palette.primary.main, isDarkMode ? 0.2 : 0.1),
                color: theme.palette.primary.main,
                '&:hover': {
                  bgcolor: alpha(theme.palette.primary.main, isDarkMode ? 0.25 : 0.15),
                },
              },
            },
          }}
        >
          <ToggleButton value="today">
            Today ({todayActivities.length})
          </ToggleButton>
          <ToggleButton value="upcoming">
            Upcoming ({upcomingActivities.length})
          </ToggleButton>
        </ToggleButtonGroup>
        <Button
          component={Link}
          to={tab === 'today' ? '/activities' : '/calendar'}
          endIcon={<ArrowIcon />}
          sx={{ textTransform: 'none', fontSize: '0.8rem', fontWeight: 600 }}
        >
          {t('dashboard.viewAll')}
        </Button>
      </Box>

      {/* Content */}
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <Typography variant="body2" color="text.secondary">{t('common.loading')}</Typography>
        </Box>
      ) : displayed.length > 0 ? (
        <>
          {tab === 'upcoming' && (
            <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
              {t('upcoming.next14days')} ({upcomingActivities.length} {upcomingActivities.length === 1 ? t('upcoming.activity') : t('upcoming.activities')})
            </Typography>
          )}
          <Box
            sx={{
              borderLeft: '2px solid',
              borderColor: alpha(theme.palette.primary.main, 0.15),
              pl: 2, ml: 1,
              flex: 1,
              overflow: 'auto',
              maxHeight: 320,
            }}
          >
            <List disablePadding>
              {displayed.map(activity => (
                <ActivityCard
                  key={activity.id}
                  activity={activity}
                  isDarkMode={isDarkMode}
                  t={t}
                />
              ))}
            </List>
          </Box>
          {activities.length > maxItems && (
            <Button
              component={Link}
              to={tab === 'today' ? '/activities' : '/calendar'}
              size="small"
              sx={{ textTransform: 'none', mt: 1, alignSelf: 'flex-start' }}
            >
              +{activities.length - maxItems} {t('upcoming.moreActivities')}
            </Button>
          )}
        </>
      ) : (
        <Box
          sx={{
            flex: 1, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            py: 3, textAlign: 'center',
          }}
        >
          <Typography sx={{ fontSize: '2rem', mb: 1, lineHeight: 1 }}>
            {tab === 'today' ? '📅' : '⏰'}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {tab === 'today' ? t('dashboard.noActivitiesToday') : t('dashboard.noUpcomingActivities')}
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
