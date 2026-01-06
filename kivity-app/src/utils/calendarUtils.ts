import { format } from 'date-fns';

export interface CalendarEvent {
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
    originalId?: string;
  };
}

// Format date to YYYY-MM-DD
export const formatDateKey = (date: Date): string => {
  return date.toISOString().split('T')[0];
};

// Format date for display (e.g., "Monday, January 1, 2023")
export const formatDateForDisplay = (date: Date): string => {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

// Parse date from various formats with Safari compatibility
export const parseActivityDate = (dateString: string): Date => {
  if (!dateString || typeof dateString !== 'string') {
    console.warn('Invalid date string provided:', dateString);
    return new Date();
  }

  // Clean up the date string
  const cleanDateString = dateString.trim();

  // Handle various date formats for Safari compatibility
  if (cleanDateString.includes('/')) {
    // Handle MM/DD/YYYY or DD/MM/YYYY formats
    const parts = cleanDateString.split('/');
    if (parts.length === 3) {
      // Assume MM/DD/YYYY format for now
      const [month, day, year] = parts.map(p => parseInt(p.trim(), 10));
      if (year && month && day && month <= 12 && day <= 31) {
        return new Date(year, month - 1, day);
      }
    }
  }

  if (cleanDateString.includes('T')) {
    // ISO format
    const date = new Date(cleanDateString);
    if (!isNaN(date.getTime())) {
      return date;
    }
  }

  if (cleanDateString.match(/^\d{4}-\d{2}-\d{2}$/)) {
    // YYYY-MM-DD format - most reliable for Safari
    const [year, month, day] = cleanDateString.split('-').map(p => parseInt(p, 10));
    if (year && month && day && month <= 12 && day <= 31) {
      return new Date(year, month - 1, day);
    }
  }

  // Fallback to standard Date parsing
  const fallbackDate = new Date(cleanDateString);
  if (!isNaN(fallbackDate.getTime())) {
    return fallbackDate;
  }

  // Final fallback to today if all parsing fails
  console.error('Failed to parse date:', dateString);
  return new Date();
};

// Sanitize and validate recurrence data
const sanitizeRecurrence = (recurrence: any) => {
  if (!recurrence || typeof recurrence !== 'object') {
    return null;
  }

  const validPatterns = ['daily', 'weekly', 'monthly'];
  const pattern = validPatterns.includes(recurrence.pattern) ? recurrence.pattern : 'weekly';

  const days = Array.isArray(recurrence.days)
    ? recurrence.days.filter((day: any) => typeof day === 'string' && day.length > 0)
    : [];

  const interval = typeof recurrence.interval === 'number' && recurrence.interval > 0
    ? recurrence.interval
    : 1;

  return { pattern, days, interval, endDate: recurrence.endDate || '' };
};

// Generate recurring dates for an activity
export const generateRecurringDates = (
  startDate: Date,
  recurrence: {
    pattern: 'daily' | 'weekly' | 'monthly';
    days?: string[];
    interval?: number;
    endDate?: string;
  }
): Date[] => {
  const recurringDates: Date[] = [];
  const currentDate = new Date();

  // Sanitize recurrence data
  const sanitizedRecurrence = sanitizeRecurrence(recurrence);
  if (!sanitizedRecurrence) {
    return [startDate]; // Return just the start date if recurrence is invalid
  }

  // Generate events for the next 3 years to cover long-term planning
  const endDate = new Date();
  endDate.setMonth(endDate.getMonth() + 36);

  // If user specified an end date, use the earlier of the two
  if (sanitizedRecurrence.endDate) {
    try {
      const userEndDate = parseActivityDate(sanitizedRecurrence.endDate);
      if (userEndDate < endDate) {
        endDate.setTime(userEndDate.getTime());
      }
    } catch (error) {
      console.warn('Invalid recurrence end date:', sanitizedRecurrence.endDate);
    }
  }
  
  if (sanitizedRecurrence.pattern === 'daily') {
    // Generate daily occurrences
    const current = new Date(startDate);
    let count = 0;
    while (current <= endDate && count < 1000) { // Safety limit
      recurringDates.push(new Date(current));
      current.setDate(current.getDate() + sanitizedRecurrence.interval);
      count++;
    }
  } else if (sanitizedRecurrence.pattern === 'weekly' && sanitizedRecurrence.days && sanitizedRecurrence.days.length > 0) {
    // Generate weekly occurrences based on selected days
    const dayMapping: { [key: string]: number } = {
      'sunday': 0, 'monday': 1, 'tuesday': 2, 'wednesday': 3,
      'thursday': 4, 'friday': 5, 'saturday': 6
    };
    
    // Start from current week
    const weekStart = new Date(currentDate);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());

    const current = new Date(weekStart);
    let count = 0;
    while (current <= endDate && count < 500) { // Safety limit
      sanitizedRecurrence.days.forEach((dayName: any) => {
        if (typeof dayName === 'string') {
          const dayNum = dayMapping[dayName.toLowerCase()];
          if (dayNum !== undefined) {
            const eventDate = new Date(current);
            eventDate.setDate(current.getDate() + dayNum);
            if (eventDate >= currentDate && eventDate <= endDate) {
              recurringDates.push(new Date(eventDate));
            }
          }
        }
      });
      current.setDate(current.getDate() + 7 * sanitizedRecurrence.interval);
      count++;
    }
  } else if (sanitizedRecurrence.pattern === 'monthly') {
    // Generate monthly occurrences
    const dayOfMonth = startDate.getDate();
    const current = new Date(currentDate.getFullYear(), currentDate.getMonth(), dayOfMonth);

    let count = 0;
    while (current <= endDate && count < 100) { // Safety limit
      if (current >= currentDate) {
        recurringDates.push(new Date(current));
      }
      current.setMonth(current.getMonth() + sanitizedRecurrence.interval);
      count++;
    }
  }
  
  return recurringDates;
};

// Get calendar days for a given month
export const getCalendarDays = (currentMonth: Date): (Date | null)[] => {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  
  // Get first day of the month
  const firstDayOfMonth = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  
  // Calculate the day of week the first day falls on (0 = Sunday, 6 = Saturday)
  const startingDayOfWeek = firstDayOfMonth.getDay();
  
  // Calculate days from previous month to show
  const daysFromPrevMonth = startingDayOfWeek;
  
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
  
  return calendarDays;
};