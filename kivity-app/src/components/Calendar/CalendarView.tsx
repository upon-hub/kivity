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
    const startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1); // Start from one month ago
    
    console.log('Processing activities for calendar:', activities.length);
    
    activities.forEach(activity => {
      console.log('Processing activity:', activity.title, 'date:', activity.date, 'isRecurring:', activity.isRecurring);
      const activityColor = activity.colorCode || activity.color || '#2196f3';
      
      const recurrence = activity.recurrence;
      if (activity.isRecurring && recurrence?.pattern) {
        console.log('Recurring activity:', activity.title, 'pattern:', recurrence.pattern, 'days:', recurrence.days);
        
        if (recurrence.pattern === 'daily') {
          // Generate daily events for the next 60 days (to ensure coverage)
          for (let i = -30; i < 60; i++) {
            const eventDate = addDays(now, i);
            const formattedDate = format(eventDate, 'yyyy-MM-dd');
            
            events.push({
              id: `${activity.id}-daily-${i}`,
              title: activity.title,
              start: `${formattedDate}T${activity.startTime}`,
              end: `${formattedDate}T${activity.endTime}`,
              backgroundColor: activityColor,
              borderColor: activityColor,
              textColor: '#ffffff',
              extendedProps: {
                childId: activity.childId,
                location: activity.location,
                notes: activity.notes,
                childName: activity.childName,
                isRecurring: true,
                recurrence: {
                  pattern: 'daily',
                  interval: recurrence.interval || 1
                }
              }
            });
          }
        }
        else if (recurrence.pattern === 'weekly' && Array.isArray(recurrence.days)) {
          // Generate events for each selected day of the week
          const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
          
          console.log('Weekly activity days:', recurrence.days);
          
          // Start from 4 weeks ago and generate for 12 weeks (to ensure full coverage)
          const startWeek = addDays(startDate, -28); 
          
          // For each day in the week
          weekdays.forEach((weekday, dayIndex) => {
            // Check if this weekday is in the recurrence days (case insensitive)
            const isDaySelected = recurrence.days.some(day => 
              day.toLowerCase() === weekday
            );
            
            console.log(`Checking ${weekday}: selected=${isDaySelected}`);
            
            if (isDaySelected) {
              // Create events for the next 12 weeks
              for (let i = 0; i < 12; i++) {
                const weekStartDate = addWeeks(startWeek, i);
                // Sunday is 0 in JS Date, so we need to adjust our index
                const adjustedDayIndex = dayIndex;
                const eventDate = addDays(weekStartDate, adjustedDayIndex);
                const formattedDate = format(eventDate, 'yyyy-MM-dd');
                
                console.log(`Creating weekly event for ${activity.title} on ${formattedDate} (${weekday})`);
                
                events.push({
                  id: `${activity.id}-weekly-${i}-${weekday}`,
                  title: activity.title,
                  start: `${formattedDate}T${activity.startTime}`,
                  end: `${formattedDate}T${activity.endTime}`,
                  backgroundColor: activityColor,
                  borderColor: activityColor,
                  textColor: '#ffffff',
                  extendedProps: {
                    childId: activity.childId,
                    location: activity.location,
                    notes: activity.notes,
                    childName: activity.childName,
                    isRecurring: true,
                    recurrence: {
                      pattern: 'weekly',
                      days: recurrence.days,
                      interval: recurrence.interval || 1
                    }
                  }
                });
              }
            }
          });
        }
        else if (recurrence.pattern === 'monthly') {
          // Generate monthly events for the next 6 months
          const activityDate = parseISO(activity.date);
          const dayOfMonth = activityDate.getDate();
          
          // Also include past months (for viewing history)
          for (let i = -3; i < 8; i++) {
            // Create a new date for each month
            const eventDate = new Date(now.getFullYear(), now.getMonth() + i, dayOfMonth);
            const formattedDate = format(eventDate, 'yyyy-MM-dd');
            
            // Check if the date is valid (e.g., Feb 30 would become Mar 2)
            if (eventDate.getDate() !== dayOfMonth) {
              // Skip invalid dates
              continue;
            }
            
            console.log(`Creating monthly event for ${activity.title} on ${formattedDate}`);
            
            events.push({
              id: `${activity.id}-monthly-${i}`,
              title: activity.title,
              start: `${formattedDate}T${activity.startTime}`,
              end: `${formattedDate}T${activity.endTime}`,
              backgroundColor: activityColor,
              borderColor: activityColor,
              textColor: '#ffffff',
              extendedProps: {
                childId: activity.childId,
                location: activity.location,
                notes: activity.notes,
                childName: activity.childName,
                isRecurring: true,
                recurrence: {
                  pattern: 'monthly',
                  interval: recurrence.interval || 1
                }
              }
            });
          }
        }
      } else {
        // For non-recurring events, just add them directly
        console.log(`Adding non-recurring event ${activity.title} on ${activity.date}`);
        
        events.push({
          id: activity.id,
          title: activity.title,
          start: `${activity.date}T${activity.startTime}`,
          end: `${activity.date}T${activity.endTime}`,
          backgroundColor: activityColor,
          borderColor: activityColor,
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

    console.log('Total events generated for calendar:', events.length);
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
      const activityId = arg.event.id.split('-')[0];
      const activity = activities.find(a => a.id === activityId);
      
      return (
        <Box sx={{ 
          p: 1, 
          height: '100%',
          borderRadius: '4px',
          backgroundColor: activity?.colorCode || arg.backgroundColor,
          color: '#fff',
          overflow: 'hidden'
        }}>
          <Typography variant="caption" sx={{ fontWeight: 'bold', display: 'block' }}>
            {arg.event.title}
          </Typography>
          <Typography variant="caption" sx={{ fontSize: '0.7rem' }}>
            {activity?.childName || ''}
          </Typography>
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