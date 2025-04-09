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
      endDate?: string;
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

// Helper function to safely parse a date string in multiple formats
const parseDateSafely = (dateStr: string | undefined | null): Date | null => {
  if (!dateStr || dateStr.trim() === '') return null;
  
  try {
    // Try to handle DD/MM/YYYY format
    if (dateStr.includes('/')) {
      const [day, month, year] = dateStr.split('/');
      // Create date as YYYY-MM-DD format for proper parsing
      const isoDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
      const date = new Date(isoDate);
      if (!isNaN(date.getTime())) {
        return date;
      }
    }
    
    // Try standard ISO format (YYYY-MM-DD)
    if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const date = new Date(dateStr);
      if (!isNaN(date.getTime())) {
        return date;
      }
    }
    
    // Last resort - try native Date parsing
    const date = new Date(dateStr);
    if (!isNaN(date.getTime())) {
      return date;
    }
    
    return null;
  } catch (e) {
    console.error('Error parsing date:', e, dateStr);
    return null;
  }
};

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
        console.log('Recurring activity:', activity.title, 'pattern:', recurrence.pattern, 'days:', recurrence.days, 'endDate:', recurrence.endDate);
        
        // Helper function to check if a date is before or on the end date
        const isBeforeOrOnEndDate = (date: Date, endDate: Date | null): boolean => {
          if (!endDate) return true; // If no end date, always include
          
          // Set the end date to end of day for better comparison
          const endOfDay = new Date(endDate);
          endOfDay.setHours(23, 59, 59, 999);
          
          return date <= endOfDay;
        };
        
        // Check if there's an end date and convert it to a Date object if so
        const hasEndDate = recurrence.endDate && recurrence.endDate.trim() !== '';
        const endDate = hasEndDate ? parseDateSafely(recurrence.endDate) : null;
        
        // Log important debugging information
        console.log('Processing recurring activity:', {
          title: activity.title,
          pattern: recurrence.pattern,
          days: recurrence.days,
          hasEndDate,
          endDate: endDate ? endDate.toISOString() : null,
          endDateOriginal: recurrence.endDate
        });
        
        if (recurrence.pattern === 'daily') {
          // Generate daily events for the next 183 days (to ensure coverage)
          for (let i = -30; i < 183; i++) { // Extended from 120 to 183 days
            const eventDate = addDays(now, i);
            
            // Skip if this event is after the end date
            if (!isBeforeOrOnEndDate(eventDate, endDate)) continue;
            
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
                  interval: recurrence.interval || 1,
                  endDate: recurrence.endDate
                }
              }
            });
          }
        }
        else if (recurrence.pattern === 'weekly' && Array.isArray(recurrence.days)) {
          // Generate events for each selected day of the week
          const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
          
          console.log('Weekly activity days:', recurrence.days);
          
          // Start from 4 weeks ago and generate for 40 weeks (to ensure full coverage)
          const startWeek = addDays(startDate, -28); 
          
          // For each day in the week
          weekdays.forEach((weekday, dayIndex) => {
            // Check if this weekday is in the recurrence days (case insensitive)
            const isDaySelected = recurrence.days.some(day => 
              day.toLowerCase() === weekday
            );
            
            console.log(`Checking ${weekday}: selected=${isDaySelected}`);
            
            if (isDaySelected) {
              // Create events for the next 40 weeks (extended from 24)
              for (let i = 0; i < 40; i++) {
                const weekStartDate = addWeeks(startWeek, i);
                // Sunday is 0 in JS Date, so we need to adjust our index
                const adjustedDayIndex = dayIndex;
                const eventDate = addDays(weekStartDate, adjustedDayIndex);
                
                // Additional debug logging
                const willBeIncluded = !endDate || isBeforeOrOnEndDate(eventDate, endDate);
                if (i % 4 === 0) { // Log every 4th week to avoid excessive logging
                  console.log(`Weekly event check: ${format(eventDate, 'yyyy-MM-dd')} for ${activity.title}, endDate: ${endDate ? format(endDate, 'yyyy-MM-dd') : 'none'}, included: ${willBeIncluded}`);
                }
                
                // Skip if this event is after the end date
                if (!isBeforeOrOnEndDate(eventDate, endDate)) continue;
                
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
                      interval: recurrence.interval || 1,
                      endDate: recurrence.endDate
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
          
          // Extend range to include more months (from -3 to 12 instead of -3 to 8)
          for (let i = -3; i < 12; i++) {
            // Create a new date for each month
            const eventDate = new Date(now.getFullYear(), now.getMonth() + i, dayOfMonth);
            
            // Add debug logging for monthly events
            const willBeIncluded = !endDate || isBeforeOrOnEndDate(eventDate, endDate);
            console.log(`Monthly event check: ${format(eventDate, 'yyyy-MM-dd')} for ${activity.title}, endDate: ${endDate ? format(endDate, 'yyyy-MM-dd') : 'none'}, included: ${willBeIncluded}`);
            
            // Skip if this event is after the end date
            if (!isBeforeOrOnEndDate(eventDate, endDate)) continue;
            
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
                  interval: recurrence.interval || 1,
                  endDate: recurrence.endDate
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
    dateClick: (info) => {
      console.log('Date clicked:', info.dateStr);
    },
    eventClick: (info) => {
      console.log('Event clicked:', info.event);
      onEventClick && onEventClick(info.event);
    },
    eventContent: (info) => {
      const event = info.event;
      const isRecurring = event.extendedProps.isRecurring;
      const recurrence = event.extendedProps.recurrence;
      const hasEndDate = recurrence?.endDate && recurrence.endDate.trim() !== '';
      
      // Format the end date in DD/MM/YYYY format for display
      let endDateText = '';
      if (hasEndDate) {
        try {
          const endDate = parseDateSafely(recurrence!.endDate);
          if (endDate) {
            // Format as DD/MM/YYYY for display
            const day = endDate.getDate().toString().padStart(2, '0');
            const month = (endDate.getMonth() + 1).toString().padStart(2, '0');
            const year = endDate.getFullYear();
            endDateText = `End: ${day}/${month}/${year}`;
          }
        } catch (e) {
          console.error('Error formatting end date for display:', e);
          endDateText = `End: ${recurrence!.endDate}`;
        }
      }
      
      let recurrenceText = '';
      if (isRecurring) {
        if (recurrence?.pattern === 'daily') recurrenceText = 'Daily';
        else if (recurrence?.pattern === 'weekly') recurrenceText = 'Weekly';
        else if (recurrence?.pattern === 'monthly') recurrenceText = 'Monthly';
      }
      
      return (
        <div className="fc-event-main-content" style={{ overflow: 'hidden' }}>
          <div style={{ fontWeight: 'bold', marginBottom: '2px' }}>{event.title}</div>
          {isRecurring && (
            <div style={{ 
              fontSize: '0.8em',
              backgroundColor: 'rgba(0,0,0,0.3)',
              display: 'inline-block',
              padding: '0px 4px',
              borderRadius: '3px',
              marginBottom: '2px'
            }}>
              {recurrenceText}
            </div>
          )}
          {event.extendedProps.childName && (
            <div style={{ fontSize: '0.8em' }}>
              Child: {event.extendedProps.childName}
            </div>
          )}
          {event.extendedProps.location && (
            <div style={{ fontSize: '0.8em' }}>
              Location: {event.extendedProps.location}
            </div>
          )}
          {hasEndDate && (
            <div style={{ 
              fontSize: '0.8em',
              fontStyle: 'italic',
              color: 'rgba(255,255,255,0.9)'
            }}>
              {endDateText}
            </div>
          )}
        </div>
      );
    },
    firstDay: 0,  // Start week on Sunday (0) or Monday (1)
    dayHeaderFormat: { weekday: 'short', day: 'numeric' }, // Format like "Mon 5"
    views: {
      dayGridMonth: {
        dayMaxEvents: 3,
        showNonCurrentDates: true,
      },
      timeGridWeek: {
        slotEventOverlap: false
      }
    },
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
        },
        '& .fc-theme-standard .fc-list-day-cushion': {
          background: theme => theme.palette.mode === 'dark' ? 'rgba(66, 66, 66, 0.8)' : undefined
        },
        '& .fc-theme-standard td, & .fc-theme-standard th': {
          borderColor: theme => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.12)' : undefined
        },
        '& .fc-theme-standard .fc-scrollgrid': {
          borderColor: theme => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.12)' : undefined
        },
        '& .fc-col-header-cell': {
          background: theme => theme.palette.mode === 'dark' ? 'rgba(66, 66, 66, 0.5)' : undefined
        },
        '& .fc-day-today': {
          background: theme => theme.palette.mode === 'dark' ? 'rgba(66, 133, 244, 0.15) !important' : undefined
        }
      }
    }}>
      <FullCalendar {...calendarOptions} ref={calendarRef} />
    </Box>
  );
};

export default CalendarView; 