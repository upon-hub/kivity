import React, { useState, useRef, useEffect } from 'react';
import { Box, Paper, Typography, Grid, List, ListItem, ListItemText, ListItemIcon, useMediaQuery, useTheme } from '@mui/material';
import { Event as EventIcon } from '@mui/icons-material';
import { CalendarActivity } from '../../pages/Calendar';
import { format, startOfWeek, endOfWeek, addDays, isWithinInterval, parseISO, addWeeks } from 'date-fns';
import { Activity } from '../../types/activity';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { CalendarOptions } from '@fullcalendar/core';

interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  backgroundColor?: string;
  borderColor?: string;
  textColor?: string;
  extendedProps: {
    childId?: string;
    location?: string;
    notes?: string;
    childName?: string;
    isRecurring?: boolean;
    recurrence?: {
      pattern: 'daily' | 'weekly' | 'monthly';
      days?: string[];
      interval?: number;
    };
  };
}

// Format date to YYYY-MM-DD
const formatDateKey = (date: Date): string => {
  return date.toISOString().split('T')[0];
};

// Format date for display (e.g., "Monday, January 1, 2023")
const formatDateForDisplay = (date: Date): string => {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

const SimpleCalendar: React.FC<{ 
  selectedDate: Date, 
  onDateSelect: (date: Date) => void,
  activities: CalendarActivity[]
}> = ({ selectedDate, onDateSelect, activities }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [currentMonth, setCurrentMonth] = useState(new Date(selectedDate));
  
  // Get the current month and year
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  
  // Get first day of the month
  const firstDayOfMonth = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  
  // Calculate the day of week the first day falls on (0 = Sunday, 6 = Saturday)
  const startingDayOfWeek = firstDayOfMonth.getDay();
  
  // Calculate days from previous month to show
  const daysFromPrevMonth = startingDayOfWeek;
  
  // Days of the week headers
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  
  // Helper to navigate to previous/next month
  const navigateMonth = (increment: number) => {
    const newMonth = new Date(currentMonth);
    newMonth.setMonth(newMonth.getMonth() + increment);
    setCurrentMonth(newMonth);
  };
  
  // Generate calendar days
  const calendarDays: (Date | null)[] = [];
  
  // Add blank cells for days from previous month
  for (let i = 0; i < daysFromPrevMonth; i++) {
    calendarDays.push(null);
  }
  
  // Add days of current month
  for (let i = 1; i <= daysInMonth; i++) {
    calendarDays.push(new Date(year, month, i));
  }

  // Check if a date has activities
  const hasActivities = (date: Date) => {
    return activities.some(activity => {
      const activityDate = new Date(activity.date);
      return activityDate.getDate() === date.getDate() && 
             activityDate.getMonth() === date.getMonth() && 
             activityDate.getFullYear() === date.getFullYear();
    });
  };
  
  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography 
          variant="button" 
          onClick={() => navigateMonth(-1)} 
          sx={{ 
            cursor: 'pointer',
            px: 1,
            py: 0.5,
            borderRadius: 1,
            '&:hover': {
              backgroundColor: 'action.hover'
            }
          }}
        >
          ◀ Prev
        </Typography>
        <Typography variant="h6">
          {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </Typography>
        <Typography 
          variant="button" 
          onClick={() => navigateMonth(1)} 
          sx={{ 
            cursor: 'pointer',
            px: 1,
            py: 0.5,
            borderRadius: 1,
            '&:hover': {
              backgroundColor: 'action.hover'
            }
          }}
        >
          Next ▶
        </Typography>
      </Box>
      
      <Grid container spacing={isMobile ? 0.5 : 1}>
        {/* Weekday headers */}
        {weekdays.map(day => (
          <Grid item xs={12/7} key={`header-${day}`} sx={{ textAlign: 'center' }}>
            <Typography variant="caption" sx={{ fontWeight: 'bold' }}>
              {day}
            </Typography>
          </Grid>
        ))}
        
        {/* Calendar days */}
        {calendarDays.map((day, index) => {
          if (day === null) {
            return (
              <Grid item xs={12/7} key={`empty-${index}`} sx={{ textAlign: 'center' }}>
                <Box sx={{ py: 1, opacity: 0.3 }}></Box>
              </Grid>
            );
          }
          
          const isSelected = day.toDateString() === selectedDate.toDateString();
          const isToday = day.toDateString() === new Date().toDateString();
          const dayHasActivities = hasActivities(day);
          
          return (
            <Grid item xs={12/7} key={`day-${day.getDate()}`} sx={{ textAlign: 'center' }}>
              <Box 
                onClick={() => onDateSelect(day)}
                sx={{ 
                  position: 'relative',
                  py: 1, 
                  cursor: 'pointer',
                  borderRadius: '50%',
                  width: isMobile ? 28 : 36,
                  height: isMobile ? 28 : 36,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mx: 'auto',
                  backgroundColor: isSelected ? 'primary.main' : isToday ? 'action.selected' : 'transparent',
                  color: isSelected ? 'white' : 'inherit',
                  '&:hover': {
                    backgroundColor: !isSelected ? 'action.hover' : 'primary.dark',
                  }
                }}
              >
                {day.getDate()}
                {dayHasActivities && (
                  <Box sx={{ 
                    position: 'absolute',
                    bottom: 2,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: 4,
                    height: 4,
                    borderRadius: '50%',
                    backgroundColor: isSelected ? 'white' : 'primary.main',
                  }} />
                )}
              </Box>
            </Grid>
          );
        })}
      </Grid>
    </Box>
  );
};

interface CalendarViewProps {
  activities: Activity[];
  onEventClick?: (event: any) => void;
}

const CalendarView: React.FC<CalendarViewProps> = ({ activities, onEventClick }) => {
  const calendarRef = useRef<FullCalendar>(null);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const processActivities = (activities: Activity[]): CalendarEvent[] => {
    const events: CalendarEvent[] = [];
    const now = new Date();
    const weekStart = startOfWeek(now, { weekStartsOn: 1 }); // Start from Monday
    const weekEnd = endOfWeek(now, { weekStartsOn: 1 }); // End on Sunday

    activities.forEach(activity => {
      const recurrence = activity.recurrence;
      if (activity.isRecurring && recurrence?.pattern) {
        const startDate = parseISO(activity.date);
        
        if (recurrence.pattern === 'weekly' && recurrence.days) {
          // Generate events for each selected day of the week
          recurrence.days.forEach(day => {
            const dayIndex = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].indexOf(day.toLowerCase());
            if (dayIndex !== -1) {
              // Create events for the next 4 weeks
              for (let i = 0; i < 4; i++) {
                const weekStartDate = addWeeks(weekStart, i);
                const eventDate = addDays(weekStartDate, dayIndex);
                
                events.push({
                  id: `${activity.id}-${i}-${day}`,
                  title: activity.title,
                  start: `${format(eventDate, 'yyyy-MM-dd')}T${activity.startTime}`,
                  end: `${format(eventDate, 'yyyy-MM-dd')}T${activity.endTime}`,
                  backgroundColor: activity.color || '#2196f3',
                  borderColor: activity.color || '#2196f3',
                  textColor: '#ffffff',
                  extendedProps: {
                    childId: activity.childId,
                    location: activity.location,
                    notes: activity.notes,
                    childName: activity.childName,
                    isRecurring: true,
                    recurrence: activity.recurrence
                  }
                });
              }
            }
          });
        }
      } else {
        // Non-recurring event
        events.push({
          id: activity.id,
          title: activity.title,
          start: `${activity.date}T${activity.startTime}`,
          end: `${activity.date}T${activity.endTime}`,
          backgroundColor: activity.color || '#2196f3',
          borderColor: activity.color || '#2196f3',
          textColor: '#ffffff',
          extendedProps: {
            childId: activity.childId,
            location: activity.location,
            notes: activity.notes,
            childName: activity.childName,
            isRecurring: false
          }
        });
      }
    });

    return events;
  };

  const calendarOptions: CalendarOptions = {
    plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
    initialView: 'timeGridWeek',
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth,timeGridWeek,timeGridDay'
    },
    slotMinTime: '06:00:00',
    slotMaxTime: '22:00:00',
    expandRows: true,
    height: 'auto',
    allDaySlot: false,
    weekends: true,
    editable: false,
    selectable: true,
    selectMirror: true,
    dayMaxEvents: true,
    weekNumbers: false,
    nowIndicator: true,
    events: processActivities(activities),
    eventClick: (info) => {
      if (onEventClick) {
        onEventClick(info);
      }
    },
    eventContent: (arg) => {
      return (
        <Box sx={{ 
          p: 0.5, 
          height: '100%',
          overflow: 'hidden',
          fontSize: isMobile ? '0.7rem' : '0.85rem'
        }}>
          <Typography variant="subtitle2" noWrap>
            {arg.event.title}
          </Typography>
          {arg.event.extendedProps.childName && (
            <Typography variant="caption" display="block" noWrap>
              {arg.event.extendedProps.childName}
            </Typography>
          )}
          {arg.event.extendedProps.location && (
            <Typography variant="caption" display="block" noWrap>
              📍 {arg.event.extendedProps.location}
            </Typography>
          )}
        </Box>
      );
    }
  };

  return (
    <Box sx={{ 
      height: 'calc(100vh - 120px)', // Adjust height to account for header and padding
      display: 'flex',
      flexDirection: 'column',
      '& .fc': { 
        flexGrow: 1,
        '& .fc-view-harness': {
          height: '100% !important'
        }
      }
    }}>
      <FullCalendar {...calendarOptions} ref={calendarRef} />
    </Box>
  );
};

export default CalendarView; 