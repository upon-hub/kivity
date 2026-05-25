// Comprehensive validation utilities for the Kivity application
// These utilities ensure data integrity and prevent common issues

export interface ValidationResult {
  isValid: boolean;
  error?: string;
  sanitizedValue?: any;
}

// Date validation and sanitization
export const validateAndSanitizeDate = (dateStr: string): ValidationResult => {
  if (!dateStr || typeof dateStr !== 'string') {
    return {
      isValid: false,
      error: 'Date is required and must be a string'
    };
  }

  const cleanDateStr = dateStr.trim();
  if (!cleanDateStr) {
    return {
      isValid: false,
      error: 'Date cannot be empty'
    };
  }

  try {
    // Check if already in YYYY-MM-DD format
    if (cleanDateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const [year, month, day] = cleanDateStr.split('-').map(p => parseInt(p, 10));
      if (year >= 1900 && year <= 2100 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        // Validate actual date
        const testDate = new Date(year, month - 1, day);
        if (testDate.getFullYear() === year && testDate.getMonth() === month - 1 && testDate.getDate() === day) {
          return {
            isValid: true,
            sanitizedValue: cleanDateStr
          };
        }
      }
    }

    // Try to parse and normalize other formats
    const date = new Date(cleanDateStr);
    if (isNaN(date.getTime())) {
      return {
        isValid: false,
        error: 'Invalid date format'
      };
    }

    // Format to YYYY-MM-DD
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return {
      isValid: true,
      sanitizedValue: `${year}-${month}-${day}`
    };
  } catch (error) {
    return {
      isValid: false,
      error: 'Failed to parse date'
    };
  }
};

// Time validation and sanitization
export const validateAndSanitizeTime = (timeStr: string): ValidationResult => {
  if (!timeStr || typeof timeStr !== 'string') {
    return {
      isValid: false,
      error: 'Time is required and must be a string'
    };
  }

  const cleanTimeStr = timeStr.trim();
  if (!cleanTimeStr) {
    return {
      isValid: false,
      error: 'Time cannot be empty'
    };
  }

  // Validate HH:MM format
  if (!cleanTimeStr.match(/^\d{2}:\d{2}$/)) {
    return {
      isValid: false,
      error: 'Time must be in HH:MM format'
    };
  }

  const [hours, minutes] = cleanTimeStr.split(':').map(p => parseInt(p, 10));
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return {
      isValid: false,
      error: 'Invalid time values'
    };
  }

  return {
    isValid: true,
    sanitizedValue: cleanTimeStr
  };
};

// String validation with trim and length limits
export const validateAndSanitizeString = (
  str: string,
  fieldName: string,
  options: {
    required?: boolean;
    maxLength?: number;
    minLength?: number;
  } = {}
): ValidationResult => {
  const { required = false, maxLength = 1000, minLength = 0 } = options;

  if (str === null || str === undefined) {
    if (required) {
      return {
        isValid: false,
        error: `${fieldName} is required`
      };
    }
    return {
      isValid: true,
      sanitizedValue: ''
    };
  }

  if (typeof str !== 'string') {
    return {
      isValid: false,
      error: `${fieldName} must be a string`
    };
  }

  const cleanStr = str.trim();

  if (required && cleanStr.length === 0) {
    return {
      isValid: false,
      error: `${fieldName} is required`
    };
  }

  if (cleanStr.length < minLength) {
    return {
      isValid: false,
      error: `${fieldName} must be at least ${minLength} characters long`
    };
  }

  if (cleanStr.length > maxLength) {
    return {
      isValid: false,
      error: `${fieldName} cannot exceed ${maxLength} characters`
    };
  }

  return {
    isValid: true,
    sanitizedValue: cleanStr
  };
};

// Color code validation
export const validateColorCode = (colorStr: string): ValidationResult => {
  if (!colorStr || typeof colorStr !== 'string') {
    return {
      isValid: true,
      sanitizedValue: '#1976d2' // Default color
    };
  }

  const cleanColor = colorStr.trim();
  if (cleanColor.match(/^#[0-9A-Fa-f]{6}$/)) {
    return {
      isValid: true,
      sanitizedValue: cleanColor
    };
  }

  return {
    isValid: true,
    sanitizedValue: '#1976d2' // Default color if invalid
  };
};

// Array validation and sanitization
export const validateAndSanitizeArray = (
  arr: any[],
  fieldName: string,
  itemValidator?: (item: any) => ValidationResult
): ValidationResult => {
  if (!Array.isArray(arr)) {
    return {
      isValid: false,
      error: `${fieldName} must be an array`
    };
  }

  if (itemValidator) {
    const sanitizedItems = [];
    for (const item of arr) {
      const result = itemValidator(item);
      if (result.isValid) {
        sanitizedItems.push(result.sanitizedValue || item);
      }
    }
    return {
      isValid: true,
      sanitizedValue: sanitizedItems
    };
  }

  return {
    isValid: true,
    sanitizedValue: arr.filter(item => item !== null && item !== undefined)
  };
};

// Child ID validator
export const validateChildId = (childId: any): ValidationResult => {
  if (!childId || typeof childId !== 'string') {
    return {
      isValid: false,
      error: 'Invalid child ID'
    };
  }

  const cleanId = childId.trim();
  if (cleanId.length === 0) {
    return {
      isValid: false,
      error: 'Child ID cannot be empty'
    };
  }

  return {
    isValid: true,
    sanitizedValue: cleanId
  };
};

// Recurrence validation
export const validateRecurrence = (recurrence: any): ValidationResult => {
  if (!recurrence) {
    return {
      isValid: true,
      sanitizedValue: null
    };
  }

  if (typeof recurrence !== 'object') {
    return {
      isValid: false,
      error: 'Recurrence must be an object'
    };
  }

  const validPatterns = ['daily', 'weekly', 'monthly'];
  const pattern = validPatterns.includes(recurrence.pattern) ? recurrence.pattern : 'weekly';

  const days = Array.isArray(recurrence.days)
    ? recurrence.days.filter((day: any) => typeof day === 'string' && day.trim() !== '')
    : [];

  const interval = typeof recurrence.interval === 'number' && recurrence.interval > 0
    ? recurrence.interval : 1;

  const endDate = typeof recurrence.endDate === 'string' ? recurrence.endDate.trim() : '';

  // Validate end date if provided
  if (endDate) {
    const endDateValidation = validateAndSanitizeDate(endDate);
    if (!endDateValidation.isValid) {
      return {
        isValid: false,
        error: 'Invalid recurrence end date'
      };
    }
  }

  return {
    isValid: true,
    sanitizedValue: {
      pattern,
      days,
      interval,
      endDate
    }
  };
};

// Activity status validation
export const validateStatus = (status: string): ValidationResult => {
  const validStatuses = ['pending', 'completed', 'cancelled'];
  const cleanStatus = typeof status === 'string' ? status.trim().toLowerCase() : '';

  if (validStatuses.includes(cleanStatus)) {
    return {
      isValid: true,
      sanitizedValue: cleanStatus
    };
  }

  return {
    isValid: true,
    sanitizedValue: 'pending' // Default status
  };
};

// Comprehensive activity validation
export const validateActivityData = (activityData: any): ValidationResult => {
  const errors: string[] = [];
  const sanitizedData: any = {};

  // Validate title
  const titleValidation = validateAndSanitizeString(activityData.title, 'Title', {
    required: true,
    maxLength: 200,
    minLength: 1
  });
  if (!titleValidation.isValid) {
    errors.push(titleValidation.error!);
  } else {
    sanitizedData.title = titleValidation.sanitizedValue;
  }

  // Validate date
  const dateValidation = validateAndSanitizeDate(activityData.date);
  if (!dateValidation.isValid) {
    errors.push(dateValidation.error!);
  } else {
    sanitizedData.date = dateValidation.sanitizedValue;
  }

  // Validate start time
  const startTimeValidation = validateAndSanitizeTime(activityData.startTime);
  if (!startTimeValidation.isValid) {
    errors.push(startTimeValidation.error!);
  } else {
    sanitizedData.startTime = startTimeValidation.sanitizedValue;
  }

  // Validate end time (optional)
  if (activityData.endTime) {
    const endTimeValidation = validateAndSanitizeTime(activityData.endTime);
    if (!endTimeValidation.isValid) {
      errors.push(endTimeValidation.error!);
    } else {
      sanitizedData.endTime = endTimeValidation.sanitizedValue;
      if (sanitizedData.startTime && sanitizedData.endTime <= sanitizedData.startTime) {
        errors.push('End time must be after start time');
      }
    }
  }

  // Validate children array
  const childrenValidation = validateAndSanitizeArray(
    activityData.children,
    'Children',
    validateChildId
  );
  if (!childrenValidation.isValid) {
    errors.push(childrenValidation.error!);
  } else {
    sanitizedData.children = childrenValidation.sanitizedValue;
    if (sanitizedData.children.length === 0) {
      errors.push('At least one child must be assigned');
    } else {
      sanitizedData.childId = sanitizedData.children[0]; // Primary child
    }
  }

  // Validate optional fields
  sanitizedData.description = validateAndSanitizeString(activityData.description || '', 'Description', { maxLength: 1000 }).sanitizedValue;
  sanitizedData.location = validateAndSanitizeString(activityData.location || '', 'Location', { maxLength: 500 }).sanitizedValue;
  sanitizedData.notes = validateAndSanitizeString(activityData.notes || '', 'Notes', { maxLength: 2000 }).sanitizedValue;
  sanitizedData.color = validateColorCode(activityData.color).sanitizedValue;
  sanitizedData.status = validateStatus(activityData.status).sanitizedValue;

  // Validate recurrence
  if (activityData.isRecurring) {
    const recurrenceValidation = validateRecurrence(activityData.recurrence);
    if (!recurrenceValidation.isValid) {
      errors.push(recurrenceValidation.error!);
    } else {
      sanitizedData.recurrence = recurrenceValidation.sanitizedValue;
      sanitizedData.isRecurring = true;
    }
  } else {
    sanitizedData.isRecurring = false;
    sanitizedData.recurrence = null;
  }

  if (errors.length > 0) {
    return {
      isValid: false,
      error: errors.join('; ')
    };
  }

  return {
    isValid: true,
    sanitizedValue: sanitizedData
  };
};

// Export utility for easy use in components
export const sanitizeInput = (value: any, type: 'string' | 'date' | 'time' | 'color' = 'string'): any => {
  switch (type) {
    case 'date':
      const dateResult = validateAndSanitizeDate(value);
      return dateResult.isValid ? dateResult.sanitizedValue : '';
    case 'time':
      const timeResult = validateAndSanitizeTime(value);
      return timeResult.isValid ? timeResult.sanitizedValue : '';
    case 'color':
      return validateColorCode(value).sanitizedValue;
    case 'string':
    default:
      return validateAndSanitizeString(value, 'Field').sanitizedValue || '';
  }
};