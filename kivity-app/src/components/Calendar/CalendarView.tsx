import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Box, Paper, Typography, Grid, List, ListItem, ListItemText, ListItemIcon, useMediaQuery, useTheme } from '@mui/material';
import { Event as EventIcon } from '@mui/icons-material';
import { CalendarActivity } from '../../pages/Calendar';
import { format, startOfWeek, endOfWeek, addDays, isWithinInterval, parseISO, addWeeks } from 'date-fns';
import { Activity } from '../../types/activity';
import { Child } from '../../types/child';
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
  children: Child[];
  onEventClick?: (event: any) => void;
  currentViewType: 'dayGridMonth' | 'timeGridWeek' | 'timeGridDay' | 'listWeek';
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

const CalendarView: React.FC<CalendarViewProps> = ({ activities, children, onEventClick, currentViewType }) => {
  const theme = useTheme();
  const calendarRef = useRef<FullCalendar>(null);

  const processActivities = (activities: Activity[], childProfiles: Child[]): CalendarEvent[] => {
    return activities.map(activity => {
      const startDate = parseDateSafely(activity.date as unknown as string);
      if (!startDate) {
        // Handle invalid date if necessary, perhaps skip this event or log an error
        console.error("Invalid date for activity:", activity.title, activity.date);
        // Fallback to a clearly invalid date or skip
        return null; 
      }

      const startDateTime = `${format(startDate, 'yyyy-MM-dd')}T${activity.startTime || '00:00:00'}`;
      const endDateTime = `${format(startDate, 'yyyy-MM-dd')}T${activity.endTime || '23:59:59'}`;
      
      let eventColor = theme.palette.primary.main; // Default color
      let eventBorderColor = theme.palette.primary.dark; // Default border color

      // Prioritize activity.childId if available (single child for the activity)
      if (activity.childId) {
        const child = childProfiles.find(c => c.id === activity.childId);
        if (child && child.colorCode) {
          eventColor = child.colorCode;
          eventBorderColor = child.colorCode; // Or a darker shade if preferred
        }
      } 
      // Fallback to activity.children array if childId is not present
      else if (activity.children && activity.children.length > 0) {
        // For multiple children, let's use the color of the first child for now
        // or a default/mixed color strategy can be implemented later
        const firstChildId = activity.children[0];
        const child = childProfiles.find(c => c.id === firstChildId);
        if (child && child.colorCode) {
          eventColor = child.colorCode;
          eventBorderColor = child.colorCode;
        }
      } else if (activity.color) { // Fallback to activity.color if no child association
        eventColor = activity.color;
        eventBorderColor = activity.color;
      }

      return {
        id: activity.id,
        title: activity.title,
        start: startDateTime,
        end: endDateTime,
        backgroundColor: eventColor,
        borderColor: eventBorderColor,
        textColor: theme.palette.getContrastText(eventColor),
        extendedProps: {
          childId: activity.childId,
          location: activity.location,
          notes: activity.notes,
          childName: activity.childName, // This might need to be derived from childProfiles if not directly on activity
          isRecurring: activity.isRecurring,
          recurrence: activity.recurrence,
        },
      };
    }).filter(event => event !== null) as CalendarEvent[]; // Filter out nulls from invalid dates
  };

  const calendarEvents = useMemo(() => processActivities(activities, children), [activities, children]);

  const calendarOptions: CalendarOptions = {
    plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
    initialView: currentViewType, // Set by parent
    headerToolbar: currentViewType === 'dayGridMonth' ? {
      left: 'prev,next today',
      center: 'title',
      right: '' // Remove the month button for month view
    } : {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek' // Standard buttons otherwise
    },
    events: calendarEvents,
    editable: true,
    selectable: true,
    eventClick: onEventClick,
    height: 'auto', // Adjust height to fit content or set a specific value
    // aspectRatio: 1.8, // Adjust as needed, or use height
    eventDisplay: 'block', // Ensures events are rendered as blocks
    displayEventTime: currentViewType !== 'dayGridMonth', // Hide time for month view
    
    // Time slot configuration for normal business hours
    slotMinTime: '06:00:00', // Start at 6 AM
    slotMaxTime: '22:00:00', // End at 10 PM
    slotDuration: '00:30:00', // 30-minute slots
    slotLabelInterval: '01:00:00', // Show time labels every hour
    slotLabelFormat: {
      hour: 'numeric',
      minute: '2-digit',
      meridiem: 'short' // Use AM/PM format
    },
    
    // Business hours highlighting (optional)
    businessHours: {
      daysOfWeek: [1, 2, 3, 4, 5, 6, 0], // Monday through Sunday
      startTime: '07:00',
      endTime: '20:00'
    },
    
    // Scroll time to start the view at a reasonable hour
    scrollTime: '08:00:00',
    
    // Enable all-day slot for activities without specific times
    allDaySlot: true,
    allDayText: 'All Day',
    
    // eventOverlap: false, // Prevent events from overlapping, might need custom logic for your desired stacked view
    // eventOrder: ['start', '-duration', 'allDay', 'title'], // Example event order

    // To handle concurrent activities better in week view, we might need eventContent or specific slot rendering.
    // For now, FullCalendar's default stacking in timeGridWeek should provide some separation.
    // We can refine this later if needed.
  };
  
  // Effect to change view when currentViewType prop changes
  useEffect(() => {
    if (calendarRef.current) {
      calendarRef.current.getApi().changeView(currentViewType);
    }
  }, [currentViewType]);

  return (
    <Box sx={{ position: 'relative' }}>
      <FullCalendar ref={calendarRef} {...calendarOptions} />
    </Box>
  );
};

export default CalendarView; 