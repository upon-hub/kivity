import { useMemo } from 'react';
import { format } from 'date-fns';
import { useTheme } from '@mui/material';
import { Activity } from '../types/activity';
import { Child } from '../types/child';
import { CalendarEvent, parseActivityDate, generateRecurringDates } from '../utils/calendarUtils';

export interface CalendarActivity extends Activity {
  color?: string;
}

export const useCalendarEvents = (
  activities: CalendarActivity[],
  childProfiles: Child[]
): CalendarEvent[] => {
  const theme = useTheme();

  const calendarEvents = useMemo(() => {
    const events: CalendarEvent[] = [];

    activities.forEach((activity) => {
      try {
        // Parse the activity date with Safari compatibility
        const startDate = parseActivityDate(activity.date);

        // For recurring activities, generate multiple events
        if (activity.isRecurring && activity.recurrence) {
          const recurringDates = generateRecurringDates(startDate, activity.recurrence);
          
          // Create calendar events for each recurring date
          recurringDates.forEach((eventDate, dateIndex) => {
            const calendarEvent = createCalendarEvent(
              activity,
              eventDate,
              childProfiles,
              theme,
              `${activity.id}_${dateIndex}`
            );
            events.push(calendarEvent);
          });
        } else {
          // Single (non-recurring) event
          const calendarEvent = createCalendarEvent(
            activity,
            startDate,
            childProfiles,
            theme,
            activity.id
          );
          events.push(calendarEvent);
        }
      } catch (error) {
        console.error(`Error processing activity ${activity.title}:`, error);
      }
    });

    return events;
  }, [activities, childProfiles, theme]);

  return calendarEvents;
};

const createCalendarEvent = (
  activity: CalendarActivity,
  eventDate: Date,
  childProfiles: Child[],
  theme: any,
  eventId: string
): CalendarEvent => {
  const startDateTime = `${format(eventDate, 'yyyy-MM-dd')}T${activity.startTime || '00:00:00'}`;
  const endDateTime = `${format(eventDate, 'yyyy-MM-dd')}T${activity.endTime || '23:59:59'}`;
  
  let eventColor = theme.palette.primary.main;
  let eventBorderColor = theme.palette.primary.dark;

  // Determine event color based on child or activity color
  if (activity.childId) {
    const child = childProfiles.find(c => c.id === activity.childId);
    if (child?.colorCode) {
      eventColor = child.colorCode;
      eventBorderColor = child.colorCode;
    }
  } else if (activity.children && activity.children.length > 0) {
    const firstChildId = activity.children[0];
    const child = childProfiles.find(c => c.id === firstChildId);
    if (child?.colorCode) {
      eventColor = child.colorCode;
      eventBorderColor = child.colorCode;
    }
  } else if (activity.color) {
    eventColor = activity.color;
    eventBorderColor = activity.color;
  }

  // Get child name for display
  let childName = '';
  if (activity.childId) {
    const child = childProfiles.find(c => c.id === activity.childId);
    childName = child?.name || '';
  } else if (activity.children && activity.children.length > 0) {
    const childNames = activity.children
      .map(childId => childProfiles.find(c => c.id === childId)?.name)
      .filter(Boolean);
    childName = childNames.join(', ');
  }

  return {
    id: eventId,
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
      childName,
      isRecurring: activity.isRecurring,
      recurrence: activity.recurrence || undefined,
      originalId: activity.id
    }
  };
};