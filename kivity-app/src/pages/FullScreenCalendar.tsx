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
  const isDarkMode = theme.palette.mode === 'dark';

  const [activities, setActivities] = useState<Activity[]>([]);
  const [children, setChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());

  // Convert activities to calendar format
  const calendarActivities = activities.map(activity => ({
    id: activity.id || '',
    title: activity.title,
    date: activity.date,
    startTime: activity.startTime || '',
    endTime: activity.endTime || '',
    children: activity.children || (activity.childId ? [activity.childId] : []),
    location: activity.location,
    notes: activity.notes,
    isRecurring: activity.isRecurring,
    recurrence: activity.recurrence,
  }));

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
          bgcolor: isDarkMode ? '#121212' : '#ffffff',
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
        bgcolor: isDarkMode ? '#121212' : '#ffffff',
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
          borderBottom: `1px solid ${alpha(isDarkMode ? '#ffffff' : '#000000', 0.1)}`,
          bgcolor: isDarkMode ? '#1e1e1e' : '#f5f5f5',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <IconButton
            onClick={() => navigate('/calendar')}
            sx={{
              color: isDarkMode ? '#ffffff' : '#000000',
              '&:hover': {
                bgcolor: alpha(isDarkMode ? '#ffffff' : '#000000', 0.1),
              },
            }}
          >
            <CloseIcon />
          </IconButton>
          <Typography
            variant="h5"
            sx={{
              fontWeight: 700,
              color: isDarkMode ? '#ffffff' : '#000000',
              fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
            }}
          >
            {format(currentDate, 'MMMM yyyy')}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconButton
            onClick={() => setCurrentDate(subMonths(currentDate, 1))}
            sx={{
              color: isDarkMode ? '#ffffff' : '#000000',
              '&:hover': {
                bgcolor: alpha(isDarkMode ? '#ffffff' : '#000000', 0.1),
              },
            }}
          >
            <ChevronLeftIcon />
          </IconButton>
          <IconButton
            onClick={() => setCurrentDate(new Date())}
            sx={{
              color: isDarkMode ? '#ffffff' : '#000000',
              px: 2,
              '&:hover': {
                bgcolor: alpha(isDarkMode ? '#ffffff' : '#000000', 0.1),
              },
            }}
          >
            Today
          </IconButton>
          <IconButton
            onClick={() => setCurrentDate(addMonths(currentDate, 1))}
            sx={{
              color: isDarkMode ? '#ffffff' : '#000000',
              '&:hover': {
                bgcolor: alpha(isDarkMode ? '#ffffff' : '#000000', 0.1),
              },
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
            display: 'none', // Hide default header, we have custom one
          },
          '& .fc-daygrid-day': {
            minHeight: isMobile ? '80px' : '120px',
            cursor: 'pointer',
            transition: 'background-color 0.2s ease',
            '&:hover': {
              bgcolor: alpha(theme.palette.primary.main, 0.1),
            },
          },
          '& .fc-daygrid-day-number': {
            fontSize: isMobile ? '0.9rem' : '1.1rem',
            fontWeight: 600,
            padding: isMobile ? '4px' : '8px',
          },
          '& .fc-day-today': {
            bgcolor: alpha(theme.palette.primary.main, 0.15),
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
            bgcolor: isDarkMode ? '#1a1a1a' : '#fafafa',
          },
          '& .fc-scrollgrid': {
            border: 'none',
          },
          '& .fc-col-header-cell': {
            bgcolor: isDarkMode ? '#1e1e1e' : '#f5f5f5',
            border: 'none',
            padding: isMobile ? '8px 4px' : '12px 8px',
            fontSize: isMobile ? '0.85rem' : '1rem',
            fontWeight: 600,
            color: isDarkMode ? '#ffffff' : '#000000',
          },
          '& .fc-daygrid-day-frame': {
            border: `1px solid ${alpha(isDarkMode ? '#ffffff' : '#000000', 0.1)}`,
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
