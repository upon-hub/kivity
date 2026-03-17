import React, { useState, useEffect } from 'react';
import {
  Box,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  FormControlLabel,
  Checkbox,
  RadioGroup,
  Radio,
  FormLabel,
  FormGroup,
  Button,
  Grid,
  ListItemText,
  SelectChangeEvent,
  Typography,
  Alert,
  Divider,
  alpha,
  useTheme,
  useMediaQuery,
  ToggleButtonGroup,
  ToggleButton,
} from '@mui/material';
import {
  LocationOn as LocationIcon,
  Wifi as WifiIcon,
  Bookmark as TemplateIcon,
  SportsBasketball as SportsIcon,
  School as SchoolIcon,
  LocalHospital as MedicalIcon,
  Celebration as SocialIcon,
  MusicNote as MusicIcon,
  Palette as ArtIcon,
  DirectionsRun as FitnessIcon,
  Church as ReligiousIcon,
} from '@mui/icons-material';
import { Child } from '../types/child';
import { Activity } from '../types/activity';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import AddressAutocomplete from './AddressAutocomplete';

// Date formatting utilities
const getCurrentDate = (): string => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getCurrentTime = (): string => {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

// Sanitize and format date for input field
const formatDateForInput = (dateStr: string): string => {
  if (!dateStr || typeof dateStr !== 'string') {
    return getCurrentDate();
  }

  const cleanDateStr = dateStr.trim();
  if (!cleanDateStr) {
    return getCurrentDate();
  }

  try {
    let date: Date;

    // Handle YYYY-MM-DD format (preferred for HTML date inputs)
    if (cleanDateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const [year, month, day] = cleanDateStr.split('-').map(p => parseInt(p, 10));
      if (year > 1900 && year < 2100 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        return cleanDateStr; // Already in correct format
      }
    }

    // Handle MM/DD/YYYY or DD/MM/YYYY formats
    if (cleanDateStr.includes('/')) {
      const parts = cleanDateStr.split('/');
      if (parts.length === 3) {
        const [part1, part2, part3] = parts.map(p => parseInt(p.trim(), 10));
        // Assume MM/DD/YYYY format for now (can be made configurable)
        if (part3 > 1900 && part3 < 2100 && part1 >= 1 && part1 <= 12 && part2 >= 1 && part2 <= 31) {
          date = new Date(part3, part1 - 1, part2);
        } else {
          throw new Error('Invalid date parts');
        }
      } else {
        throw new Error('Invalid date format');
      }
    } else {
      // Try to parse as-is
      date = new Date(cleanDateStr);
    }

    if (isNaN(date.getTime())) {
      console.warn('Failed to parse date:', cleanDateStr);
      return getCurrentDate();
    }

    // Format to YYYY-MM-DD
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  } catch (error) {
    console.error('Date formatting error:', error);
    return getCurrentDate();
  }
};

const formatDateForDisplay = (dateStr: string): string => {
  if (!dateStr) return '';

  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) {
      return dateStr;
    }

    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  } catch (error) {
    console.error('Date display formatting error:', error);
    return dateStr;
  }
};

// Normalize date to YYYY-MM-DD format with validation
const normalizeDate = (dateStr: string): string => {
  if (!dateStr || typeof dateStr !== 'string') {
    return '';
  }

  const cleanDateStr = dateStr.trim();
  if (!cleanDateStr) {
    return '';
  }

  try {
    // If already in YYYY-MM-DD format and valid, return as-is
    if (cleanDateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const [year, month, day] = cleanDateStr.split('-').map(p => parseInt(p, 10));
      if (year > 1900 && year < 2100 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        // Validate the actual date
        const testDate = new Date(year, month - 1, day);
        if (testDate.getFullYear() === year && testDate.getMonth() === month - 1 && testDate.getDate() === day) {
          return cleanDateStr;
        }
      }
    }

    // Parse and normalize
    const date = new Date(cleanDateStr);
    if (isNaN(date.getTime())) {
      console.warn('Invalid date for normalization:', cleanDateStr);
      return cleanDateStr; // Return original if parsing fails
    }

    // Return in YYYY-MM-DD format
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  } catch (error) {
    console.error('Date normalization error:', error);
    return cleanDateStr; // Return original on error
  }
};

// Activity templates for quick creation
interface ActivityTemplate {
  id: string;
  name: string;
  icon: React.ReactNode;
  color: string;
  defaultTitle: string;
  defaultDuration: number; // in minutes
  defaultLocation?: string;
  defaultNotes?: string;
  category: string;
}

const ACTIVITY_TEMPLATES: ActivityTemplate[] = [
  {
    id: 'soccer',
    name: 'Soccer Practice',
    icon: <SportsIcon />,
    color: '#4CAF50',
    defaultTitle: 'Soccer Practice',
    defaultDuration: 90,
    defaultLocation: 'Sports Field',
    category: 'Sports'
  },
  {
    id: 'basketball',
    name: 'Basketball',
    icon: <SportsIcon />,
    color: '#FF9800',
    defaultTitle: 'Basketball Practice',
    defaultDuration: 60,
    defaultLocation: 'Gymnasium',
    category: 'Sports'
  },
  {
    id: 'swimming',
    name: 'Swimming',
    icon: <FitnessIcon />,
    color: '#03A9F4',
    defaultTitle: 'Swimming Lesson',
    defaultDuration: 45,
    defaultLocation: 'Pool',
    category: 'Sports'
  },
  {
    id: 'school',
    name: 'School Day',
    icon: <SchoolIcon />,
    color: '#3F51B5',
    defaultTitle: 'School',
    defaultDuration: 360,
    defaultLocation: 'School',
    category: 'Education'
  },
  {
    id: 'tutoring',
    name: 'Tutoring',
    icon: <SchoolIcon />,
    color: '#9C27B0',
    defaultTitle: 'Tutoring Session',
    defaultDuration: 60,
    defaultNotes: 'Subject: ',
    category: 'Education'
  },
  {
    id: 'homework',
    name: 'Homework',
    icon: <SchoolIcon />,
    color: '#795548',
    defaultTitle: 'Homework Time',
    defaultDuration: 60,
    defaultLocation: 'Home',
    category: 'Education'
  },
  {
    id: 'doctor',
    name: 'Doctor Visit',
    icon: <MedicalIcon />,
    color: '#F44336',
    defaultTitle: 'Doctor Appointment',
    defaultDuration: 60,
    defaultLocation: 'Medical Center',
    defaultNotes: 'Reason: ',
    category: 'Medical'
  },
  {
    id: 'dentist',
    name: 'Dentist',
    icon: <MedicalIcon />,
    color: '#E91E63',
    defaultTitle: 'Dentist Appointment',
    defaultDuration: 45,
    defaultLocation: 'Dental Clinic',
    category: 'Medical'
  },
  {
    id: 'playdate',
    name: 'Playdate',
    icon: <SocialIcon />,
    color: '#FFEB3B',
    defaultTitle: 'Playdate',
    defaultDuration: 120,
    defaultNotes: 'With: ',
    category: 'Social'
  },
  {
    id: 'birthday',
    name: 'Birthday Party',
    icon: <SocialIcon />,
    color: '#FF5722',
    defaultTitle: 'Birthday Party',
    defaultDuration: 180,
    defaultNotes: 'Birthday of: ',
    category: 'Social'
  },
  {
    id: 'music',
    name: 'Music Lesson',
    icon: <MusicIcon />,
    color: '#673AB7',
    defaultTitle: 'Music Lesson',
    defaultDuration: 30,
    defaultNotes: 'Instrument: ',
    category: 'Arts'
  },
  {
    id: 'art',
    name: 'Art Class',
    icon: <ArtIcon />,
    color: '#00BCD4',
    defaultTitle: 'Art Class',
    defaultDuration: 60,
    category: 'Arts'
  },
  {
    id: 'dance',
    name: 'Dance Class',
    icon: <FitnessIcon />,
    color: '#E040FB',
    defaultTitle: 'Dance Class',
    defaultDuration: 60,
    defaultLocation: 'Dance Studio',
    category: 'Arts'
  },
  {
    id: 'religious',
    name: 'Religious Activity',
    icon: <ReligiousIcon />,
    color: '#607D8B',
    defaultTitle: 'Religious Service',
    defaultDuration: 90,
    category: 'Religious'
  }
];

interface ActivityFormDialogProps {
  open: boolean;
  onClose: () => void;
  activity: Activity;
  onSubmit: () => void;
  title: string;
  handleInputChange: (name: string, value: string) => void;
  handleSelectChange: (name: string, value: any) => void;
  children: Child[];
  onRecurrencePatternChange: (pattern: 'daily' | 'weekly' | 'monthly') => void;
  onToggleDay: (day: string) => void;
  weekdays: {name: string, value: string}[];
  isAdd?: boolean;
}

const ActivityFormDialog: React.FC<ActivityFormDialogProps> = ({
  open,
  onClose,
  activity,
  onSubmit,
  title,
  handleInputChange,
  handleSelectChange,
  children,
  onRecurrencePatternChange,
  onToggleDay,
  weekdays,
  isAdd = false
}): JSX.Element => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { user } = useAuth();
  const { t } = useLanguage();

  const [selectedDays, setSelectedDays] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [showTemplates, setShowTemplates] = useState(isAdd); // Show templates by default for new activities

  // Apply template to activity
  const applyTemplate = (template: ActivityTemplate) => {
    handleInputChange('title', template.defaultTitle);
    handleSelectChange('color', template.color);

    if (template.defaultLocation) {
      handleInputChange('location', template.defaultLocation);
    }

    if (template.defaultNotes) {
      handleInputChange('notes', template.defaultNotes);
    }

    // Calculate end time based on duration
    const startTime = activity.startTime || getCurrentTime();
    const [hours, minutes] = startTime.split(':').map(Number);
    const startMinutes = hours * 60 + minutes;
    const endMinutes = startMinutes + template.defaultDuration;
    const endHours = Math.floor(endMinutes / 60) % 24;
    const endMins = endMinutes % 60;
    const endTime = `${String(endHours).padStart(2, '0')}:${String(endMins).padStart(2, '0')}`;
    handleInputChange('endTime', endTime);

    setShowTemplates(false); // Hide templates after selection
  };

  useEffect(() => {
    if (children.length === 0) {
      setErrorMessage(t('form.noChildrenFound'));
    } else {
      setErrorMessage('');
    }
  }, [children, t]);

  useEffect(() => {
    if (activity.recurrence) {
      try {
        const recurrence = typeof activity.recurrence === 'string'
          ? JSON.parse(activity.recurrence)
          : activity.recurrence;

        if (recurrence && recurrence.days) {
          setSelectedDays(recurrence.days);
        }
      } catch (error) {
        console.error('Error parsing recurrence:', error);
      }
    }
  }, [activity.recurrence]);

  // Sanitize day selection
  const handleDayToggle = (day: string) => {
    if (!day || typeof day !== 'string') {
      console.error('Invalid day for toggle:', day);
      return;
    }

    const sanitizedDay = day.toLowerCase().trim();
    const validDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

    if (!validDays.includes(sanitizedDay)) {
      console.error('Invalid day name:', day);
      return;
    }

    const newSelectedDays = selectedDays.includes(sanitizedDay)
      ? selectedDays.filter(d => d !== sanitizedDay)
      : [...selectedDays, sanitizedDay];

    setSelectedDays(newSelectedDays);

    try {
      const currentRecurrence = activity.recurrence
        ? (typeof activity.recurrence === 'string' ? JSON.parse(activity.recurrence) : activity.recurrence)
        : { pattern: 'weekly', days: [], interval: 1, endDate: '' };

      const updatedRecurrence = {
        ...currentRecurrence,
        days: newSelectedDays.filter(d => validDays.includes(d)) // Additional sanitization
      };

      handleInputChange('recurrence', JSON.stringify(updatedRecurrence));
      onToggleDay(sanitizedDay);
    } catch (error) {
      console.error('Error updating recurrence days:', error);
    }
  };

  // Sanitize recurrence pattern change
  const handleRecurrencePatternChange = (pattern: string) => {
    if (!pattern || typeof pattern !== 'string') {
      console.error('Invalid pattern:', pattern);
      return;
    }

    const validPatterns = ['daily', 'weekly', 'monthly'];
    const sanitizedPattern = pattern.toLowerCase().trim();

    if (!validPatterns.includes(sanitizedPattern)) {
      console.error('Invalid recurrence pattern:', pattern);
      return;
    }

    try {
      const currentRecurrence = activity.recurrence
        ? (typeof activity.recurrence === 'string' ? JSON.parse(activity.recurrence) : activity.recurrence)
        : { pattern: 'weekly', days: [], interval: 1, endDate: '' };

      const updatedRecurrence = {
        ...currentRecurrence,
        pattern: sanitizedPattern as 'daily' | 'weekly' | 'monthly',
        // Reset days for daily/monthly patterns
        days: sanitizedPattern === 'weekly' ? (currentRecurrence.days || []) : []
      };

      handleInputChange('recurrence', JSON.stringify(updatedRecurrence));
      onRecurrencePatternChange(sanitizedPattern as 'daily' | 'weekly' | 'monthly');
    } catch (error) {
      console.error('Error updating recurrence pattern:', error);
    }
  };

  // Sanitize child selection
  const handleSelectChild = (childId: string) => {
    if (!childId || typeof childId !== 'string') {
      console.error('Invalid child ID:', childId);
      return;
    }

    const sanitizedChildId = childId.trim();
    if (!sanitizedChildId) {
      console.error('Empty child ID after sanitization');
      return;
    }

    const currentChildren = Array.isArray(activity.children) ? activity.children : [];
    const newChildren = currentChildren.includes(sanitizedChildId)
      ? currentChildren.filter(id => id !== sanitizedChildId)
      : [...currentChildren, sanitizedChildId];

    // Ensure we don't have duplicates and all are valid strings
    const sanitizedChildren = [...new Set(newChildren.filter(id => id && typeof id === 'string' && id.trim() !== ''))];

    handleSelectChange('children', sanitizedChildren);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          backgroundColor: theme.palette.background.paper,
          borderRadius: '16px',
          boxShadow: theme.shadows[8],
          border: `1px solid ${theme.palette.divider}`,
        }
      }}
    >
      <DialogTitle sx={{
        color: theme.palette.text.primary,
        fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
        fontWeight: 600,
        fontSize: { xs: '1.25rem', sm: '1.5rem' }
      }}>
        {title}
      </DialogTitle>
      <DialogContent>
        {errorMessage && (
          <Alert
            severity="warning"
            sx={{
              mb: 2,
              backgroundColor: alpha(theme.palette.warning.main, 0.1),
              color: theme.palette.warning.dark,
              border: `1px solid ${alpha(theme.palette.warning.main, 0.2)}`,
              '& .MuiAlert-icon': {
                color: theme.palette.warning.main
              }
            }}
          >
            {errorMessage}
          </Alert>
        )}

        {/* Activity Templates Section - Only show for new activities */}
        {isAdd && (
          <Box sx={{ mb: 3 }}>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                mb: 2
              }}
            >
              <Typography
                variant="subtitle2"
                sx={{
                  color: theme.palette.text.secondary,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1
                }}
              >
                <TemplateIcon sx={{ fontSize: '1.2rem' }} />
                {t('form.quickStartTemplates')}
              </Typography>
              <Button
                size="small"
                onClick={() => setShowTemplates(!showTemplates)}
                sx={{
                  textTransform: 'none',
                  color: theme.palette.primary.main,
                  fontSize: '0.8rem'
                }}
              >
                {showTemplates ? t('form.hideTemplates') : t('form.showTemplates')}
              </Button>
            </Box>

            {showTemplates && (
              <Box
                sx={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 1,
                  p: 2,
                  backgroundColor: alpha(theme.palette.primary.main, 0.04),
                  borderRadius: '12px',
                  border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`
                }}
              >
                {ACTIVITY_TEMPLATES.map((template) => (
                  <Chip
                    key={template.id}
                    icon={template.icon as React.ReactElement}
                    label={template.name}
                    onClick={() => applyTemplate(template)}
                    sx={{
                      backgroundColor: alpha(template.color, 0.15),
                      color: template.color,
                      fontWeight: 500,
                      '&:hover': {
                        backgroundColor: alpha(template.color, 0.25),
                        transform: 'scale(1.05)'
                      },
                      '& .MuiChip-icon': {
                        color: template.color
                      },
                      transition: 'all 0.2s ease'
                    }}
                  />
                ))}
              </Box>
            )}
          </Box>
        )}

        <Box component="form" sx={{ mt: 2 }}>
          <TextField
            required
            fullWidth
            label={t('form.activityName')}
            value={activity.title || ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange('title', e.target.value)}
            sx={{
              mb: 2,
              '& .MuiOutlinedInput-root': {
                '& fieldset': {
                  borderColor: theme.palette.divider,
                },
                '&:hover fieldset': {
                  borderColor: theme.palette.text.primary,
                },
                '&.Mui-focused fieldset': {
                  borderColor: theme.palette.primary.main,
                },
                color: theme.palette.text.primary,
                borderRadius: '12px',
              },
              '& .MuiInputLabel-root': {
                color: theme.palette.text.secondary,
                '&.Mui-focused': {
                  color: theme.palette.primary.main,
                },
              },
              '& .MuiInputBase-input': {
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
              }
            }}
          />

          {/* In-Person / Online toggle */}
          <Box sx={{ mb: 2 }}>
            <Typography
              variant="subtitle2"
              sx={{
                color: theme.palette.text.secondary,
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                fontWeight: 600,
                mb: 1,
              }}
            >
              {t('form.activityType')}
            </Typography>
            <ToggleButtonGroup
              exclusive
              value={activity.isOnline ? 'online' : 'inperson'}
              onChange={(_e, val) => {
                if (val !== null) {
                  handleSelectChange('isOnline', val === 'online');
                  if (val === 'online') {
                    handleInputChange('location', '');
                  }
                }
              }}
              size="small"
              sx={{
                gap: 1,
                '& .MuiToggleButton-root': {
                  borderRadius: '8px',
                  textTransform: 'none',
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                  fontWeight: 500,
                  px: 2,
                  color: theme.palette.text.secondary,
                  borderColor: theme.palette.divider,
                  '&.Mui-selected': {
                    color: theme.palette.primary.main,
                    backgroundColor: alpha(theme.palette.primary.main, 0.1),
                    borderColor: theme.palette.primary.main,
                  },
                  '&.Mui-selected:hover': {
                    backgroundColor: alpha(theme.palette.primary.main, 0.15),
                  },
                },
                '& .MuiToggleButtonGroup-grouped:not(:first-of-type)': {
                  marginLeft: 0,
                  borderLeft: `1px solid ${theme.palette.divider}`,
                  borderRadius: '8px',
                },
                '& .MuiToggleButtonGroup-grouped:not(:last-of-type)': {
                  borderRadius: '8px',
                },
              }}
            >
              <ToggleButton value="inperson">
                <LocationIcon sx={{ fontSize: 16, mr: 0.5 }} />
                {t('form.inPerson')}
              </ToggleButton>
              <ToggleButton value="online">
                <WifiIcon sx={{ fontSize: 16, mr: 0.5 }} />
                {t('form.online')}
              </ToggleButton>
            </ToggleButtonGroup>
          </Box>

          {/* Location address — only for in-person activities */}
          {!activity.isOnline && (
            <AddressAutocomplete
              value={activity.location || ''}
              onChange={(addr) => handleInputChange('location', addr)}
            />
          )}

          <FormControl fullWidth sx={{ mb: 2 }}>
            <InputLabel
              id="assign-children-label"
              sx={{
                color: theme.palette.text.secondary,
                '&.Mui-focused': {
                  color: theme.palette.primary.main,
                },
                // Ensure label doesn't overlap with content
                '&.MuiInputLabel-shrink': {
                  transform: 'translate(14px, -9px) scale(0.75)',
                  backgroundColor: theme.palette.background.paper,
                  padding: '0 4px',
                },
              }}
            >
              {t('form.assignChildren')}
            </InputLabel>
            <Select
              labelId="assign-children-label"
              label={t('form.assignChildren')}
              multiple
              value={Array.isArray(activity.children) ? activity.children : []}
              onChange={(e: SelectChangeEvent<string[]>) => handleSelectChange('children', e.target.value)}
              renderValue={(selected: unknown) => (
                <Box sx={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 0.5,
                  minHeight: '1.4375em', // Ensure minimum height to prevent layout shift
                  alignItems: 'center'
                }}>
                  {(selected as string[]).map((childId: string) => {
                    const child = children.find(c => c.id === childId);
                    return (
                      <Chip
                        key={childId}
                        label={child?.name || 'Child'}
                        size="small"
                        sx={{
                          bgcolor: alpha(child?.colorCode || theme.palette.primary.main, 0.2),
                          border: `1px solid ${alpha(child?.colorCode || theme.palette.primary.main, 0.5)}`,
                          color: theme.palette.text.primary,
                          fontWeight: 500,
                          borderRadius: '8px',
                          fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                          height: '24px', // Fixed height to prevent overflow
                        }}
                      />
                    );
                  })}
                </Box>
              )}
              MenuProps={{
                PaperProps: {
                  sx: {
                    maxHeight: 224,
                    width: 250,
                    backgroundColor: theme.palette.background.paper,
                    color: theme.palette.text.primary,
                    borderRadius: '12px',
                    border: `1px solid ${theme.palette.divider}`,
                  }
                }
              }}
              sx={{
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: theme.palette.divider,
                },
                '&:hover .MuiOutlinedInput-notchedOutline': {
                  borderColor: theme.palette.text.primary,
                },
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                  borderColor: theme.palette.primary.main,
                },
                color: theme.palette.text.primary,
                borderRadius: '12px',
                '.MuiSvgIcon-root': {
                  color: theme.palette.text.secondary,
                },
              }}
            >
              {children.map((child) => (
                <MenuItem key={child.id || ''} value={child.id || ''} sx={{
                  color: theme.palette.text.primary,
                  '&.Mui-selected': {
                    backgroundColor: alpha(theme.palette.primary.main, 0.15),
                  },
                  '&:hover': {
                    backgroundColor: alpha(theme.palette.primary.main, 0.05),
                  }
                }}>
                  <Checkbox
                    checked={child.id ? (activity.children?.includes(child.id) || false) : false}
                    sx={{
                      color: theme.palette.text.secondary,
                      '&.Mui-checked': {
                        color: theme.palette.primary.main,
                      }
                    }}
                  />
                  <ListItemText
                    primary={child.name}
                    sx={{
                      '& .MuiTypography-root': {
                        color: child.colorCode || theme.palette.primary.main,
                        fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                      }
                    }}
                  />
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControlLabel
            control={
              <Checkbox
                checked={activity.isRecurring || false}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  const isChecked = e.target.checked;
                  handleInputChange('isRecurring', isChecked.toString());

                  if (isChecked) {
                    const recurrence = {
                      pattern: 'weekly',
                      days: ['monday'],
                      interval: 1,
                      endDate: ''
                    };
                    handleInputChange('recurrence', JSON.stringify(recurrence));
                    setSelectedDays(['monday']);
                  } else {
                    handleInputChange('recurrence', '');
                    setSelectedDays([]);
                  }
                }}
                sx={{
                  color: theme.palette.text.secondary,
                  '&.Mui-checked': {
                    color: theme.palette.primary.main,
                  }
                }}
              />
            }
            label={
              <Typography sx={{
                color: theme.palette.text.primary,
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                fontWeight: 500
              }}>
                {t('form.recurringActivity')}
              </Typography>
            }
            sx={{ mb: 2 }}
          />

          {activity.isRecurring && (
            <Box sx={{
              mb: 2,
              p: 2,
              border: `1px solid ${theme.palette.divider}`,
              borderRadius: '12px',
              backgroundColor: alpha(theme.palette.primary.main, 0.02)
            }}>
              <FormControl component="fieldset" sx={{ mb: 2 }}>
                <FormLabel component="legend" sx={{
                  color: theme.palette.text.primary,
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                  fontWeight: 500,
                  mb: 1
                }}>
                  {t('form.recurrencePattern')}
                </FormLabel>
                <RadioGroup
                  row
                  value={(() => {
                    try {
                      const recurrence = activity.recurrence
                        ? (typeof activity.recurrence === 'string' ? JSON.parse(activity.recurrence) : activity.recurrence)
                        : null;
                      return recurrence?.pattern || 'weekly';
                    } catch {
                      return 'weekly';
                    }
                  })()}
                  onChange={(e) => handleRecurrencePatternChange(e.target.value)}
                >
                  <FormControlLabel
                    value="daily"
                    control={<Radio sx={{ color: theme.palette.text.secondary, '&.Mui-checked': { color: theme.palette.primary.main } }} />}
                    label={<Typography sx={{ color: theme.palette.text.primary, fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif' }}>{t('form.daily')}</Typography>}
                  />
                  <FormControlLabel
                    value="weekly"
                    control={<Radio sx={{ color: theme.palette.text.secondary, '&.Mui-checked': { color: theme.palette.primary.main } }} />}
                    label={<Typography sx={{ color: theme.palette.text.primary, fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif' }}>{t('form.weekly')}</Typography>}
                  />
                  <FormControlLabel
                    value="monthly"
                    control={<Radio sx={{ color: theme.palette.text.secondary, '&.Mui-checked': { color: theme.palette.primary.main } }} />}
                    label={<Typography sx={{ color: theme.palette.text.primary, fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif' }}>{t('form.monthly')}</Typography>}
                  />
                </RadioGroup>
              </FormControl>

              {(() => {
                try {
                  const recurrence = activity.recurrence
                    ? (typeof activity.recurrence === 'string' ? JSON.parse(activity.recurrence) : activity.recurrence)
                    : null;
                  return recurrence?.pattern === 'weekly';
                } catch {
                  return true;
                }
              })() && (
                <FormControl component="fieldset">
                  <FormLabel component="legend" sx={{
                    color: theme.palette.text.primary,
                    fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                    fontWeight: 500,
                    mb: 1
                  }}>
                    {t('form.selectDays')}
                  </FormLabel>
                  <FormGroup row>
                    {weekdays.map((day) => (
                      <FormControlLabel
                        key={day.value}
                        control={
                          <Checkbox
                            checked={selectedDays.includes(day.value)}
                            onChange={() => handleDayToggle(day.value)}
                            sx={{
                              color: theme.palette.text.secondary,
                              '&.Mui-checked': {
                                color: theme.palette.primary.main,
                              }
                            }}
                          />
                        }
                        label={
                          <Typography sx={{
                            color: theme.palette.text.primary,
                            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                            fontSize: '0.875rem'
                          }}>
                            {day.name}
                          </Typography>
                        }
                      />
                    ))}
                  </FormGroup>
                </FormControl>
              )}
            </Box>
          )}

          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid item xs={12} sm={4}>
                              <TextField
                  required
                  fullWidth
                  type="date"
                  label={t('form.startDate')}
                  value={formatDateForInput(activity.date || '')}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    const normalizedDate = normalizeDate(e.target.value);
                    handleInputChange('date', normalizedDate);
                  }}
                InputLabelProps={{ shrink: true }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    '& fieldset': {
                      borderColor: theme.palette.divider,
                    },
                    '&:hover fieldset': {
                      borderColor: theme.palette.text.primary,
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: theme.palette.primary.main,
                    },
                    color: theme.palette.text.primary,
                    borderRadius: '12px',
                  },
                  '& .MuiInputLabel-root': {
                    color: theme.palette.text.secondary,
                    '&.Mui-focused': {
                      color: theme.palette.primary.main,
                    },
                  },
                  '& .MuiInputBase-input': {
                    fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                  }
                }}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                required
                fullWidth
                type="time"
                label={t('form.startTime')}
                value={activity.startTime || ''}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange('startTime', e.target.value)}
                InputLabelProps={{ shrink: true }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    '& fieldset': {
                      borderColor: theme.palette.divider,
                    },
                    '&:hover fieldset': {
                      borderColor: theme.palette.text.primary,
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: theme.palette.primary.main,
                    },
                    color: theme.palette.text.primary,
                    borderRadius: '12px',
                  },
                  '& .MuiInputLabel-root': {
                    color: theme.palette.text.secondary,
                    '&.Mui-focused': {
                      color: theme.palette.primary.main,
                    },
                  },
                  '& .MuiInputBase-input': {
                    fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                  }
                }}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                type="time"
                label={t('form.endTime')}
                value={activity.endTime || ''}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange('endTime', e.target.value)}
                InputLabelProps={{ shrink: true }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    '& fieldset': {
                      borderColor: theme.palette.divider,
                    },
                    '&:hover fieldset': {
                      borderColor: theme.palette.text.primary,
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: theme.palette.primary.main,
                    },
                    color: theme.palette.text.primary,
                    borderRadius: '12px',
                  },
                  '& .MuiInputLabel-root': {
                    color: theme.palette.text.secondary,
                    '&.Mui-focused': {
                      color: theme.palette.primary.main,
                    },
                  },
                  '& .MuiInputBase-input': {
                    fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                  }
                }}
              />
            </Grid>
          </Grid>

          <TextField
            fullWidth
            multiline
            rows={3}
            label={t('form.notes')}
            value={activity.notes || ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange('notes', e.target.value)}
            sx={{
              '& .MuiOutlinedInput-root': {
                '& fieldset': {
                  borderColor: theme.palette.divider,
                },
                '&:hover fieldset': {
                  borderColor: theme.palette.text.primary,
                },
                '&.Mui-focused fieldset': {
                  borderColor: theme.palette.primary.main,
                },
                color: theme.palette.text.primary,
                borderRadius: '12px',
              },
              '& .MuiInputLabel-root': {
                color: theme.palette.text.secondary,
                '&.Mui-focused': {
                  color: theme.palette.primary.main,
                },
              },
              '& .MuiInputBase-input': {
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
              }
            }}
          />
        </Box>
      </DialogContent>
      <DialogActions sx={{ p: 3, gap: 2 }}>
        <Button
          onClick={onClose}
          sx={{
            color: theme.palette.text.secondary,
            borderColor: theme.palette.divider,
            '&:hover': {
              borderColor: theme.palette.text.primary,
              backgroundColor: alpha(theme.palette.text.primary, 0.04),
            },
            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            fontWeight: 500,
            borderRadius: '12px',
            textTransform: 'none',
            px: 3,
            py: 1
          }}
          variant="outlined"
        >
          {t('form.cancel')}
        </Button>
        <Button
          onClick={onSubmit}
          disabled={!activity.title || !activity.date || !activity.startTime || (Array.isArray(activity.children) ? activity.children.length === 0 : true)}
          sx={{
            backgroundColor: theme.palette.primary.main,
            color: theme.palette.primary.contrastText,
            '&:hover': {
              backgroundColor: theme.palette.primary.dark,
            },
            '&:disabled': {
              backgroundColor: theme.palette.action.disabledBackground,
              color: theme.palette.action.disabled,
            },
            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            fontWeight: 600,
            borderRadius: '12px',
            textTransform: 'none',
            px: 3,
            py: 1
          }}
          variant="contained"
        >
          {isAdd ? t('form.addActivity') : t('form.updateActivity')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ActivityFormDialog;
