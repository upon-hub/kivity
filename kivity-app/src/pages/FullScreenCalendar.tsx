import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Typography,
  useTheme,
  useMediaQuery,
  alpha,
  ToggleButton,
  ToggleButtonGroup,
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
import { format, addMonths, subMonths, addWeeks, subWeeks } from 'date-fns';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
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
  const [calView, setCalView] = useState<'dayGridMonth' | 'timeGridWeek'>('dayGridMonth');

  const calendarRef = useRef<FullCalendar>(null);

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

  const handlePrev = () => {
    const api = calendarRef.current?.getApi();
    if (api) {
      api.prev();
      setCurrentDate(api.getDate());
    } else {
      setCurrentDate(prev =>
        calView === 'dayGridMonth' ? subMonths(prev, 1) : subWeeks(prev, 1)
      );
    }
  };

  const handleNext = () => {
    const api = calendarRef.current?.getApi();
    if (api) {
      api.next();
      setCurrentDate(api.getDate());
    } else {
      setCurrentDate(prev =>
        calView === 'dayGridMonth' ? addMonths(prev, 1) : addWeeks(prev, 1)
      );
    }
  };

  const handleToday = () => {
    const api = calendarRef.current?.getApi();
    if (api) {
      api.today();
      setCurrentDate(api.getDate());
    } else {
      setCurrentDate(new Date());
    }
  };

  const handleViewChange = (_: React.MouseEvent<HTMLElement>, newView: 'dayGridMonth' | 'timeGridWeek' | null) => {
    if (!newView) return;
    setCalView(newView);
    const api = calendarRef.current?.getApi();
    if (api) {
      api.changeView(newView);
    }
  };

  const headerLabel = calView === 'dayGridMonth'
    ? format(currentDate, 'MMMM yyyy')
    : `Week of ${format(currentDate, 'MMM d, yyyy')}`;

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
          p: { xs: 1.5, md: 2 },
          borderBottom: `1px solid ${theme.palette.divider}`,
          bgcolor: theme.palette.background.paper,
          flexWrap: 'wrap',
          gap: 1,
        }}
      >
        {/* Left: close + title */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Button
            startIcon={<CloseIcon />}
            onClick={() => navigate('/calendar')}
            variant="outlined"
            size="small"
            sx={{ borderRadius: '6px' }}
          >
            Close
          </Button>
          <Typography variant="h6" sx={{ fontWeight: 700, color: theme.palette.text.primary }}>
            {headerLabel}
          </Typography>
        </Box>

        {/* Center: view toggle */}
        <ToggleButtonGroup
          value={calView}
          exclusive
          onChange={handleViewChange}
          size="small"
          sx={{ '& .MuiToggleButton-root': { borderRadius: '6px', px: 2 } }}
        >
          <ToggleButton value="dayGridMonth">Month</ToggleButton>
          <ToggleButton value="timeGridWeek">Week</ToggleButton>
        </ToggleButtonGroup>

        {/* Right: navigation */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Button
            startIcon={<ChevronLeftIcon />}
            onClick={handlePrev}
            variant="outlined"
            size="medium"
            sx={{ borderRadius: '6px', minWidth: 0 }}
          >
            {isMobile ? '' : 'Prev'}
          </Button>
          <Button
            onClick={handleToday}
            variant="outlined"
            size="medium"
            sx={{ borderRadius: '6px', color: theme.palette.primary.main }}
          >
            Today
          </Button>
          <Button
            endIcon={<ChevronRightIcon />}
            onClick={handleNext}
            variant="outlined"
            size="medium"
            sx={{ borderRadius: '6px', minWidth: 0 }}
          >
            {isMobile ? '' : 'Next'}
          </Button>
        </Box>
      </Box>

      {/* Calendar */}
      <Box
        sx={{
          flex: 1,
          overflow: 'hidden',
          p: { xs: 1, md: 2 },
          '& .fc': {
            height: '100%',
            fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
          },
          '& .fc-header-toolbar': {
            display: 'none',
          },
          '& .fc-daygrid-day': {
            minHeight: isMobile ? '80px' : '100px',
            cursor: 'pointer',
          },
          '& .fc-daygrid-day-number': {
            fontSize: isMobile ? '0.9rem' : '1rem',
            fontWeight: 600,
            padding: isMobile ? '4px' : '6px',
            color: theme.palette.text.primary,
          },
          '& .fc-day-today': {
            bgcolor: `${alpha(theme.palette.primary.main, 0.1)} !important`,
            '& .fc-daygrid-day-number': {
              color: theme.palette.primary.main,
            },
          },
          '& .fc-event': {
            borderRadius: '3px',
            border: 'none',
            padding: isMobile ? '1px 3px' : '2px 4px',
            fontSize: isMobile ? '0.7rem' : '0.8rem',
            cursor: 'pointer',
          },
          '& .fc-daygrid-event': {
            margin: '1px 0',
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
            padding: isMobile ? '6px 4px' : '8px',
            fontSize: isMobile ? '0.85rem' : '0.95rem',
            fontWeight: 600,
            color: theme.palette.text.secondary,
          },
          '& .fc-daygrid-day-frame': {
            border: `1px solid ${theme.palette.divider}`,
          },
          '& .fc-timegrid-slot': {
            height: '40px',
          },
        }}
      >
        <FullCalendar
          ref={calendarRef}
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView={calView}
          initialDate={currentDate}
          events={calendarEvents}
          eventClick={handleEventClick}
          dateClick={handleDateClick}
          headerToolbar={false}
          height="100%"
          dayMaxEvents={isMobile ? 2 : 4}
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
