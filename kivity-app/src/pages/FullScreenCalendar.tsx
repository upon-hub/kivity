import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  IconButton,
  Typography,
  useTheme,
  useMediaQuery,
  alpha,
} from '@mui/material';
import {
  Close as CloseIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { getAllAccessibleChildProfiles } from '../services/childProfileService';
import { getAllAccessibleActivities } from '../services/activityService';
import { Activity } from '../types/activity';
import { Child } from '../types/child';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameMonth, isSameDay, addMonths, subMonths } from 'date-fns';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import { useCalendarEvents } from '../hooks/useCalendarEvents';

const FullScreenCalendar: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const theme = useTheme();
  const navigate = useNavigate();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const [activities, setActivities] = useState<Activity[]>([]);
  const [children, setChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());

  // Convert activities to calendar format
  const calendarActivities = activities.map(activity => ({
    ...activity,
    children: activity.children || (activity.childId ? [activity.childId] : []),
  } as Activity));

  const calendarEvents = useCalendarEvents(calendarActivities, children);

  useEffect(() => {
    const loadData = async () => {
      if (!user) {
        navigate('/');
        return;
      }

      try {
        setLoading(true);
        const [childProfiles, activityList] = await Promise.all([
          getAllAccessibleChildProfiles(user.uid),
          getAllAccessibleActivities(user.uid)
        ]);
        setChildren(childProfiles);
        setActivities(activityList);
      } catch (error) {
        console.error('Error loading calendar data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [user, navigate]);

  const handleEventClick = (info: any) => {
    const activity = activities.find(a => a.id === info.event.id);
    if (activity) {
      navigate('/activities', { state: { editActivity: activity } });
    }
  };

  const handleDateClick = (info: any) => {
    navigate('/activities', { state: { newActivityDate: info.dateStr } });
  };

  if (loading) {
    return (
      <Box
        sx={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: theme.palette.background.default,
          zIndex: 9999,
        }}
      >
        <Typography>Loading...</Typography>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        bgcolor: theme.palette.background.default,
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          p: { xs: 2, md: 3 },
          borderBottom: `1px solid ${theme.palette.divider}`,
          bgcolor: theme.palette.background.paper,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <IconButton
            onClick={() => navigate('/calendar')}
            sx={{
              color: theme.palette.text.primary,
              '&:hover': {
                bgcolor: alpha(theme.palette.text.primary, 0.08),
              },
            }}
          >
            <CloseIcon />
          </IconButton>
          <Typography
            variant="h5"
            sx={{
              fontWeight: 700,
              color: theme.palette.text.primary,
            }}
          >
            {format(currentDate, 'MMMM yyyy')}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconButton
            onClick={() => setCurrentDate(subMonths(currentDate, 1))}
            sx={{
              color: theme.palette.text.primary,
              '&:hover': { bgcolor: alpha(theme.palette.text.primary, 0.08) },
            }}
          >
            <ChevronLeftIcon />
          </IconButton>
          <IconButton
            onClick={() => setCurrentDate(new Date())}
            sx={{
              color: theme.palette.primary.main,
              fontWeight: 600,
              px: 2,
              '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.08) },
            }}
          >
            Today
          </IconButton>
          <IconButton
            onClick={() => setCurrentDate(addMonths(currentDate, 1))}
            sx={{
              color: theme.palette.text.primary,
              '&:hover': { bgcolor: alpha(theme.palette.text.primary, 0.08) },
            }}
          >
            <ChevronRightIcon />
          </IconButton>
        </Box>
      </Box>

      {/* Calendar */}
      <Box
        sx={{
          flex: 1,
          overflow: 'auto',
          p: { xs: 1, md: 3 },
          '& .fc': {
            height: '100%',
            fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
          },
          '& .fc-header-toolbar': {
            display: 'none',
          },
          '& .fc-daygrid-day': {
            minHeight: isMobile ? '80px' : '120px',
            cursor: 'pointer',
            transition: 'background-color 0.2s ease',
            '&:hover': {
              bgcolor: alpha(theme.palette.primary.main, 0.06),
            },
          },
          '& .fc-daygrid-day-number': {
            fontSize: isMobile ? '0.9rem' : '1.1rem',
            fontWeight: 600,
            padding: isMobile ? '4px' : '8px',
            color: theme.palette.text.primary,
          },
          '& .fc-day-today': {
            bgcolor: `${alpha(theme.palette.primary.main, 0.1)} !important`,
            '& .fc-daygrid-day-number': {
              color: theme.palette.primary.main,
            },
          },
          '& .fc-event': {
            borderRadius: '6px',
            border: 'none',
            padding: isMobile ? '2px 4px' : '4px 6px',
            fontSize: isMobile ? '0.7rem' : '0.85rem',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            '&:hover': {
              transform: 'scale(1.05)',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)',
            },
          },
          '& .fc-daygrid-event': {
            margin: '2px 0',
          },
          '& .fc-day-other': {
            bgcolor: alpha(theme.palette.background.default, 0.6),
          },
          '& .fc-scrollgrid': {
            border: 'none',
          },
          '& .fc-col-header-cell': {
            bgcolor: theme.palette.background.paper,
            border: 'none',
            padding: isMobile ? '8px 4px' : '12px 8px',
            fontSize: isMobile ? '0.85rem' : '1rem',
            fontWeight: 600,
            color: theme.palette.text.secondary,
          },
          '& .fc-daygrid-day-frame': {
            border: `1px solid ${theme.palette.divider}`,
          },
        }}
      >
        <FullCalendar
          plugins={[dayGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          initialDate={currentDate}
          events={calendarEvents}
          eventClick={handleEventClick}
          dateClick={handleDateClick}
          headerToolbar={false}
          height="auto"
          dayMaxEvents={3}
          moreLinkClick="popover"
          eventDisplay="block"
          eventTimeFormat={{
            hour: 'numeric',
            minute: '2-digit',
            meridiem: 'short',
          }}
        />
      </Box>
    </Box>
  );
};

export default FullScreenCalendar;
