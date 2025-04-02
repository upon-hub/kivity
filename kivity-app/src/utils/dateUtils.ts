// Date utilities for consistent date handling across the application

/**
 * Formats a date string to YYYY-MM-DD format for input fields
 * Handles both DD/MM/YYYY and YYYY-MM-DD formats, defaulting to current date if invalid
 */
export const formatDateForInput = (dateStr: string): string => {
  if (!dateStr) return getCurrentDate();
  try {
    // If date contains slashes, assume it's DD/MM/YYYY
    if (dateStr.includes('/')) {
      const [day, month, year] = dateStr.split('/');
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
    // If date is already in YYYY-MM-DD format, validate it
    if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const date = new Date(dateStr);
      if (!isNaN(date.getTime())) {
        return dateStr;
      }
    }
    return getCurrentDate();
  } catch (e) {
    console.error('Error formatting date:', e);
    return getCurrentDate();
  }
};

/**
 * Gets the current date in YYYY-MM-DD format
 */
export const getCurrentDate = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  const day = now.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Gets the current time in HH:MM format
 */
export const getCurrentTime = (): string => {
  const now = new Date();
  const hours = now.getHours().toString().padStart(2, '0');
  const minutes = now.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}`;
};

/**
 * Formats a date from YYYY-MM-DD to DD/MM/YYYY for display
 */
export const formatDateForDisplay = (dateString: string): string => {
  try {
    const [year, month, day] = dateString.split('-');
    return `${day}/${month}/${year}`;
  } catch (e) {
    console.error('Error formatting date for display:', e);
    return dateString;
  }
};

/**
 * Normalizes day names for consistent handling
 * Converts to format with first letter capitalized (e.g., "Monday")
 */
export const normalizeDay = (day: string): string => {
  if (!day) return '';
  return day.charAt(0).toUpperCase() + day.slice(1).toLowerCase();
};

/**
 * Normalizes an array of day names
 */
export const normalizeDays = (days: string[]): string[] => {
  if (!days || !Array.isArray(days)) return [];
  return days.map(normalizeDay);
}; 