import React, { useState, useEffect, useMemo } from 'react';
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
  CheckCircle as CheckCircleIcon,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { getAllAccessibleChildProfiles } from '../services/childProfileService';
import { 
  createActivity, 
  getActivities, 
  updateActivity, 
  deleteActivity, 
  getAllAccessibleActivities,
  getActivitiesByChild
} from '../services/activityService';
import { Child } from '../types/child';
import { Activity, CreateActivityData, UpdateActivityData } from '../types/activity';
import { deepOrange, deepPurple, blue, pink, green, red, amber, teal, indigo } from '@mui/material/colors';
import dayjs from 'dayjs';
import { format, parse } from 'date-fns';
import { v4 as uuidv4 } from 'uuid';
import ActivityFormDialog from '../components/ActivityFormDialog';
import { doc, getDoc, updateDoc, deleteDoc } from '../config/firebase';
import { db } from '../config/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';

interface ActivityState extends Activity {
  recurring?: boolean;
  recurrencePattern?: 'daily' | 'weekly' | 'monthly';
  recurrenceDays?: string[];
}

// Utility functions
const formatDateForInput = (dateStr: string) => {
  if (!dateStr) return getCurrentDate();
  
  // If date is already in YYYY-MM-DD format, return as is
  if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
    return dateStr;
  }
  
  try {
    // Convert from DD/MM/YYYY to YYYY-MM-DD
    const [day, month, year] = dateStr.split('/');
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  } catch (e) {
    console.error('Error formatting date for input:', e);
    return getCurrentDate();
  }
};

// Get current date in YYYY-MM-DD format
const getCurrentDate = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Get current time in HH:MM format
const getCurrentTime = () => {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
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

// Format date for display (DD/MM/YYYY)
const formatDateForDisplay = (dateString: string): string => {
  if (!dateString) return '';
  const [year, month, day] = dateString.split('-');
  return `${day}/${month}/${year}`;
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
  const [snackbar, setSnackbar] = useState({ 
    open: false, 
    message: '', 
    severity: 'success' as 'success' | 'error' | 'warning' | 'info' 
  });
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [loading, setLoading] = useState(false); // Set to false initially to avoid premature loading screens
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [activityToDelete, setActivityToDelete] = useState<string | null>(null);

  // New activity state matching updated Activity interface
  const [newActivity, setNewActivity] = useState<CreateActivityData>({
    title: '',
    description: '',
    parentId: user?.uid || '',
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
  });

  const fetchData = async () => {
    if (!user) {
      setSnackbar({ open: true, message: 'User not logged in.', severity: 'error' });
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [fetchedActivities, fetchedChildren] = await Promise.all([
        getAllAccessibleActivities(user.uid),
        getAllAccessibleChildProfiles(user.uid)
      ]);
      
      setActivities(fetchedActivities.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime() || (b.startTime || '').localeCompare(a.startTime || '')));
      setChildren(fetchedChildren);

      if (fetchedActivities.length === 0) {
        setSnackbar({ open: true, message: 'No activities found. Add an activity to get started!', severity: 'info' });
      }
      if (fetchedChildren.length === 0 && fetchedActivities.length > 0) {
        // This case implies activities exist but no children are accessible to link them to,
        // which might happen for a co-parent if no children are shared yet or if primary parent has no children.
        // Or, if activities were created for children that are now deleted/inaccessible.
        console.warn("Activities loaded, but no children profiles are accessible to the current user.");
        // Consider if a specific snackbar message is needed here for the user.
      }

    } catch (error: any) {
      console.error('Error fetching data:', error);
      setSnackbar({ open: true, message: `Error fetching data: ${error.message}`, severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const handleFilterClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleFilterClose = () => {
    setAnchorEl(null);
  };

  const handleFilterSelect = (childId: string | undefined) => {
    if (!childId) return;
    console.log('[ActivitiesPage] Filter selected:', childId);
    setSelectedFilter(childId);
    handleFilterClose(); // Close the menu after selection
  };

  const handleAddDialogOpen = () => {
    console.log('Activities: Opening add dialog, available children:', children.length);
    
    // Create a starting activity with the first child selected if available
    const defaultChildId = children.length > 0 && children[0].id 
      ? children[0].id 
      : '';  // Provide empty string as fallback
    
    const initialActivity: ActivityState = {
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
      color: '#2196f3',
      colorCode: '#2196f3',
      isRecurring: false,
      recurrence: null,
      location: '',
      notes: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    console.log('Activities: Setting current activity with defaultChildId:', defaultChildId);
    setCurrentActivity(initialActivity);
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
            interval: recurrenceValue.interval || 1,
            endDate: recurrenceValue.endDate || ''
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
          days: ['monday'],
          interval: 1,
          endDate: prev.recurrence?.endDate || ''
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
    // Remove this function entirely as we now handle it in the dialog component
  };

  const handleAddActivity = async () => {
    if (!user) {
      console.log('Activities: Cannot add activity - no user logged in');
      return;
    }

    try {
      console.log('Activities: Adding new activity. Current state before processing:', JSON.stringify(currentActivity, null, 2)); // Log initial currentActivity
      setLoading(true);
      
      // #### START DEBUG LOGGING for childId and children assignment ####
      console.log(`[handleAddActivity DEBUG] currentActivity.childId before assignment: ${currentActivity.childId}`);
      console.log(`[handleAddActivity DEBUG] currentActivity.children before assignment: ${JSON.stringify(currentActivity.children)}`);
      // #### END DEBUG LOGGING for childId and children assignment ####

      const childId = currentActivity.childId || 
        (Array.isArray(currentActivity.children) && currentActivity.children.length > 0 
          ? currentActivity.children[0] 
          : '');
      
      // #### START DEBUG LOGGING for childId and children assignment ####
      console.log(`[handleAddActivity DEBUG] Assigned childId variable: ${childId}`);
      // #### END DEBUG LOGGING for childId and children assignment ####

      // Ensure proper date format
      const formattedDate = formatDateForInput(currentActivity.date || getCurrentDate());
      console.log('Formatted date:', formattedDate);
      
      // Create a properly formatted recurrence object if activity is recurring
      let recurrenceData = null;
      if (currentActivity.isRecurring) {
        // Log the current end date for debugging
        console.log('Current end date before creating recurrence object:', currentActivity.recurrence?.endDate);
        
        recurrenceData = {
          pattern: (currentActivity.recurrence?.pattern || 'weekly') as 'daily' | 'weekly' | 'monthly',
          days: Array.isArray(currentActivity.recurrence?.days) 
            ? currentActivity.recurrence?.days?.map(day => day.toLowerCase()) || []
            : [],
          interval: 1,
          endDate: currentActivity.recurrence?.endDate || '' // Added endDate property
        };
        console.log('Recurrence data with endDate:', JSON.stringify(recurrenceData));
      }
      
      const activityData: CreateActivityData = {
        title: currentActivity.title || '',
        description: '',  // Add missing required field
        parentId: user?.uid || '',  // Add missing required field
        date: formattedDate,
        startTime: currentActivity.startTime || getCurrentTime(),
        endTime: currentActivity.endTime || getCurrentTime(),
        location: currentActivity.location || '',
        notes: currentActivity.notes || '',
        childId: childId, // Uses the derived childId
        children: Array.isArray(currentActivity.children) ? currentActivity.children : [],
        color: currentActivity.color || '#2196f3',
        isRecurring: Boolean(currentActivity.isRecurring),
        recurrence: recurrenceData,
        status: 'pending',  // Add missing required field
        isCompleted: false
      };

      console.log('Activities: Submitting activity data:', JSON.stringify(activityData));
      
      handleDialogClose();
      
      const addedActivity = await createActivity(activityData, user.uid);
      console.log('Activities: Activity added successfully with ID:', addedActivity.id);
      
      const updatedActivities = await getAllAccessibleActivities(user.uid);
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
        // Log the current end date for debugging
        console.log('Current end date before updating recurrence object:', currentActivity.recurrence?.endDate);
        
        recurrenceData = {
          pattern: (currentActivity.recurrence?.pattern || 'weekly') as 'daily' | 'weekly' | 'monthly',
          days: Array.isArray(currentActivity.recurrence?.days) 
            ? currentActivity.recurrence?.days?.map(day => day.toLowerCase()) || []
            : [],
          interval: 1,
          endDate: currentActivity.recurrence?.endDate || '' // Added endDate property
        };
        console.log('Recurrence data with endDate:', JSON.stringify(recurrenceData));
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
      
      const updatedActivities = await getAllAccessibleActivities(user.uid);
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
    if (!activity.children || !Array.isArray(activity.children) || activity.children.length === 0) {
      // Fallback to using childId if children array is not available
      if (activity.childId) {
        const child = children.find(c => c.id === activity.childId);
        return child ? [child] : [];
      }
      return [];
    }
    
    if (!children || !Array.isArray(children) || children.length === 0) return [];
    
    // Filter children based on the activity.children array
    const matchedChildren = children.filter(child => 
      child.id && activity.children && activity.children.includes(child.id)
    );
    
    // If no matches were found but we have child IDs, something is wrong
    // Instead of returning empty array, return placeholder objects for unknown children
    if (matchedChildren.length === 0 && activity.children.length > 0) {
      return activity.children.map(childId => ({
        id: childId,
        name: 'Child', // Changed from 'Unknown Child' to just 'Child'
        parentId: activity.parentId,
        age: 0,
        gender: 'other',
        colorCode: activity.color || '#1976d2',
        color: activity.color || '#1976d2',
        createdAt: '',
        updatedAt: ''
      }));
    }
    
    return matchedChildren;
  };

  // Filter activities by child if needed
  const filteredActivities = useMemo(() => {
    console.log('[ActivitiesPage] Recalculating filteredActivities. SelectedFilter:', selectedFilter, 'Total activities:', activities.length);
    if (selectedFilter === 'all') {
      console.log("[ActivitiesPage] Filter is 'all', returning all activities.");
      return activities;
    }
    const filtered = activities.filter(activity => {
      const matchesChildId = activity.childId === selectedFilter;
      const matchesChildrenArray = Array.isArray(activity.children) && activity.children.includes(selectedFilter);

      return matchesChildId || matchesChildrenArray;
    });
    console.log('[ActivitiesPage] Filtered down to:', filtered.length, 'activities.');
    return filtered;
  }, [activities, selectedFilter]);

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

  // Filter children based on the activity.children array
  const getSelectedChildren = (activity: Activity) => {
    if (!activity.children || !Array.isArray(activity.children)) {
      return [];
    }
    return children.filter(child => 
      child.id && activity.children && activity.children.includes(child.id)
    );
  };

  if (loading && activities.length === 0) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: isMobile ? 1 : 2 }}>
      <Paper sx={{ p: isMobile ? 1.5 : 2.5, mb: 2 }}>
        <Stack direction={isMobile ? "column" : "row"} justifyContent="space-between" alignItems="center" spacing={isMobile ? 2 : 0}>
          <Typography variant={isMobile ? "h5" : "h4"} gutterBottom={!isMobile} sx={{mb: isMobile ? 1: 0}}>
            Activities Management
          </Typography>
          <Stack direction="row" spacing={1}>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleAddDialogOpen}
              size={isMobile ? "small" : "medium"}
            >
              Add Activity
            </Button>
            <IconButton onClick={handleFilterClick} size={isMobile ? "small" : "medium"}>
              <FilterIcon />
            </IconButton>
          </Stack>
        </Stack>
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
              key={child.id || ''}
              onClick={() => child.id && handleFilterSelect(child.id)}
              selected={selectedFilter === child.id}
              sx={{ fontSize: '1rem' }}
            >
              {child.name}
            </MenuItem>
          ))}
        </Menu>
      </Paper>

      {filteredActivities.length === 0 && !loading && (
        <Paper sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="body1" color="text.secondary" sx={{ fontSize: { xs: '1rem', sm: '1.1rem' } }}>
            No activities added yet. Click "Add Activity" to get started.
          </Typography>
        </Paper>
      )}

      {filteredActivities.length > 0 && (
        <Grid container spacing={isMobile ? 2 : 3}>
          {filteredActivities.map((activity) => (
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
                    {activity.parentId !== user?.uid && (
                      <Chip size="small" label="Shared" color="secondary" />
                    )}
                  </Box>
                  
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 2 }}>
                    {/* Show all children assigned to the activity */}
                    {Array.isArray(activity.children) && activity.children.length > 0 ? (
                      activity.children
                        .map(childId => {
                          const child = children.find(c => c.id === childId);
                          // If only one child is assigned, always display its name, even if it's 'Child'
                          // Otherwise, only display if child exists and has a valid name (not 'Child' if there are multiple)
                          if (activity.children && activity.children.length === 1 && child && child.name) {
                            return {
                              id: childId,
                              name: child.name,
                              colorCode: child.colorCode || activity.color || '#2196f3'
                            };
                          }
                          return child && child.name && child.name !== 'Child' ? {
                            id: childId,
                            name: child.name,
                            colorCode: child.colorCode || activity.color || '#2196f3'
                          } : null;
                        })
                        .filter(child => child !== null) // Filter out null entries
                        .map(child => (
                          <Chip 
                            key={child!.id}
                            label={child!.name}
                            size={isMobile ? "small" : "medium"}
                            sx={{ 
                              bgcolor: child!.colorCode, 
                              color: 'white',
                              fontSize: { xs: '0.75rem', sm: '0.85rem' }
                            }}
                          />
                        ))
                    ) : (
                      // Fallback to childId if children array is not available
                      activity.childId ? (
                        (() => {
                          const child = children.find(c => c.id === activity.childId);
                          // Display child name if it exists
                          return child && child.name ? (
                            <Chip 
                              label={child.name}
                              size={isMobile ? "small" : "medium"}
                              sx={{ 
                                bgcolor: child.colorCode || activity.color || '#2196f3', 
                                color: 'white',
                                fontSize: { xs: '0.75rem', sm: '0.85rem' }
                              }}
                            />
                          ) : null;
                        })()
                      ) : null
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
                        {activity.location ? (
                          <a 
                            href={createMapLink(activity.location)} 
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ 
                              color: theme.palette.primary.main,
                              textDecoration: 'none' 
                            }}
                          >
                            {activity.location}
                          </a>
                        ) : 'No location set'}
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
          ))}
        </Grid>
      )}

      {/* Add/Edit Activity Dialog */}
      <ActivityFormDialog 
        open={openAddDialog || openEditDialog} 
        onClose={handleDialogClose} 
        activity={currentActivity}
        onSubmit={openAddDialog ? handleAddActivity : handleUpdateActivity}
        title={openAddDialog ? 'Add New Activity' : 'Edit Activity'}
        handleInputChange={handleInputChange}
        handleSelectChange={handleSelectChange}
        children={children}
        onRecurrencePatternChange={handleRecurrencePatternChange || ((pattern: 'daily' | 'weekly' | 'monthly') => {})}
        onToggleDay={handleToggleDay}
        weekdays={weekdays}
        isAdd={openAddDialog}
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