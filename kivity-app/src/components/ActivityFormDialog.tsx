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
  SelectChangeEvent
} from '@mui/material';
import { Child } from '../types/child';
import { Activity } from '../types/activity';

// Current date in YYYY-MM-DD format
const getCurrentDate = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Current time in HH:MM format
const getCurrentTime = (): string => {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

// Format date for input field (from any format to YYYY-MM-DD)
const formatDateForInput = (dateStr: string): string => {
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

interface ActivityFormDialogProps {
  open: boolean;
  onClose: () => void;
  activity: any;
  onSubmit: () => void;
  title: string;
  handleInputChange: (name: string, value: string) => void;
  handleSelectChange: (name: string, value: any) => void;
  children: Child[];
}

const ActivityFormDialog: React.FC<ActivityFormDialogProps> = ({ 
  open, 
  onClose, 
  activity, 
  onSubmit, 
  title,
  handleInputChange,
  handleSelectChange,
  children
}): JSX.Element => {
  // Add local state to track selected days
  const [selectedDays, setSelectedDays] = useState<string[]>([]);
  
  // Update local state when activity changes
  useEffect(() => {
    console.log("Activity changed in form, recurrence:", activity.recurrence);
    if (activity.recurrence && Array.isArray(activity.recurrence.days)) {
      // Normalize day names to capitalize first letter
      const normalizedDays = activity.recurrence.days.map((day: string) => 
        day.charAt(0).toUpperCase() + day.slice(1).toLowerCase()
      );
      console.log("Setting selected days from activity:", normalizedDays);
      setSelectedDays(normalizedDays);
    } else {
      setSelectedDays([]);
    }
  }, [activity]);

  // Handle day selection (with local state first)
  const handleDayToggle = (day: string) => {
    console.log(`Toggling day ${day}, current days:`, selectedDays);
    let newDays: string[];
    
    // Normalize the day being toggled to match format in selectedDays
    const normalizedDay = day.charAt(0).toUpperCase() + day.slice(1).toLowerCase();
    
    if (selectedDays.includes(normalizedDay)) {
      newDays = selectedDays.filter((d) => d !== normalizedDay);
    } else {
      newDays = [...selectedDays, normalizedDay];
    }
    
    console.log("New selected days:", newDays);
    setSelectedDays(newDays);
    
    // Update the parent component with properly structured recurrence data
    // Use lowercase for storage to match backend expectations
    const updatedRecurrence = {
      pattern: activity.recurrence?.pattern || 'weekly',
      days: newDays.map((d: string) => d.toLowerCase()),
      interval: activity.recurrence?.interval || 1
    };
    
    console.log("Updated recurrence:", updatedRecurrence);
    handleInputChange('recurrence', JSON.stringify(updatedRecurrence));
  };

  // Handle recurrence pattern change directly
  const handleRecurrencePatternChange = (pattern: string) => {
    console.log(`Changing recurrence pattern to: ${pattern}`);
    
    const typedPattern = pattern as 'daily' | 'weekly' | 'monthly';
    let days = selectedDays;
    
    // If changing to weekly and no days selected, default to Monday
    if (typedPattern === 'weekly' && (!selectedDays || selectedDays.length === 0)) {
      days = ['Monday'];
      setSelectedDays(days);
    }
    
    // For non-weekly patterns, clear days
    if (typedPattern !== 'weekly') {
      days = [];
      setSelectedDays(days);
    }
    
    const recurrence = {
      pattern: typedPattern,
      days: days.map(day => day.toLowerCase()),
      interval: activity.recurrence?.interval || 1
    };
    
    console.log("New recurrence object:", recurrence);
    handleInputChange('recurrence', JSON.stringify(recurrence));
  };

  console.log("RENDER FORM: Selected days:", selectedDays);
  console.log("RENDER FORM: Activity recurrence days:", activity.recurrence?.days);
  console.log("RENDER FORM: Recurrence pattern:", activity.recurrence?.pattern);

  // All weekdays for selection
  const weekdays = [
    { value: 'Monday' },
    { value: 'Tuesday' },
    { value: 'Wednesday' },
    { value: 'Thursday' },
    { value: 'Friday' },
    { value: 'Saturday' },
    { value: 'Sunday' }
  ];

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Box component="form" sx={{ mt: 2 }}>
          <TextField
            required
            fullWidth
            label="Activity Name"
            value={activity.title || ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange('title', e.target.value)}
            sx={{ mb: 2 }}
          />
          
          <TextField
            fullWidth
            label="Location"
            value={activity.location || ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange('location', e.target.value)}
            sx={{ mb: 2 }}
            helperText="Address will be clickable to open in maps"
          />
          
          <FormControl fullWidth sx={{ mb: 2 }}>
            <InputLabel>Assign Children *</InputLabel>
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
                        label={child?.name || 'Unknown'}
                        sx={{
                          bgcolor: child?.colorCode || '#2196f3',
                          color: 'white'
                        }}
                      />
                    );
                  })}
                </Box>
              )}
              MenuProps={{
                PaperProps: {
                  style: {
                    maxHeight: 224,
                    width: 250
                  }
                }
              }}
            >
              {children.map((child) => (
                <MenuItem key={child.id} value={child.id}>
                  <Checkbox checked={activity.children?.includes(child.id)} />
                  <ListItemText 
                    primary={child.name}
                    sx={{
                      '& .MuiTypography-root': {
                        color: child.colorCode || '#2196f3'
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
                checked={activity.isRecurring || activity.recurring || false}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  const isChecked = e.target.checked;
                  handleInputChange('isRecurring', isChecked.toString());
                  handleInputChange('recurring', isChecked.toString());
                  
                  if (isChecked) {
                    // Initialize with proper recurrence object
                    const recurrence = {
                      pattern: 'weekly',
                      days: ['monday'],
                      interval: 1
                    };
                    handleInputChange('recurrence', JSON.stringify(recurrence));
                    // Initialize selected days with Monday to ensure UI consistency
                    setSelectedDays(['Monday']);
                  } else {
                    // Reset recurrence when unchecked
                    handleInputChange('recurrence', 'null');
                    setSelectedDays([]);
                  }
                }}
              />
            }
            label="Recurring Activity"
            sx={{ mb: 2, display: 'block' }}
          />

          {(activity.isRecurring || activity.recurring) && (
            <Box sx={{ mb: 2 }}>
              <FormControl component="fieldset">
                <FormLabel component="legend">Recurrence Pattern</FormLabel>
                <RadioGroup
                  value={(activity.recurrence && activity.recurrence.pattern) || 'weekly'}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    handleRecurrencePatternChange(e.target.value);
                  }}
                  row
                >
                  <FormControlLabel value="daily" control={<Radio />} label="Daily" />
                  <FormControlLabel value="weekly" control={<Radio />} label="Weekly" />
                  <FormControlLabel value="monthly" control={<Radio />} label="Monthly" />
                </RadioGroup>
              </FormControl>

              {(activity.isRecurring || activity.recurring) && 
               (activity.recurrence?.pattern === 'weekly') && (
                <FormGroup sx={{ mt: 2 }}>
                  <FormLabel component="legend">Select Days</FormLabel>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                    {weekdays.map((day) => {
                      // Ensure we're using the proper casing for comparison
                      const isChecked = selectedDays.some(
                        d => d.toLowerCase() === day.value.toLowerCase()
                      );
                      
                      return (
                        <FormControlLabel
                          key={day.value}
                          control={
                            <Checkbox
                              checked={isChecked}
                              onChange={() => handleDayToggle(day.value)}
                              name={day.value}
                            />
                          }
                          label={day.value}
                        />
                      );
                    })}
                  </Box>
                </FormGroup>
              )}
            </Box>
          )}

          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                required
                fullWidth
                type="date"
                label="Start Date"
                value={formatDateForInput(activity.date || getCurrentDate())}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  console.log(`Date changed to: ${e.target.value}`);
                  handleInputChange('date', e.target.value);
                }}
                InputLabelProps={{ shrink: true }}
                InputProps={{
                  onFocus: (e: React.FocusEvent<HTMLInputElement>) => e.target.select(), // Select all text on focus
                  inputProps: {
                    // Force browser to use native date picker with YYYY-MM-DD format
                    pattern: "\\d{4}-\\d{2}-\\d{2}"
                  }
                }}
              />
            </Grid>
            <Grid item xs={12} sm={3}>
              <TextField
                required
                fullWidth
                type="time"
                label="Start Time"
                value={activity.startTime || getCurrentTime()}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange('startTime', e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={3}>
              <TextField
                required
                fullWidth
                type="time"
                label="End Time"
                value={activity.endTime || getCurrentTime()}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange('endTime', e.target.value)}
                InputLabelProps={{ shrink: true }}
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
            sx={{ mb: 2 }}
          />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={onSubmit} variant="contained">
          {title === 'Add Activity' ? 'Add Activity' : 'Update Activity'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ActivityFormDialog; 