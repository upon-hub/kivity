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
  useMediaQuery
} from '@mui/material';
import { Child } from '../types/child';
import { Activity } from '../types/activity';
import {
  CalendarMonth as CalendarIcon,
  Schedule as ScheduleIcon,
  LocationOn as LocationIcon,
  Person as PersonIcon,
  Notes as NotesIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';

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

const formatDateForInput = (dateStr: string): string => {
  if (!dateStr) return '';
  
  try {
    // Handle different date formats
    let date: Date;
    
    if (dateStr.includes('/')) {
      // Format: MM/DD/YYYY or DD/MM/YYYY
      const parts = dateStr.split('/');
      if (parts.length === 3) {
        // Assume MM/DD/YYYY format
        date = new Date(parseInt(parts[2]), parseInt(parts[0]) - 1, parseInt(parts[1]));
      } else {
        date = new Date(dateStr);
      }
    } else if (dateStr.includes('-')) {
      // Format: YYYY-MM-DD
      date = new Date(dateStr);
    } else {
      date = new Date(dateStr);
    }
    
    if (isNaN(date.getTime())) {
      return getCurrentDate();
    }
    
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

const normalizeDate = (dateStr: string): string => {
  if (!dateStr) return '';
  
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) {
      return dateStr;
    }
    
    // Return in YYYY-MM-DD format
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  } catch (error) {
    console.error('Date normalization error:', error);
    return dateStr;
  }
};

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
  
  const [selectedDays, setSelectedDays] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string>('');

  useEffect(() => {
    if (children.length === 0) {
      setErrorMessage('No children found. Please add a child from the Children page first.');
    } else {
      setErrorMessage('');
    }
  }, [children]);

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

  const handleDayToggle = (day: string) => {
    const newSelectedDays = selectedDays.includes(day)
      ? selectedDays.filter(d => d !== day)
      : [...selectedDays, day];
    
    setSelectedDays(newSelectedDays);
    
    try {
      const currentRecurrence = activity.recurrence 
        ? (typeof activity.recurrence === 'string' ? JSON.parse(activity.recurrence) : activity.recurrence)
        : { pattern: 'weekly', days: [], interval: 1, endDate: '' };
      
      const updatedRecurrence = {
        ...currentRecurrence,
        days: newSelectedDays
      };
      
      handleInputChange('recurrence', JSON.stringify(updatedRecurrence));
      onToggleDay(day);
    } catch (error) {
      console.error('Error updating recurrence days:', error);
    }
  };

  const handleRecurrencePatternChange = (pattern: string) => {
    try {
      const currentRecurrence = activity.recurrence 
        ? (typeof activity.recurrence === 'string' ? JSON.parse(activity.recurrence) : activity.recurrence)
        : { pattern: 'weekly', days: [], interval: 1, endDate: '' };
      
      const updatedRecurrence = {
        ...currentRecurrence,
        pattern: pattern as 'daily' | 'weekly' | 'monthly'
      };
      
      handleInputChange('recurrence', JSON.stringify(updatedRecurrence));
      onRecurrencePatternChange(pattern as 'daily' | 'weekly' | 'monthly');
    } catch (error) {
      console.error('Error updating recurrence pattern:', error);
    }
  };

  const handleSelectChild = (childId: string) => {
    const currentChildren = Array.isArray(activity.children) ? activity.children : [];
    const newChildren = currentChildren.includes(childId)
      ? currentChildren.filter(id => id !== childId)
      : [...currentChildren, childId];
    
    handleSelectChange('children', newChildren);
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
        
        <Box component="form" sx={{ mt: 2 }}>
          <TextField
            required
            fullWidth
            label="Activity Name"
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
          
          <TextField
            fullWidth
            label="Location"
            value={activity.location || ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange('location', e.target.value)}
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
              '& .MuiFormHelperText-root': {
                color: theme.palette.text.secondary,
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
              },
              '& .MuiInputBase-input': {
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
              }
            }}
            helperText="Address will be clickable to open in maps"
          />
          
          <FormControl fullWidth sx={{ mb: 2 }}>
            <InputLabel sx={{ 
              color: theme.palette.text.secondary,
              '&.Mui-focused': {
                color: theme.palette.primary.main,
              },
            }}>Assign Children *</InputLabel>
            <Select
              multiple
              value={Array.isArray(activity.children) ? activity.children : []}
              onChange={(e: SelectChangeEvent<string[]>) => handleSelectChange('children', e.target.value)}
              renderValue={(selected: unknown) => (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                  {(selected as string[]).map((childId: string) => {
                    const child = children.find(c => c.id === childId);
                    return (
                      <Chip
                        key={childId}
                        label={child?.name || 'Child'}
                        sx={{
                          bgcolor: alpha(child?.colorCode || theme.palette.primary.main, 0.2),
                          border: `1px solid ${alpha(child?.colorCode || theme.palette.primary.main, 0.5)}`,
                          color: theme.palette.text.primary,
                          fontWeight: 500,
                          borderRadius: '8px',
                          fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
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
                Recurring Activity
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
                  Recurrence Pattern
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
                    label={<Typography sx={{ color: theme.palette.text.primary, fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif' }}>Daily</Typography>}
                  />
                  <FormControlLabel 
                    value="weekly" 
                    control={<Radio sx={{ color: theme.palette.text.secondary, '&.Mui-checked': { color: theme.palette.primary.main } }} />} 
                    label={<Typography sx={{ color: theme.palette.text.primary, fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif' }}>Weekly</Typography>}
                  />
                  <FormControlLabel 
                    value="monthly" 
                    control={<Radio sx={{ color: theme.palette.text.secondary, '&.Mui-checked': { color: theme.palette.primary.main } }} />} 
                    label={<Typography sx={{ color: theme.palette.text.primary, fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif' }}>Monthly</Typography>}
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
                    Select Days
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
                  label="Start Date"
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
                label="Start Time"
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
                label="End Time"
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
            label="Notes"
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
          Cancel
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
          {isAdd ? 'Add Activity' : 'Update Activity'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ActivityFormDialog; 