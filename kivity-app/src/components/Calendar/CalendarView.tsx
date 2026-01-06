import React, { useState, useRef, useEffect } from 'react';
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
  useTheme 
} from '@mui/material';
import { Event as EventIcon } from '@mui/icons-material';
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

export const CalendarView: React.FC<CalendarViewProps> = ({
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

  // Convert activities to calendar events
  const calendarEvents = useCalendarEvents(activities, childProfiles);

  // Determine the initial view based on viewMode
  const getInitialView = () => {
    if (viewMode === 'day') {
      return isMobile ? 'timeGridDay' : 'timeGridDay';
    } else if (viewMode === 'week') {
      return isMobile ? 'timeGridWeek' : 'timeGridWeek';
    } else {
      return isMobile ? 'dayGridMonth' : 'dayGridMonth';
    }
  };

  // Update calendar view when viewMode changes
  useEffect(() => {
    if (calendarRef.current) {
      const calendarApi = calendarRef.current.getApi();
      const newView = getInitialView();
      calendarApi.changeView(newView);
    }
  }, [viewMode, isMobile]);

  // Get activities for selected date (for list view)
  const getActivitiesForDate = (date: Date) => {
    const dateKey = formatDateKey(date);
    return activities.filter(activity => {
      const activityDateKey = formatDateKey(new Date(activity.date));
      return activityDateKey === dateKey;
    });
  };

  // Get activities for current week (for agenda view)
  const getWeekActivities = (date: Date) => {
    const weekStart = startOfWeek(date);
    const weekEnd = endOfWeek(date);
    
    return activities.filter(activity => {
      const activityDate = new Date(activity.date);
      return isWithinInterval(activityDate, { start: weekStart, end: weekEnd });
    });
  };

  // Calendar configuration
  const calendarOptions: CalendarOptions = {
    plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
    headerToolbar: isMobile ? {
      left: 'prev,next',
      center: 'title',
      right: viewMode === 'month' ? 'today' : 'today,dayGridMonth,timeGridWeek,timeGridDay'
    } : {
      left: 'prev,next',
      center: 'title',
      right: viewMode === 'month' ? 'today' : 'today,dayGridMonth,timeGridWeek,timeGridDay'
    },
    initialView: getInitialView(),
    editable: true,
    selectable: true,
    selectMirror: true,
    dayMaxEvents: isMobile ? 2 : 4,
    weekends: true,
    events: calendarEvents,
    eventClick: onEventClick,
    dateClick: onDateClick,
    eventDrop: onEventDrop,
    height: 'auto',
    aspectRatio: isMobile ? 1.0 : 1.35,
    eventDisplay: 'block',
    displayEventTime: true,
    eventTimeFormat: {
      hour: 'numeric',
      minute: '2-digit',
      omitZeroMinute: false,
      meridiem: 'short'
    },
    slotLabelFormat: {
      hour: 'numeric',
      minute: '2-digit',
      omitZeroMinute: false,
      meridiem: 'short'  
    },
    dayHeaderFormat: isMobile ? { weekday: 'short' } : { weekday: 'long' },
    eventClassNames: 'custom-event',
    eventContent: (eventInfo) => {
      const { event } = eventInfo;
      const childName = event.extendedProps.childName;
      
      return (
        <Box sx={{ p: 0.5, overflow: 'hidden' }}>
          <Typography variant="caption" sx={{ 
            fontWeight: 600, 
            lineHeight: 1.2,
            display: 'block',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}>
            {event.title}
          </Typography>
          {childName && (
            <Typography variant="caption" sx={{ 
              fontSize: '0.7rem',
              opacity: 0.9,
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
    }
  };

  // Handle date selection in simple calendar
  const handleDateSelect = (date: Date) => {
    setCurrentDate(date);
    if (onDateClick) {
      onDateClick({ date, dateStr: format(date, 'yyyy-MM-dd') });
    }
  };

  // Render simple calendar view
  if (viewMode === 'simple') {
    return (
      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 2, borderRadius: '12px' }}>
            <SimpleCalendar
              selectedDate={currentDate}
              onDateSelect={handleDateSelect}
              activities={activities}
            />
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2, borderRadius: '12px' }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              {formatDateForDisplay(currentDate)}
            </Typography>
            <DayActivityList activities={getActivitiesForDate(currentDate)} />
          </Paper>
        </Grid>
      </Grid>
    );
  }

  // Render list view
  if (viewMode === 'list') {
    const weekActivities = getWeekActivities(currentDate);
    return (
      <Paper sx={{ p: 3, borderRadius: '12px' }}>
        <Typography variant="h6" sx={{ mb: 3, fontWeight: 600 }}>
          {t('calendar.weekOf')} {format(startOfWeek(currentDate), 'MMMM d, yyyy')}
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
        '& .fc': {
          '& .fc-toolbar': {
            flexDirection: isMobile ? 'column' : 'row',
            gap: isMobile ? 1 : 0,
            marginBottom: '1rem'
          },
          '& .fc-toolbar-title': {
            fontSize: '1.5rem',
            fontWeight: 600,
            color: theme.palette.primary.main
          },
          '& .fc-button': {
            textTransform: 'none',
            borderRadius: '6px',
            fontWeight: 500,
            fontSize: '0.75rem',
            padding: '4px 8px',
            minHeight: '28px',
            lineHeight: 1.2,
            backgroundColor: 'transparent',
            borderColor: theme.palette.primary.main,
            color: theme.palette.primary.main,
            '&:hover': {
              backgroundColor: 'rgba(33, 150, 243, 0.08)',
              borderColor: theme.palette.primary.main,
            },
            '&:disabled': {
              borderColor: 'rgba(33, 150, 243, 0.3)',
              color: 'rgba(33, 150, 243, 0.5)',
              backgroundColor: 'transparent'
            },
            '&.fc-button-active': {
              backgroundColor: theme.palette.primary.main,
              borderColor: theme.palette.primary.main,
              color: 'white',
              '&:hover': {
                backgroundColor: theme.palette.primary.dark,
              }
            }
          },
          '& .fc-prev-button, & .fc-next-button': {
            minWidth: '28px',
            padding: '4px'
          },
          '& .fc-today-button': {
            padding: '4px 12px',
            minWidth: '48px'
          },
          '& .fc-event': {
            borderRadius: '6px',
            border: 'none',
            fontSize: '0.75rem',
            cursor: 'pointer',
            transition: 'all 0.2s ease'
          },
          '& .fc-daygrid-event': {
            borderRadius: '4px',
            margin: '1px',
            '&:hover': {
              transform: 'translateY(-1px)',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)'
            }
          },
          '& .fc-day-today': {
            backgroundColor: theme.palette.mode === 'dark' 
              ? 'rgba(33, 150, 243, 0.1)' 
              : 'rgba(33, 150, 243, 0.05)',
            '& .fc-daygrid-day-number': {
              color: theme.palette.primary.main,
              fontWeight: 600
            }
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
};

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
            secondary={`${activity.startTime} - ${activity.endTime}${activity.location ? ` • ${activity.location}` : ''}`}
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
                    secondary={`${activity.startTime} - ${activity.endTime}${activity.location ? ` • ${activity.location}` : ''}`}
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