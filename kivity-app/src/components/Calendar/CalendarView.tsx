import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Box,
  Paper,
  Typography,
  Grid,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  useMediaQuery,
  useTheme,
  alpha,
  Tooltip
} from '@mui/material';
import { Event as EventIcon } from '@mui/icons-material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { format, startOfWeek, endOfWeek, addDays, isWithinInterval } from 'date-fns';
import { Activity } from '../../types/activity';
import { Child } from '../../types/child';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { CalendarOptions } from '@fullcalendar/core';
import { useCalendarEvents, CalendarActivity } from '../../hooks/useCalendarEvents';
import { SimpleCalendar } from './SimpleCalendar';
import { formatDateForDisplay, formatDateKey } from '../../utils/calendarUtils';
import { useLanguage } from '../../contexts/LanguageContext';

interface CalendarViewProps {
  activities: CalendarActivity[];
  childProfiles: Child[];
  onEventClick?: (eventInfo: any) => void;
  onDateClick?: (dateInfo: any) => void;
  onEventDrop?: (eventInfo: any) => void;
  viewMode?: 'month' | 'week' | 'day' | 'list' | 'simple';
  selectedDate?: Date;
}

// Memoize the calendar component to prevent unnecessary re-renders
export const CalendarView = React.memo<CalendarViewProps>(({
  activities,
  childProfiles,
  onEventClick,
  onDateClick,
  onEventDrop,
  viewMode = 'month',
  selectedDate = new Date()
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const calendarRef = useRef<FullCalendar>(null);
  const [currentDate, setCurrentDate] = useState(selectedDate);
  const { t } = useLanguage();

  // Convert activities to calendar events - Memoized inside hook
  const calendarEvents = useCalendarEvents(activities, childProfiles);

  // Determine the initial view based on viewMode
  const getInitialView = useCallback(() => {
    if (viewMode === 'day') return 'timeGridDay';
    if (viewMode === 'week') return 'timeGridWeek';
    return 'dayGridMonth';
  }, [viewMode]);

  // Update calendar view when viewMode changes
  useEffect(() => {
    if (calendarRef.current) {
      const calendarApi = calendarRef.current.getApi();
      const newView = getInitialView();
      if (calendarApi.view.type !== newView) {
        calendarApi.changeView(newView);
      }
    }
  }, [viewMode, getInitialView]); // Removed isMobile dependency to prevent flicker

  // Optimized Calendar configuration
  const calendarOptions: CalendarOptions = {
    plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
    headerToolbar: {
      left: isMobile ? 'prev,next' : 'prev,next today',
      center: 'title',
      right: isMobile ? (viewMode === 'month' ? '' : 'timeGridWeek,timeGridDay') : 'dayGridMonth,timeGridWeek,timeGridDay'
    },
    initialView: getInitialView(),
    editable: true,
    selectable: true,
    selectMirror: true,
    dayMaxEvents: true, // Allow "more" link
    weekends: true,
    events: calendarEvents,
    eventClick: onEventClick,
    dateClick: onDateClick,
    eventDrop: onEventDrop,
    height: 'auto', // Use auto height for better responsiveness
    contentHeight: 'auto',
    aspectRatio: isMobile ? 0.8 : 1.35, // Taller on mobile
    eventDisplay: 'block',
    displayEventTime: true,
    lazyFetching: true, // Enable lazy fetching if events were a function

    // Performance optimizations
    rerenderDelay: 10, // Wait 10ms before rerendering
    progressiveEventRendering: true,

    eventTimeFormat: {
      hour: 'numeric',
      minute: '2-digit',
      meridiem: 'short'
    },
    slotLabelFormat: {
      hour: 'numeric',
      minute: '2-digit',
      meridiem: 'short'
    },
    dayHeaderFormat: { weekday: isMobile ? 'short' : 'long' },
    eventContent: (eventInfo) => {
      const { event } = eventInfo;
      const childName = event.extendedProps.childName;
      const isConflict = event.extendedProps.isConflict || event.title.startsWith('⚠');

      const titleContent = (
        <Box sx={{ p: '2px 4px', overflow: 'hidden', lineHeight: 1.2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
            {isConflict && (
              <WarningAmberIcon
                sx={{ fontSize: 12, color: '#FF9800', flexShrink: 0 }}
                role="img"
                aria-label={t('calendar.scheduleConflict')}
              />
            )}
            <Typography variant="caption" sx={{
              fontWeight: 600,
              fontSize: '0.8rem',
              display: 'block',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}>
              {event.title}
            </Typography>
          </Box>
          {childName && (
            <Typography variant="caption" sx={{
              fontSize: '0.75rem',
              opacity: 0.85,
              display: 'block',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}>
              {childName}
            </Typography>
          )}
        </Box>
      );

      if (isConflict) {
        return (
          <Tooltip title={t('calendar.conflictOverlaps')}>
            {titleContent}
          </Tooltip>
        );
      }

      return titleContent;
    }
  };

  // ... (Simple & List views remain largely the same, just keeping the render logic)
  // Render simple calendar view
  if (viewMode === 'simple') {
    return (
      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 2, borderRadius: '12px' }}>
            <SimpleCalendar
              selectedDate={currentDate}
              onDateSelect={(date) => {
                setCurrentDate(date);
                onDateClick?.({ date, dateStr: format(date, 'yyyy-MM-dd') });
              }}
              activities={activities}
            />
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2, borderRadius: '12px' }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              {formatDateForDisplay(currentDate)}
            </Typography>
            {/* Logic extracted for cleaner return */}
            <DayActivityList activities={
              activities.filter(a => formatDateKey(new Date(a.date)) === formatDateKey(currentDate))
            } />
          </Paper>
        </Grid>
      </Grid>
    );
  }

  // Render list view
  if (viewMode === 'list') {
    const weekStart = startOfWeek(currentDate);
    const weekEnd = endOfWeek(currentDate);
    const weekActivities = activities.filter(a =>
      isWithinInterval(new Date(a.date), { start: weekStart, end: weekEnd })
    );

    return (
      <Paper sx={{ p: 3, borderRadius: '12px' }}>
        <Typography variant="h6" sx={{ mb: 3, fontWeight: 600 }}>
          {t('calendar.weekOf')} {format(weekStart, 'MMMM d, yyyy')}
        </Typography>
        <WeekActivityList activities={weekActivities} />
      </Paper>
    );
  }

  // Render full calendar view
  return (
    <Paper
      sx={{
        p: { xs: 1, sm: 2 },
        borderRadius: '12px',
        boxShadow: theme.shadows[2], // Slightly elevated
        '& .fc': {
          '& .fc-toolbar': {
            flexWrap: 'wrap', // Allow wrapping on very small screens
            gap: 1,
            mb: 2
          },
          '& .fc-toolbar-title': {
            fontSize: { xs: '1.1rem', sm: '1.5rem' }, // Responsive title
            fontWeight: 700,
            color: theme.palette.primary.main
          },
          // ... (Rest of styling kept similar but optimized)
          '& .fc-button': {
            textTransform: 'capitalize',
            padding: '4px 12px',
          },
          '& .fc-day-today': {
            backgroundColor: alpha(theme.palette.primary.main, 0.08)
          }
        }
      }}
    >
      <FullCalendar
        ref={calendarRef}
        {...calendarOptions}
      />
    </Paper>
  );
});

// Component for displaying activities in a day
const DayActivityList: React.FC<{ activities: CalendarActivity[] }> = ({ activities }) => {
  const { t } = useLanguage();

  if (activities.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
        {t('calendar.noActivitiesScheduled')}
      </Typography>
    );
  }

  return (
    <List sx={{ p: 0 }}>
      {activities.map((activity) => (
        <ListItem key={activity.id} sx={{ px: 0 }}>
          <ListItemIcon sx={{ minWidth: 36 }}>
            <EventIcon fontSize="small" color="primary" />
          </ListItemIcon>
          <ListItemText
            primary={activity.title}
            secondary={`${activity.startTime} - ${activity.endTime}${activity.location ? ` • ${activity.location}` : ''} `}
            primaryTypographyProps={{ fontWeight: 500, fontSize: '0.9rem' }}
            secondaryTypographyProps={{ fontSize: '0.8rem' }}
          />
        </ListItem>
      ))}
    </List>
  );
};

// Component for displaying activities in a week
const WeekActivityList: React.FC<{ activities: CalendarActivity[] }> = ({ activities }) => {
  const { t } = useLanguage();

  if (activities.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
        {t('calendar.noActivitiesThisWeek')}
      </Typography>
    );
  }

  // Group activities by day
  const activitiesByDay = activities.reduce((acc, activity) => {
    const dateKey = formatDateKey(new Date(activity.date));
    if (!acc[dateKey]) {
      acc[dateKey] = [];
    }
    acc[dateKey].push(activity);
    return acc;
  }, {} as Record<string, CalendarActivity[]>);

  return (
    <Box>
      {Object.entries(activitiesByDay).map(([dateKey, dayActivities]) => {
        const date = new Date(dateKey);
        return (
          <Box key={dateKey} sx={{ mb: 3 }}>
            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
              {formatDateForDisplay(date)}
            </Typography>
            <List sx={{ p: 0 }}>
              {dayActivities.map((activity) => (
                <ListItem key={activity.id} sx={{ px: 0, py: 0.5 }}>
                  <ListItemIcon sx={{ minWidth: 32 }}>
                    <EventIcon fontSize="small" color="primary" />
                  </ListItemIcon>
                  <ListItemText
                    primary={activity.title}
                    secondary={`${activity.startTime} - ${activity.endTime}${activity.location ? ` • ${activity.location}` : ''} `}
                    primaryTypographyProps={{ fontWeight: 500, fontSize: '0.875rem' }}
                    secondaryTypographyProps={{ fontSize: '0.75rem' }}
                  />
                </ListItem>
              ))}
            </List>
          </Box>
        );
      })}
    </Box>
  );
};

export default CalendarView;
