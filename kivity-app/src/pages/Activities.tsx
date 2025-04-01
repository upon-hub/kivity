import React, { useState, useEffect } from 'react';
import { 
  Box, 
  Typography, 
  Button, 
  Paper, 
  TextField, 
  Grid, 
  Card, 
  CardContent, 
  CardActions, 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions,
  IconButton,
  Divider,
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
  Snackbar,
  Alert,
  ListItemText,
  useTheme,
  useMediaQuery,
  Fab,
  Menu,
  CircularProgress,
  Tabs,
  Tab,
  Stack
} from '@mui/material';
import { 
  Add as AddIcon, 
  Edit as EditIcon, 
  Delete as DeleteIcon,
  Close as CloseIcon,
  CalendarMonth as CalendarIcon,
  Schedule as ScheduleIcon,
  LocationOn as LocationIcon,
  Notes as NotesIcon,
  FilterList as FilterIcon,
  CheckCircle as CheckCircleIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { getChildProfiles } from '../services/childProfileService';
import { createActivity, getActivities, updateActivity, deleteActivity } from '../services/activityService';
import { Child } from '../types/child';
import { Activity, CreateActivityData, UpdateActivityData } from '../types/activity';
import { deepOrange, deepPurple, blue, pink, green, red, amber, teal, indigo } from '@mui/material/colors';
import dayjs from 'dayjs';
import { format } from 'date-fns';
import { parse } from 'date-fns';
import { v4 as uuidv4 } from 'uuid';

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

interface ActivityState extends Activity {
  recurring?: boolean;
  recurrencePattern?: 'daily' | 'weekly' | 'monthly';
  recurrenceDays?: string[];
}

// Get current date in YYYY-MM-DD format
const getCurrentDate = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Get future date (3 months ahead) in YYYY-MM-DD format
const getFutureDate = (): string => {
  const now = new Date();
  now.setMonth(now.getMonth() + 3);
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Get current time in HH:MM format
const getCurrentTime = (): string => {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

// Format date for display (MM/DD/YYYY)
const formatDateForDisplay = (dateString: string): string => {
  if (!dateString) return '';
  const [year, month, day] = dateString.split('-');
  return `${month}/${day}/${year}`;
};

// Format time for display (h:mm AM/PM)
const formatTimeForDisplay = (timeString: string): string => {
  if (!timeString) return '';
  const [hours, minutes] = timeString.split(':');
  const hour = parseInt(hours);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  return `${displayHour}:${minutes} ${suffix}`;
};

// Create Google Maps link if location is provided
const createMapLink = (location?: string): string => {
  if (!location) return '';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
};

const activityColors = [
  { name: 'Blue', value: blue[500] },
  { name: 'Pink', value: pink[500] },
  { name: 'Purple', value: deepPurple[500] },
  { name: 'Orange', value: deepOrange[500] },
  { name: 'Green', value: green[500] },
  { name: 'Red', value: red[500] },
  { name: 'Amber', value: amber[500] },
  { name: 'Teal', value: teal[500] },
  { name: 'Indigo', value: indigo[500] }
];

const weekdays = [
  { name: 'Monday', value: 'monday' },
  { name: 'Tuesday', value: 'tuesday' },
  { name: 'Wednesday', value: 'wednesday' },
  { name: 'Thursday', value: 'thursday' },
  { name: 'Friday', value: 'friday' },
  { name: 'Saturday', value: 'saturday' },
  { name: 'Sunday', value: 'sunday' }
];

const emptyActivity: CreateActivityData = {
  title: '',
  location: '',
  date: getCurrentDate(),
  startTime: getCurrentTime(),
  endTime: getCurrentTime(),
  notes: '',
  isCompleted: false,
  isRecurring: false,
  recurrence: null,
  color: '#2196f3',
  childId: ''
};

const ActivityFormDialog = ({ 
  open, 
  onClose, 
  activity, 
  onSubmit, 
  title,
  handleInputChange,
  handleSelectChange,
  children
}: ActivityFormDialogProps) => {
  // Add local state to track selected days
  const [selectedDays, setSelectedDays] = useState<string[]>([]);
  
  // Update local state when activity changes
  useEffect(() => {
    console.log("Activity changed in form, recurrence:", activity.recurrence);
    if (activity.recurrence && Array.isArray(activity.recurrence.days)) {
      console.log("Setting selected days from activity:", activity.recurrence.days);
      setSelectedDays(activity.recurrence.days);
    } else {
      setSelectedDays([]);
    }
  }, [activity]);
  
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

  // Handle day selection (with local state first)
  const handleDayToggle = (day: string) => {
    console.log(`Toggling day ${day}, current days:`, selectedDays);
    let newDays: string[];
    
    if (selectedDays.includes(day)) {
      newDays = selectedDays.filter((d) => d !== day);
    } else {
      newDays = [...selectedDays, day];
    }
    
    console.log("New selected days:", newDays);
    setSelectedDays(newDays);
    
    // Update the parent component with properly structured recurrence data
    const updatedRecurrence = {
      pattern: activity.recurrence?.pattern || 'weekly',
      days: newDays,
      interval: activity.recurrence?.interval || 1
    };
    
    console.log("Updated recurrence:", updatedRecurrence);
    handleInputChange('recurrence', JSON.stringify(updatedRecurrence));
  };

  console.log("RENDER FORM: Selected days:", selectedDays);
  console.log("RENDER FORM: Activity recurrence days:", activity.recurrence?.days);

  console.log("RENDER FORM: Activity data:", JSON.stringify(activity));
  console.log("RENDER FORM: Recurrence:", activity.recurrence);
  console.log("RENDER FORM: Days:", activity.recurrence?.days);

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
            onChange={(e) => handleInputChange('title', e.target.value)}
            sx={{ mb: 2 }}
          />
          
          <TextField
            fullWidth
            label="Location"
            value={activity.location || ''}
            onChange={(e) => handleInputChange('location', e.target.value)}
            sx={{ mb: 2 }}
            helperText="Address will be clickable to open in maps"
          />
          
          <FormControl fullWidth sx={{ mb: 2 }}>
            <InputLabel>Assign Children *</InputLabel>
            <Select
              multiple
              value={Array.isArray(activity.children) ? activity.children : []}
              onChange={(e) => handleSelectChange('children', e.target.value)}
              renderValue={(selected: string[]) => (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                  {selected.map((childId: string) => {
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
                onChange={(e) => {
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
                  } else {
                    // Reset recurrence when unchecked
                    handleInputChange('recurrence', 'null');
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
                  onChange={(e) => {
                    const pattern = e.target.value as 'daily' | 'weekly' | 'monthly';
                    const recurrence = {
                      pattern,
                      days: pattern === 'weekly' ? (selectedDays.length > 0 ? selectedDays : ['Monday']) : [],
                      interval: 1
                    };
                    console.log("Changing recurrence pattern to:", pattern, recurrence);
                    handleInputChange('recurrence', JSON.stringify(recurrence));
                  }}
                >
                  <FormControlLabel value="daily" control={<Radio />} label="Daily" />
                  <FormControlLabel value="weekly" control={<Radio />} label="Weekly" />
                  <FormControlLabel value="monthly" control={<Radio />} label="Monthly" />
                </RadioGroup>
              </FormControl>

              {(activity.isRecurring || activity.recurring) && 
               (activity.recurrence?.pattern === 'weekly' || !activity.recurrence) && (
                <FormGroup sx={{ mt: 2 }}>
                  <FormLabel component="legend">Select Days</FormLabel>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                    {[
                      { value: 'Monday' },
                      { value: 'Tuesday' },
                      { value: 'Wednesday' },
                      { value: 'Thursday' },
                      { value: 'Friday' },
                      { value: 'Saturday' },
                      { value: 'Sunday' }
                    ].map((day) => (
                      <FormControlLabel
                        key={day.value}
                        control={
                          <Checkbox
                            checked={selectedDays.includes(day.value)}
                            onChange={() => handleDayToggle(day.value)}
                            name={day.value}
                          />
                        }
                        label={day.value}
                      />
                    ))}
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
                onChange={(e) => {
                  console.log(`Date changed to: ${e.target.value}`);
                  handleInputChange('date', e.target.value);
                }}
                InputLabelProps={{ shrink: true }}
                InputProps={{
                  onFocus: (e) => e.target.select() // Select all text on focus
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
                onChange={(e) => handleInputChange('startTime', e.target.value)}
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
                onChange={(e) => handleInputChange('endTime', e.target.value)}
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
            onChange={(e) => handleInputChange('notes', e.target.value)}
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

const Activities: React.FC = () => {
  const { user } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.down('md'));
  
  // State variables - Initialize arrays as empty arrays
  const [activities, setActivities] = useState<Activity[]>([]);
  const [children, setChildren] = useState<Child[]>([]);
  const [openAddDialog, setOpenAddDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [currentActivity, setCurrentActivity] = useState<ActivityState>({
    id: '',
    title: '',
    description: '',
    parentId: '',
    childId: '',
    children: [],
    startTime: getCurrentTime(),
    endTime: getCurrentTime(),
    date: getCurrentDate(),
    status: 'pending',
    colorCode: '#2196f3',
    color: '#2196f3',
    location: '',
    notes: '',
    isRecurring: false,
    recurrence: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [loading, setLoading] = useState(false); // Set to false initially to avoid premature loading screens
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [activityToDelete, setActivityToDelete] = useState<string | null>(null);

  // New activity state matching updated Activity interface
  const [newActivity, setNewActivity] = useState<CreateActivityData>({
    title: '',
    location: '',
    date: getCurrentDate(),
    startTime: getCurrentTime(),
    endTime: getCurrentTime(),
    notes: '',
    isCompleted: false,
    isRecurring: false,
    recurrence: null,
    color: '#2196f3',
    childId: ''
  });

  // Load children and activities
  useEffect(() => {
    const fetchData = async () => {
      if (!user) {
        console.log('Activities: No user found, skipping data fetch');
        return;
      }
      
      try {
        setLoading(true);
        console.log('Activities: Starting to fetch data for user:', user.uid);
        
        // Load children first
        console.log('Activities: Fetching child profiles...');
        const childrenData = await getChildProfiles(user.uid);
        console.log('Activities: Child profiles fetched:', childrenData ? childrenData.length : 0, 'children');
        
        if (childrenData && childrenData.length > 0) {
          console.log('Activities: Child data details:', 
            childrenData.map(child => ({ id: child.id, name: child.name }))
          );
          setChildren(childrenData);
          
          // If we have at least one child, pre-select it for new activities
          if (childrenData.length > 0) {
            setNewActivity(prev => ({
              ...prev,
              childId: childrenData[0].id,
              color: childrenData[0].colorCode || '#2196f3'
            }));
          }
        } else {
          console.log('Activities: No children found for this user');
          setChildren([]);
        }
        
        // Then load activities for this user
        console.log('Activities: Fetching activities...');
        const userActivities = await getActivities(user.uid);
        console.log('Activities: Activities fetched:', userActivities ? userActivities.length : 0, 'activities');
        setActivities(userActivities || []); 
        
        console.log('Activities: Data fetch complete');
        setLoading(false);
      } catch (error) {
        console.error('Activities: Error loading data:', error);
        setSnackbar({ open: true, message: 'Failed to load data. Please try again.', severity: 'error' });
        setLoading(false);
        // Initialize with empty arrays on error
        setChildren([]);
        setActivities([]);
      }
    };
    
    console.log('Activities: Initial data fetch triggered');
    fetchData();
  }, [user]);

  const handleFilterClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleFilterClose = () => {
    setAnchorEl(null);
  };

  const handleFilterSelect = (value: string) => {
    setSelectedFilter(value);
    handleFilterClose();
  };

  const handleAddDialogOpen = () => {
    console.log('Activities: Opening add dialog, available children:', children.length);
    
    // Create a starting activity with the first child selected if available
    const defaultChildId = children.length > 0 ? children[0].id : '';
    const defaultColor = children.length > 0 ? (children[0].colorCode || '#2196f3') : '#2196f3';
    
    const newActivityData: ActivityState = {
      id: '',
      title: '',
      description: '',
      parentId: user?.uid || '',
      childId: defaultChildId,
      children: [],
      startTime: getCurrentTime(),
      endTime: getCurrentTime(),
      date: getCurrentDate(),
      status: 'pending',
      colorCode: defaultColor,
      color: defaultColor,
      location: '',
      notes: '',
      isRecurring: false,
      recurrence: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      recurring: false
    };
    
    console.log('Activities: Setting current activity with defaultChildId:', defaultChildId);
    setCurrentActivity(newActivityData);
    setOpenAddDialog(true);
  };

  const handleEditDialogOpen = (activity: Activity) => {
    console.log('Opening edit dialog with original activity:', activity);
    
    const mappedActivity: ActivityState = {
      ...activity,
      recurring: activity.isRecurring || false,
      recurrencePattern: activity.recurrence?.pattern || 'weekly',
      recurrenceDays: activity.recurrence?.days || []
    };
    
    console.log('Mapped activity for edit:', mappedActivity);
    setCurrentActivity(mappedActivity);
    setOpenEditDialog(true);
  };

  const handleDialogClose = () => {
    setOpenAddDialog(false);
    setOpenEditDialog(false);
  };

  const handleInputChange = (name: string, value: string) => {
    console.log(`INPUT CHANGE: ${name} = ${value}`);
    
    if (name === 'recurrence') {
      try {
        const recurrenceValue = value === 'null' ? null : JSON.parse(value);
        console.log(`Parsed recurrence:`, recurrenceValue);
        
        setCurrentActivity((prev: ActivityState) => ({
          ...prev,
          recurrence: recurrenceValue ? {
            pattern: recurrenceValue.pattern as 'daily' | 'weekly' | 'monthly',
            days: Array.isArray(recurrenceValue.days) ? recurrenceValue.days : [],
            interval: recurrenceValue.interval || 1
          } : null
        }));
      } catch (error) {
        console.error('Error parsing recurrence JSON:', error);
      }
    } else if (name === 'date') {
      console.log(`Setting date to: ${value}`);
      setCurrentActivity((prev: ActivityState) => ({
        ...prev,
        date: value
      }));
    } else if (name === 'location') {
      console.log(`Setting location to: ${value}`);
      setCurrentActivity((prev: ActivityState) => ({
        ...prev,
        location: value
      }));
    } else if (name === 'isRecurring' || name === 'recurring') {
      const boolValue = value.toLowerCase() === 'true';
      console.log(`Setting ${name} to: ${boolValue}`);
      
      setCurrentActivity((prev: ActivityState) => ({
        ...prev,
        isRecurring: boolValue,
        recurring: boolValue,
        recurrence: boolValue ? {
          pattern: 'weekly',
          days: [],
          interval: 1
        } : null
      }));
    } else {
      setCurrentActivity((prev: ActivityState) => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleSelectChange = (name: string, value: any) => {
    console.log(`Select change: ${name} = ${value}`);
    if (name === 'children') {
      setCurrentActivity((prev: ActivityState) => ({
        ...prev,
        children: Array.isArray(value) ? value : []
      }));
    } else {
      setCurrentActivity((prev: ActivityState) => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleRecurrencePatternChange = (pattern: 'daily' | 'weekly' | 'monthly') => {
    setCurrentActivity((prev: ActivityState) => ({
      ...prev,
      recurrence: {
        pattern,
        days: pattern === 'weekly' ? ['monday'] : [],
        interval: 1
      }
    }));
  };

  const handleAddActivity = async () => {
    if (!user) {
      console.log('Activities: Cannot add activity - no user logged in');
      return;
    }

    try {
      console.log('Activities: Adding new activity:', JSON.stringify(currentActivity));
      setLoading(true);
      
      const childId = currentActivity.childId || 
        (Array.isArray(currentActivity.children) && currentActivity.children.length > 0 
          ? currentActivity.children[0] 
          : '');
      
      // Ensure proper date format
      const formattedDate = formatDateForInput(currentActivity.date || getCurrentDate());
      console.log('Formatted date:', formattedDate);
      
      // Create a properly formatted recurrence object if activity is recurring
      let recurrenceData = null;
      if (currentActivity.isRecurring) {
        recurrenceData = {
          pattern: (currentActivity.recurrence?.pattern || 'weekly') as 'daily' | 'weekly' | 'monthly',
          days: Array.isArray(currentActivity.recurrence?.days) 
            ? currentActivity.recurrence.days.map(day => day.toLowerCase())
            : [],
          interval: 1
        };
        console.log('Recurrence data:', JSON.stringify(recurrenceData));
      }
      
      const activityData: CreateActivityData = {
        title: currentActivity.title || '',
        date: formattedDate,
        startTime: currentActivity.startTime || getCurrentTime(),
        endTime: currentActivity.endTime || getCurrentTime(),
        location: currentActivity.location || '',
        notes: currentActivity.notes || '',
        childId: childId,
        children: Array.isArray(currentActivity.children) ? currentActivity.children : [],
        color: currentActivity.color || '#2196f3',
        isRecurring: Boolean(currentActivity.isRecurring),
        recurrence: recurrenceData,
        isCompleted: false
      };

      console.log('Activities: Submitting activity data:', JSON.stringify(activityData));
      
      handleDialogClose();
      
      const addedActivity = await createActivity(activityData, user.uid);
      console.log('Activities: Activity added successfully with ID:', addedActivity.id);
      
      const updatedActivities = await getActivities(user.uid);
      setActivities(updatedActivities || []);
      
      setSnackbar({ open: true, message: 'Activity added successfully!', severity: 'success' });
    } catch (error) {
      console.error('Activities: Error adding activity:', error);
      setSnackbar({ 
        open: true, 
        message: `Failed to add activity: ${error instanceof Error ? error.message : 'Unknown error'}`, 
        severity: 'error' 
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateActivity = async () => {
    if (!user || !currentActivity.id) {
      setSnackbar({ open: true, message: 'Cannot update activity: Invalid data', severity: 'error' });
      return;
    }

    try {
      setLoading(true);
      console.log('Updating activity with original data:', JSON.stringify(currentActivity));
      
      // Ensure proper date format
      const formattedDate = formatDateForInput(currentActivity.date || getCurrentDate());
      console.log('Formatted date:', formattedDate);
      
      // Create a properly formatted recurrence object if activity is recurring
      let recurrenceData = null;
      if (currentActivity.isRecurring) {
        recurrenceData = {
          pattern: (currentActivity.recurrence?.pattern || 'weekly') as 'daily' | 'weekly' | 'monthly',
          days: Array.isArray(currentActivity.recurrence?.days) 
            ? currentActivity.recurrence.days.map(day => day.toLowerCase())
            : [],
          interval: 1
        };
        console.log('Recurrence data:', JSON.stringify(recurrenceData));
      }
      
      const activityData: UpdateActivityData = {
        title: currentActivity.title,
        location: currentActivity.location || '',
        date: formattedDate,
        startTime: currentActivity.startTime,
        endTime: currentActivity.endTime,
        notes: currentActivity.notes || '',
        childId: currentActivity.childId || currentActivity.children?.[0] || '',
        children: currentActivity.children || [],
        color: currentActivity.color || '#2196f3',
        isRecurring: Boolean(currentActivity.isRecurring),
        recurrence: recurrenceData
      };

      console.log('Updating activity with data:', JSON.stringify(activityData));
      
      handleDialogClose();
      
      await updateActivity(currentActivity.id, activityData);
      
      const updatedActivities = await getActivities(user.uid);
      setActivities(updatedActivities || []);
      
      setSnackbar({ open: true, message: 'Activity updated successfully!', severity: 'success' });
    } catch (error) {
      console.error('Error updating activity:', error);
      setSnackbar({ 
        open: true, 
        message: `Failed to update activity: ${error instanceof Error ? error.message : 'Unknown error'}`, 
        severity: 'error' 
      });
    } finally {
      setLoading(false);
    }
  };

  const openDeleteDialog = (id: string) => {
    setActivityToDelete(id);
    setDeleteDialogOpen(true);
  };

  const handleDeleteActivity = async () => {
    if (!activityToDelete) return;
    
    try {
      setLoading(true);
      await deleteActivity(activityToDelete);
      setActivities(activities.filter(activity => activity.id !== activityToDelete));
      setSnackbar({ open: true, message: 'Activity removed successfully!', severity: 'success' });
    } catch (error) {
      console.error('Error deleting activity:', error);
      setSnackbar({ open: true, message: 'Failed to delete activity. Please try again.', severity: 'error' });
    } finally {
      setLoading(false);
      setDeleteDialogOpen(false);
      setActivityToDelete(null);
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  // Format recurrence for display
  const formatRecurrence = (activity: Activity) => {
    if (!activity.isRecurring || !activity.recurrence) return '';
    
    const { pattern, days } = activity.recurrence;
    if (!pattern) return '';
    
    if (pattern === 'daily') return 'Daily';
    if (pattern === 'weekly' && Array.isArray(days)) {
      const validDays = days.filter(day => typeof day === 'string' && day !== 'recurrenceDays');
      return validDays.length > 0 ? 
        `Weekly (${validDays.map(day => day.charAt(0).toUpperCase() + day.slice(1, 3)).join(', ')})` :
        'Weekly';
    }
    return pattern === 'monthly' ? 'Monthly' : '';
  };

  // Get the list of children for an activity
  const getActivityChildren = (activity: Activity) => {
    if (!activity) return [];
    
    // Check if activity.children exists and is an array
    if (!activity.children || !Array.isArray(activity.children)) {
      // Fallback to using childId if children array is not available
      if (activity.childId) {
        const child = children.find(c => c.id === activity.childId);
        return child ? [child] : [];
      }
      return [];
    }
    
    if (!children || !Array.isArray(children)) return [];
    
    // Filter children based on the activity.children array
    return children.filter(child => activity.children!.includes(child.id));
  };

  // Filter activities by child if needed
  const filteredActivities = selectedFilter === 'all' 
    ? activities 
    : activities.filter(activity => activity.childId === selectedFilter);

  // Filter day handler with type
  const handleToggleDay = (dayToToggle: string) => {
    if (currentActivity) {
      const recurrence = currentActivity.recurrence || { pattern: 'weekly', days: [], interval: 1 };
      const currentDays = Array.isArray(recurrence.days) ? [...recurrence.days] : [];
      const newDays = currentDays.includes(dayToToggle)
        ? currentDays.filter(day => day !== dayToToggle)
        : [...currentDays, dayToToggle];
      
      setCurrentActivity((prev: ActivityState) => ({
        ...prev,
        recurrence: {
          ...recurrence,
          days: newDays
        }
      }));
    }
  };

  const handleRecurrenceChange = (activity: Activity) => {
    if (activity.recurrence) {
      setCurrentActivity((prev: ActivityState) => ({
        ...prev,
        childName: activity.childName,
        isRecurring: true,
        recurrence: activity.recurrence as typeof prev.recurrence
      }));
    }
  };

  return (
    <Box sx={{ p: isMobile ? 2 : 3 }}>
      {/* Mobile-optimized header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" component="h1" sx={{ mb: 2, fontSize: { xs: '1.5rem', sm: '2rem' } }}>
          Activities Management
        </Typography>
        
        {/* Controls - adaptive for mobile/desktop */}
        <Box sx={{ 
          display: 'flex', 
          flexDirection: isMobile ? 'column' : 'row',
          gap: 2,
          justifyContent: 'space-between', 
          alignItems: isMobile ? 'stretch' : 'center',
          width: '100%'
        }}>
          {/* Desktop filter */}
          {!isMobile && (
            <FormControl variant="outlined" size="small" sx={{ minWidth: 200 }}>
              <InputLabel id="filter-label">Filter by Child</InputLabel>
              <Select
                labelId="filter-label"
                id="filter"
                value={selectedFilter}
                onChange={(e) => setSelectedFilter(e.target.value as string)}
                label="Filter by Child"
              >
                <MenuItem value="all">All Children</MenuItem>
                {children.map(child => (
                  <MenuItem key={child.id} value={child.id}>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <Box sx={{ 
                        width: 12, 
                        height: 12, 
                        borderRadius: '50%', 
                        bgcolor: child.colorCode,
                        mr: 1
                      }} />
                      {child.name}
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}
          
          {/* Mobile filter button and add button */}
          <Box sx={{ 
            display: 'flex', 
            justifyContent: isMobile ? 'space-between' : 'flex-end',
            width: '100%', 
            gap: 1 
          }}>
            {isMobile && (
              <>
                <Button
                  variant="outlined"
                  startIcon={<FilterIcon />}
                  onClick={handleFilterClick}
                  sx={{ flexGrow: 1 }}
                >
                  {selectedFilter === 'all' ? 'All Children' : children.find(c => c.id === selectedFilter)?.name || 'Filter'}
                </Button>
                <Menu
                  anchorEl={anchorEl}
                  open={Boolean(anchorEl)}
                  onClose={handleFilterClose}
                  PaperProps={{
                    style: {
                      width: '200px',
                    },
                  }}
                >
                  <MenuItem
                    selected={selectedFilter === 'all'}
                    onClick={() => handleFilterSelect('all')}
                    sx={{ fontSize: '1rem' }}
                  >
                    All Children
                  </MenuItem>
                  <Divider />
                  {children.map(child => (
                    <MenuItem 
                      key={child.id} 
                      onClick={() => handleFilterSelect(child.id)}
                      selected={selectedFilter === child.id}
                      sx={{ fontSize: '1rem' }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                        <Box sx={{ 
                          width: 12, 
                          height: 12, 
                          borderRadius: '50%', 
                          bgcolor: child.colorCode,
                          mr: 1
                        }} />
                        {child.name}
                      </Box>
                    </MenuItem>
                  ))}
                </Menu>
              </>
            )}
            
            <Button 
              variant="contained" 
              startIcon={<AddIcon />}
              onClick={handleAddDialogOpen}
              sx={{ 
                whiteSpace: 'nowrap',
                flexGrow: isMobile ? 1 : 0
              }}
            >
              Add Activity
            </Button>
          </Box>
        </Box>
      </Box>

      {/* Activities List */}
      <Grid container spacing={isMobile ? 2 : 3}>
        {filteredActivities.length === 0 ? (
          <Grid item xs={12}>
            <Paper sx={{ p: 3, textAlign: 'center' }}>
              <Typography variant="body1" color="text.secondary" sx={{ fontSize: { xs: '1rem', sm: '1.1rem' } }}>
                No activities added yet. Click "Add Activity" to get started.
              </Typography>
            </Paper>
          </Grid>
        ) : (
          filteredActivities.map((activity) => (
            <Grid item xs={12} sm={6} lg={4} key={activity.id}>
              <Card sx={{ 
                position: 'relative',
                borderLeft: `6px solid ${activity.color}`,
                boxShadow: 2,
                height: '100%',
                display: 'flex',
                flexDirection: 'column'
              }}>
                <CardContent sx={{ flexGrow: 1, pb: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                    <Typography 
                      variant="h6" 
                      component="h2" 
                      sx={{ 
                        fontWeight: 'bold',
                        fontSize: { xs: '1.1rem', sm: '1.25rem' } 
                      }}
                    >
                      {activity.title}
                    </Typography>
                  </Box>
                  
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 2 }}>
                    {activity.childId && (
                      <Chip 
                        label={children.find(c => c.id === activity.childId)?.name || 'Unknown Child'}
                        size={isMobile ? "small" : "medium"}
                        sx={{ 
                          bgcolor: children.find(c => c.id === activity.childId)?.colorCode || activity.color || '#2196f3', 
                          color: 'white',
                          fontSize: { xs: '0.75rem', sm: '0.85rem' }
                        }}
                      />
                    )}
                  </Box>
                  
                  <Divider sx={{ my: 1.5 }} />
                  
                  <Box sx={{ 
                    display: 'flex', 
                    flexDirection: 'column',
                    gap: 1.5
                  }}>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <CalendarIcon sx={{ color: 'text.secondary', mr: 1, fontSize: { xs: '1.2rem', sm: '1.4rem' } }} />
                      <Typography 
                        variant="body2" 
                        color="text.secondary"
                        sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}
                      >
                        {formatDateForDisplay(activity.date)}
                      </Typography>
                    </Box>
                    
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <ScheduleIcon sx={{ color: 'text.secondary', mr: 1, fontSize: { xs: '1.2rem', sm: '1.4rem' } }} />
                      <Typography 
                        variant="body2" 
                        color="text.secondary"
                        sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}
                      >
                        {formatTimeForDisplay(activity.startTime)} - {formatTimeForDisplay(activity.endTime)}
                        {activity.isRecurring && (
                          <>
                            {' • '}
                            {formatRecurrence(activity)}
                          </>
                        )}
                      </Typography>
                    </Box>
                    
                    <Box sx={{ display: 'flex', alignItems: 'flex-start' }}>
                      <LocationIcon sx={{ 
                        color: 'text.secondary', 
                        mr: 1, 
                        mt: 0.2,
                        fontSize: { xs: '1.2rem', sm: '1.4rem' } 
                      }} />
                      <Typography 
                        variant="body2" 
                        color="text.secondary"
                        sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}
                      >
                        <a 
                          href={activity.location ? createMapLink(activity.location) : '#'} 
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ 
                            color: theme.palette.primary.main,
                            textDecoration: 'none' 
                          }}
                        >
                          {activity.location || 'No location set'}
                        </a>
                      </Typography>
                    </Box>
                    
                    {activity.notes && (
                      <Box sx={{ display: 'flex', alignItems: 'flex-start' }}>
                        <NotesIcon sx={{ 
                          color: 'text.secondary', 
                          mr: 1, 
                          mt: 0.2,
                          fontSize: { xs: '1.2rem', sm: '1.4rem' } 
                        }} />
                        <Typography 
                          variant="body2" 
                          color="text.secondary"
                          sx={{ 
                            fontStyle: 'italic',
                            fontSize: { xs: '0.9rem', sm: '1rem' } 
                          }}
                        >
                          {activity.notes}
                        </Typography>
                      </Box>
                    )}
                  </Box>
                </CardContent>
                
                <CardActions sx={{ 
                  display: 'flex',
                  justifyContent: 'flex-end',
                  p: 1.5,
                  pt: 0
                }}>
                  <IconButton 
                    size="small" 
                    onClick={() => handleEditDialogOpen(activity)}
                    color="primary"
                    sx={{ fontSize: { xs: '1.1rem', sm: '1.2rem' } }}
                  >
                    <EditIcon />
                  </IconButton>
                  <IconButton 
                    size="small" 
                    onClick={() => openDeleteDialog(activity.id)}
                    color="error"
                    sx={{ fontSize: { xs: '1.1rem', sm: '1.2rem' } }}
                  >
                    <DeleteIcon />
                  </IconButton>
                </CardActions>
              </Card>
            </Grid>
          ))
        )}
      </Grid>

      {/* Mobile Floating Action Button for adding activity */}
      {isMobile && (
        <Fab 
          color="primary" 
          aria-label="add activity"
          onClick={handleAddDialogOpen}
          sx={{ 
            position: 'fixed', 
            bottom: 16, 
            right: 16,
            zIndex: 1000
          }}
        >
          <AddIcon />
        </Fab>
      )}

      {/* Add/Edit Activity Dialog */}
      <ActivityFormDialog 
        open={openAddDialog || openEditDialog} 
        onClose={handleDialogClose} 
        activity={currentActivity}
        onSubmit={openAddDialog ? handleAddActivity : handleUpdateActivity}
        title={openAddDialog ? 'Add New Activity' : 'Edit Activity'}
        handleInputChange={(name, value) => setCurrentActivity((prev: ActivityState) => ({ ...prev, [name]: value }))}
        handleSelectChange={(name: string, value: any) => {
          if (name === 'children') {
            setCurrentActivity((prev: ActivityState) => ({
              ...prev,
              children: Array.isArray(value) ? value : []
            }));
          } else {
            setCurrentActivity((prev: ActivityState) => ({
              ...prev,
              [name]: value
            }));
          }
        }}
        children={children}
      />

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
      >
        <Alert 
          onClose={handleCloseSnackbar} 
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>

      {/* Delete Activity Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        aria-labelledby="alert-dialog-title"
        aria-describedby="alert-dialog-description"
      >
        <DialogTitle id="alert-dialog-title">{"Confirm Activity Deletion"}</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete this activity? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleDeleteActivity} autoFocus>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Activities; 