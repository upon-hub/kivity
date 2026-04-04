import { CHILD_COLORS } from '../../constants/childColors';
import { CreateActivityData } from '../../types/activity';

// Get current date in YYYY-MM-DD format
export const getCurrentDate = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Get current time in HH:MM format
export const getCurrentTime = (): string => {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

// Get future date (3 months ahead) in YYYY-MM-DD format
export const getFutureDate = (): string => {
  const now = new Date();
  now.setMonth(now.getMonth() + 3);
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Utility function with improved validation
export const formatDateForInput = (dateStr: string): string => {
  if (!dateStr || typeof dateStr !== 'string') {
    return getCurrentDate();
  }

  const cleanDateStr = dateStr.trim();
  if (!cleanDateStr) {
    return getCurrentDate();
  }

  // If date is already in YYYY-MM-DD format and valid, return as is
  if (cleanDateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
    const [year, month, day] = cleanDateStr.split('-').map(p => parseInt(p, 10));
    if (year > 1900 && year < 2100 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return cleanDateStr;
    }
  }

  try {
    // Handle various formats
    if (cleanDateStr.includes('/')) {
      const parts = cleanDateStr.split('/');
      if (parts.length === 3) {
        // Try DD/MM/YYYY first, then MM/DD/YYYY
        const [part1, part2, part3] = parts.map(p => parseInt(p.trim(), 10));
        let year, month, day;

        // Determine format based on values
        if (part3 > 31) {
          // Third part is year
          year = part3;
          if (part1 > 12) {
            // DD/MM/YYYY
            day = part1;
            month = part2;
          } else {
            // MM/DD/YYYY
            month = part1;
            day = part2;
          }
        } else {
          throw new Error('Ambiguous date format');
        }

        if (year > 1900 && year < 2100 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
          return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        }
      }
    }

    // Fallback: try to parse as Date
    const date = new Date(cleanDateStr);
    if (!isNaN(date.getTime())) {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }

    throw new Error('Unable to parse date');
  } catch (e) {
    console.error('Error formatting date for input:', e);
    return getCurrentDate();
  }
};

// Format date for display (DD/MM/YYYY)
export const formatDateForDisplay = (dateString: string): string => {
  if (!dateString) return '';
  const [year, month, day] = dateString.split('-');
  return `${day}/${month}/${year}`;
};

// Format time for display (h:mm AM/PM)
export const formatTimeForDisplay = (timeString: string): string => {
  if (!timeString) return '';
  const [hours, minutes] = timeString.split(':');
  const hour = parseInt(hours);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  return `${displayHour}:${minutes} ${suffix}`;
};

// Create map link — Apple Maps on Apple devices, Google Maps elsewhere
export const createMapLink = (location?: string): string => {
  if (!location) return '';
  const isApple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  return isApple
    ? `https://maps.apple.com/?q=${encodeURIComponent(location)}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
};

export const activityColors = CHILD_COLORS;

export const weekdays = [
  { name: 'Monday', value: 'monday' },
  { name: 'Tuesday', value: 'tuesday' },
  { name: 'Wednesday', value: 'wednesday' },
  { name: 'Thursday', value: 'thursday' },
  { name: 'Friday', value: 'friday' },
  { name: 'Saturday', value: 'saturday' },
  { name: 'Sunday', value: 'sunday' }
];

export const emptyActivity: CreateActivityData = {
  title: '',
  description: '',
  parentId: '',
  childId: '',
  children: [],
  startTime: getCurrentTime(),
  endTime: getCurrentTime(),
  date: getCurrentDate(),
  status: 'pending',
  color: '#2196f3',
  isRecurring: false,
  recurrence: null,
  isCompleted: false,
  notes: '',
  location: ''
};

// Return an emoji based on activity title keywords
export const getActivityEmoji = (title: string): string => {
  const lowerTitle = title.toLowerCase();

  if (lowerTitle.includes('soccer') || lowerTitle.includes('football')) return '⚽';
  if (lowerTitle.includes('basketball')) return '🏀';
  if (lowerTitle.includes('baseball')) return '⚾';
  if (lowerTitle.includes('tennis')) return '🎾';
  if (lowerTitle.includes('volleyball')) return '🏐';
  if (lowerTitle.includes('rugby')) return '🏉';
  if (lowerTitle.includes('swim')) return '🏊';
  if (lowerTitle.includes('dance') || lowerTitle.includes('ballet')) return '💃';
  if (lowerTitle.includes('music') || lowerTitle.includes('piano') || lowerTitle.includes('guitar')) return '🎵';
  if (lowerTitle.includes('art') || lowerTitle.includes('paint') || lowerTitle.includes('draw')) return '🎨';
  if (lowerTitle.includes('math') || lowerTitle.includes('science')) return '🔬';
  if (lowerTitle.includes('read') || lowerTitle.includes('book')) return '📚';
  if (lowerTitle.includes('code') || lowerTitle.includes('program')) return '💻';
  if (lowerTitle.includes('doctor') || lowerTitle.includes('dentist') || lowerTitle.includes('appointment')) return '🩺';
  if (lowerTitle.includes('birthday') || lowerTitle.includes('party')) return '🎉';

  return '📅';
};
