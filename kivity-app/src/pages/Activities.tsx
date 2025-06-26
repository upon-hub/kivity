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
  Stack,
  alpha,
  Avatar,
  Switch,
  Badge,
  Tooltip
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
  Notifications as NotificationsIcon,
  LightMode as LightModeIcon,
  DarkMode as DarkModeIcon,
  Settings as SettingsIcon,
  Dashboard as DashboardIcon,
  People as PeopleIcon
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
import { 
  createSmartReminders,
  scheduleActivityReminder
} from '../services/notificationService';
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

// Function to get an emoji based on activity title
const getActivityEmoji = (title: string): string => {
  // Convert title to lowercase for case-insensitive matching
  const lowerTitle = title.toLowerCase();
  
  // Map common activities to emojis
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
  
  // Default emoji for other activities
  return '📅';
};

const Activities: React.FC = () => {
  const { user } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.down('md'));
  
  // Use the theme mode from Material UI instead of a separate state
  const isDarkMode = theme.palette.mode === 'dark';
  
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
  const [filterAnchorEl, setFilterAnchorEl] = React.useState<null | HTMLElement>(null);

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

  // Log the children array to inspect its order and content
  useEffect(() => {
    console.log('[ActivitiesPage] Children state updated:', JSON.stringify(children.map(c => ({ id: c.id, name: c.name, parentId: c.parentId }))));
  }, [children]);

  const handleFilterClick = (event: React.MouseEvent<HTMLElement>) => {
    setFilterAnchorEl(event.currentTarget);
  };

  const handleFilterClose = () => {
    setFilterAnchorEl(null);
  };

  const handleFilterSelect = (childId: string | undefined) => {
    console.log(`[ActivitiesPage] handleFilterSelect: childId selected: ${childId}`);
    setSelectedFilter(childId || 'all');
    setFilterAnchorEl(null); // Corrected: Close the filter menu after selection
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

      const activityChildren = Array.isArray(currentActivity.children) ? currentActivity.children : [];
      const derivedChildId = activityChildren.length > 0 ? activityChildren[0] : '';
      
      // #### START DEBUG LOGGING for childId and children assignment ####
      console.log(`[handleAddActivity DEBUG] Assigned derivedChildId variable: ${derivedChildId}`);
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
        childId: derivedChildId, // Use the consistently derived childId
        children: activityChildren, // Use the processed children array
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
      
      // Create smart reminders and schedule browser notifications
      try {
        // Find the child name for the activity
        const childName = activityChildren.length > 0 
          ? children.find(child => child.id === activityChildren[0])?.name || 'Unknown Child'
          : 'Unknown Child';
        
        // Create smart reminders in the database
        await createSmartReminders(user.uid, addedActivity, childName);
        
        // Schedule browser notification for upcoming activities
        scheduleActivityReminder(addedActivity, childName);
        
        console.log('Smart reminders and notifications created for activity:', addedActivity.title);
      } catch (notificationError) {
        console.error('Error creating notifications for activity:', notificationError);
        // Don't fail the activity creation if notifications fail
      }
      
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
      
      const activityChildrenUpdated = Array.isArray(currentActivity.children) ? currentActivity.children : [];
      const derivedChildIdUpdated = activityChildrenUpdated.length > 0 ? activityChildrenUpdated[0] : '';

      const activityData: UpdateActivityData = {
        title: currentActivity.title,
        location: currentActivity.location || '',
        date: formattedDate,
        startTime: currentActivity.startTime,
        endTime: currentActivity.endTime,
        notes: currentActivity.notes || '',
        childId: derivedChildIdUpdated, // Use the consistently derived childId
        children: activityChildrenUpdated, // Use the processed children array
        color: currentActivity.color || '#2196f3',
        isRecurring: Boolean(currentActivity.isRecurring),
        recurrence: recurrenceData
      };

      console.log('Updating activity with data:', JSON.stringify(activityData));
      
      handleDialogClose();
      
      const updatedActivity = await updateActivity(currentActivity.id, activityData);
      
      // Create smart reminders for updated activity
      try {
        const childName = activityChildrenUpdated.length > 0 
          ? children.find(child => child.id === activityChildrenUpdated[0])?.name || 'Unknown Child'
          : 'Unknown Child';
        
        // Create smart reminders in the database
        await createSmartReminders(user.uid, { ...currentActivity, ...activityData }, childName);
        
        // Schedule browser notification for upcoming activities
        scheduleActivityReminder({ ...currentActivity, ...activityData }, childName);
        
        console.log('Smart reminders updated for activity:', currentActivity.title);
      } catch (notificationError) {
        console.error('Error updating notifications for activity:', notificationError);
        // Don't fail the activity update if notifications fail
      }
      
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

  // Filter activities based on selected child or show all
  const filteredActivities = useMemo(() => {
    console.log(`[ActivitiesPage] Filtering activities. Selected filter: ${selectedFilter}, children available for lookup: ${children.length}`);
    if (selectedFilter === 'all') {
      console.log('[ActivitiesPage] Showing all activities.');
      return activities;
    }
    const filtered = activities.filter(activity => {
      // console.log(`[ActivitiesPage] Checking activity: "${activity.title}", ID: ${activity.id}, childId: ${activity.childId}, children: ${JSON.stringify(activity.children)}`);
      let isMatch = false;
      // Check if the activity's single childId matches
      if (activity.childId === selectedFilter) {
        // console.log(`[ActivitiesPage] Match on childId for "${activity.title}"`);
        isMatch = true;
      }
      // Check if the selected child is in the activity's children array
      if (!isMatch && activity.children && activity.children.includes(selectedFilter)) {
        // console.log(`[ActivitiesPage] Match on children array for "${activity.title}"`);
        isMatch = true;
      }
      console.log(`[ActivitiesPage] Filtering activity: "${activity.title}" (ID: ${activity.id}), childId: ${activity.childId}, activity.children: ${JSON.stringify(activity.children)}, selectedFilter: ${selectedFilter}, isMatch: ${isMatch}`);
      return isMatch;
    });
    console.log('[ActivitiesPage] Filtered activities result:', JSON.stringify(filtered.map(a => ({id: a.id, title: a.title, childId: a.childId, children: a.children}))));
    return filtered;
  }, [activities, selectedFilter, children]);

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

  // Calculate upcoming and completed activities
  const activityStats = useMemo(() => {
    const upcoming = activities.filter(activity => 
      new Date(activity.date) >= new Date() && activity.status !== 'completed'
    ).length;
    
    const completed = activities.filter(activity => 
      activity.status === 'completed'
    ).length;
    
    return { upcoming, completed };
  }, [activities]);

  if (loading && activities.length === 0) {
    return (
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '50vh',
        backgroundColor: isDarkMode ? '#121212' : '#f5f5f5',
        color: isDarkMode ? '#EAEAEA' : '#333333'
      }}>
        <CircularProgress sx={{ color: '#06B6D4' }} />
      </Box>
    );
  }

  return (
    <Box sx={{ 
      p: isMobile ? 1 : 2, 
      backgroundColor: isDarkMode ? '#121212' : '#f5f5f5', 
      minHeight: '100vh',
      color: isDarkMode ? '#EAEAEA' : '#333333' 
    }}>
      {/* Quick Access Buttons for mobile */}
      {isMobile && (
        <Paper sx={{ 
          mb: 3, 
          p: 1.5, 
          borderRadius: '16px',
          backgroundColor: isDarkMode ? '#121212' : '#ffffff',
          boxShadow: isDarkMode 
            ? '0 4px 20px rgba(0, 0, 0, 0.25)'
            : '0 4px 20px rgba(0, 0, 0, 0.05)'
        }}>
          <Grid container spacing={1}>
            <Grid item xs={3}>
              <Button
                variant="text"
                color="primary"
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  minHeight: '56px',
                  width: '100%',
                  color: '#06B6D4',
                  borderRadius: '10px',
                  '&:hover': {
                    backgroundColor: alpha('#06B6D4', isDarkMode ? 0.1 : 0.05),
                  }
                }}
              >
                <DashboardIcon />
                <Typography variant="caption" sx={{ mt: 0.5, fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif' }}>
                  Activities
                </Typography>
              </Button>
            </Grid>
            <Grid item xs={3}>
              <Button
                variant="text"
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  minHeight: '56px',
                  width: '100%',
                  color: '#A78BFA',
                  borderRadius: '10px',
                  '&:hover': {
                    backgroundColor: alpha('#A78BFA', isDarkMode ? 0.1 : 0.05),
                  }
                }}
              >
                <CalendarIcon />
                <Typography variant="caption" sx={{ mt: 0.5, fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif' }}>
                  Calendar
                </Typography>
              </Button>
            </Grid>
            <Grid item xs={3}>
              <Button
                variant="text"
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  minHeight: '56px',
                  width: '100%',
                  color: '#F472B6',
                  borderRadius: '10px',
                  '&:hover': {
                    backgroundColor: alpha('#F472B6', isDarkMode ? 0.1 : 0.05),
                  }
                }}
              >
                <PeopleIcon />
                <Typography variant="caption" sx={{ mt: 0.5, fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif' }}>
                  Children
                </Typography>
              </Button>
            </Grid>
            <Grid item xs={3}>
              <Button
                variant="text"
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  minHeight: '56px',
                  width: '100%',
                  color: '#FBBF24',
                  borderRadius: '10px',
                  '&:hover': {
                    backgroundColor: alpha('#FBBF24', isDarkMode ? 0.1 : 0.05),
                  }
                }}
              >
                <SettingsIcon />
                <Typography variant="caption" sx={{ mt: 0.5, fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif' }}>
                  Settings
                </Typography>
              </Button>
            </Grid>
          </Grid>
        </Paper>
      )}

      <Paper sx={{ 
        p: isMobile ? 1.5 : 2.5, 
        mb: 2, 
        backgroundColor: isDarkMode ? '#121212' : '#ffffff',
        borderRadius: '14px',
        boxShadow: isDarkMode 
          ? '0 4px 20px rgba(0, 0, 0, 0.25)' 
          : '0 4px 20px rgba(0, 0, 0, 0.05)'
      }}>
        <Stack direction={isMobile ? "column" : "row"} justifyContent="space-between" alignItems="center" spacing={isMobile ? 2 : 0}>
          <Typography 
            variant={isMobile ? "h5" : "h4"} 
            gutterBottom={!isMobile} 
            sx={{
              mb: isMobile ? 1: 0, 
              color: isDarkMode ? '#FFFFFF' : '#333333',
              fontWeight: 600,
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            }}
          >
            Activities
          </Typography>
          <Stack direction="row" spacing={1}>
            {!isMobile && (
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={handleAddDialogOpen}
                size={isMobile ? "small" : "medium"}
                sx={{
                  background: 'linear-gradient(45deg, #06B6D4 30%, #3B82F6 90%)',
                  borderRadius: '12px',
                  fontWeight: 500,
                  textTransform: 'none',
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                  boxShadow: '0 4px 12px rgba(6, 182, 212, 0.3)',
                  '&:hover': {
                    boxShadow: '0 6px 16px rgba(6, 182, 212, 0.45)',
                  }
                }}
              >
                Add Activity
              </Button>
            )}
            <IconButton 
              onClick={handleFilterClick} 
              size={isMobile ? "small" : "medium"}
              sx={{ 
                color: isDarkMode ? '#9CA3AF' : '#666666',
                backgroundColor: alpha('#06B6D4', isDarkMode ? 0.08 : 0.05),
                borderRadius: '10px',
                padding: '8px',
                '&:hover': {
                  backgroundColor: alpha('#06B6D4', isDarkMode ? 0.15 : 0.1),
                }
              }}
            >
              <FilterIcon />
            </IconButton>
          </Stack>
        </Stack>
        <Menu
          anchorEl={filterAnchorEl}
          open={Boolean(filterAnchorEl)}
          onClose={handleFilterClose}
          PaperProps={{
            style: {
              width: '200px',
              backgroundColor: isDarkMode ? '#121212' : '#ffffff',
              borderRadius: '12px',
              boxShadow: isDarkMode 
                ? '0 4px 20px rgba(0, 0, 0, 0.25)' 
                : '0 4px 20px rgba(0, 0, 0, 0.1)',
              border: isDarkMode
                ? '1px solid rgba(255, 255, 255, 0.1)'
                : '1px solid rgba(0, 0, 0, 0.05)',
            },
          }}
        >
          <MenuItem
            selected={selectedFilter === 'all'}
            onClick={() => handleFilterSelect('all')}
            sx={{ 
              fontSize: '1rem',
              color: isDarkMode ? '#EAEAEA' : '#333333',
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
              '&.Mui-selected': {
                backgroundColor: alpha('#06B6D4', isDarkMode ? 0.15 : 0.1),
              },
              '&:hover': {
                backgroundColor: alpha('#06B6D4', isDarkMode ? 0.1 : 0.05),
              }
            }}
          >
            All Children
          </MenuItem>
          <Divider sx={{ backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' }} />
          {children.map(child => (
            <MenuItem
              key={child.id || ''}
              onClick={() => child.id && handleFilterSelect(child.id)}
              selected={selectedFilter === child.id}
              sx={{ 
                fontSize: '1rem',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                '&.Mui-selected': {
                  backgroundColor: alpha('#06B6D4', isDarkMode ? 0.15 : 0.1),
                },
                '&:hover': {
                  backgroundColor: alpha('#06B6D4', isDarkMode ? 0.1 : 0.05),
                }
              }}
            >
              {child.name}
            </MenuItem>
          ))}
        </Menu>
      </Paper>

      {filteredActivities.length === 0 && !loading && (
        <Paper sx={{ 
          p: 3, 
          textAlign: 'center',
          backgroundColor: isDarkMode ? '#121212' : '#ffffff',
          borderRadius: '14px',
          boxShadow: isDarkMode 
            ? '0 4px 20px rgba(0, 0, 0, 0.25)'
            : '0 4px 20px rgba(0, 0, 0, 0.05)'
        }}>
          <Typography 
            variant="body1" 
            color={isDarkMode ? "#9CA3AF" : "#666666"} 
            sx={{ 
              fontSize: { xs: '1rem', sm: '1.1rem' },
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            }}
          >
            No activities added yet. Click "Add Activity" to get started.
          </Typography>
        </Paper>
      )}

      {filteredActivities.length > 0 && (
        <>
          {/* Scrollable tabs for each child */}
          {!isMobile && children.length > 1 && (
            <Paper sx={{ 
              mb: 2, 
              borderRadius: '14px',
              backgroundColor: isDarkMode ? '#121212' : '#ffffff',
              overflow: 'hidden',
              boxShadow: isDarkMode 
                ? '0 4px 20px rgba(0, 0, 0, 0.25)' 
                : '0 4px 20px rgba(0, 0, 0, 0.05)'
            }}>
              <Tabs 
                value={selectedFilter} 
                onChange={(_, newValue) => setSelectedFilter(newValue)}
                variant="scrollable"
                scrollButtons="auto"
                allowScrollButtonsMobile
                sx={{
                  '.MuiTabs-indicator': {
                    backgroundColor: '#06B6D4',
                    height: 3,
                  },
                  '.MuiTabs-scrollButtons': {
                    color: isDarkMode ? '#9CA3AF' : '#666666',
                    '&.Mui-disabled': {
                      opacity: 0.3,
                    },
                  },
                }}
              >
                <Tab 
                  value="all" 
                  label="All Activities" 
                  sx={{
                    color: isDarkMode ? '#9CA3AF' : '#666666',
                    '&.Mui-selected': {
                      color: isDarkMode ? '#FFFFFF' : '#333333',
                    },
                    fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                    fontWeight: 500,
                    textTransform: 'none',
                    fontSize: '0.95rem',
                  }}
                />
                {children.map(child => (
                  <Tab 
                    key={child.id || ''}
                    value={child.id || ''}
                    label={child.name}
                    icon={
                      <Avatar 
                        sx={{ 
                          width: 24, 
                          height: 24, 
                          bgcolor: alpha(child.colorCode || '#06B6D4', 0.8),
                          fontSize: '0.75rem',
                          fontWeight: 'bold',
                        }}
                      >
                        {child.name.charAt(0).toUpperCase()}
                      </Avatar>
                    }
                    iconPosition="start"
                    sx={{
                      color: isDarkMode ? '#9CA3AF' : '#666666',
                      '&.Mui-selected': {
                        color: isDarkMode ? '#FFFFFF' : '#333333',
                      },
                      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                      fontWeight: 500,
                      textTransform: 'none',
                      fontSize: '0.95rem',
                    }}
                  />
                ))}
              </Tabs>
            </Paper>
          )}
          
          <Grid container spacing={isMobile ? 2 : 3}>
            {filteredActivities.map((activity) => (
              <Grid item xs={12} sm={6} lg={4} key={activity.id}>
                <Card sx={{ 
                  position: 'relative',
                  borderRadius: '16px',
                  background: isDarkMode 
                    ? 'linear-gradient(to bottom, #121212, #121212)'
                    : 'linear-gradient(to bottom, #ffffff, #f8f9fa)',
                  boxShadow: isDarkMode
                    ? `0 8px 20px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(255, 255, 255, 0.05), 0 0 0 3px ${alpha(activity.color || '#06B6D4', 0.25)}`
                    : `0 8px 20px rgba(0, 0, 0, 0.05), 0 0 0 1px rgba(0, 0, 0, 0.05), 0 0 0 3px ${alpha(activity.color || '#06B6D4', 0.15)}`,
                  backdropFilter: 'blur(10px)',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'visible',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: isDarkMode
                      ? `0 12px 28px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.07), 0 0 0 4px ${alpha(activity.color || '#06B6D4', 0.3)}`
                      : `0 12px 28px rgba(0, 0, 0, 0.1), 0 0 0 1px rgba(0, 0, 0, 0.07), 0 0 0 4px ${alpha(activity.color || '#06B6D4', 0.2)}`,
                  }
                }}>
                  <CardContent sx={{ flexGrow: 1, pb: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                      <Typography 
                        variant="h6" 
                        component="h2" 
                        sx={{ 
                          fontWeight: 'bold',
                          fontSize: { xs: '1.1rem', sm: '1.25rem' },
                          color: isDarkMode ? '#FFFFFF' : '#333333',
                          fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                        }}
                      >
                        {activity.title}
                      </Typography>
                      {activity.isShared && (
                        <Tooltip title={`Shared by ${activity.sharedBy || 'Co-parent'}`} arrow>
                          <Chip 
                            size="small" 
                            label="Shared" 
                            sx={{
                              background: 'linear-gradient(45deg, #A78BFA 30%, #6366F1 90%)',
                              color: '#FFFFFF',
                              fontWeight: 500,
                              borderRadius: '8px',
                            }}
                          />
                        </Tooltip>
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
                                colorCode: child.colorCode || activity.color || '#06B6D4'
                              };
                            }
                            return child && child.name && child.name !== 'Child' ? {
                              id: childId,
                              name: child.name,
                              colorCode: child.colorCode || activity.color || '#06B6D4'
                            } : null;
                          })
                          .filter(child => child !== null) // Filter out null entries
                          .map(child => (
                            <Chip 
                              key={child!.id}
                              label={child!.name}
                              size={isMobile ? "small" : "medium"}
                              avatar={<Avatar sx={{ bgcolor: alpha(child!.colorCode, 0.8) }}>{child!.name.charAt(0).toUpperCase()}</Avatar>}
                              sx={{ 
                                bgcolor: isDarkMode
                                  ? alpha(child!.colorCode, 0.2)
                                  : alpha(child!.colorCode, 0.1),
                                border: `1px solid ${isDarkMode
                                  ? alpha(child!.colorCode, 0.5)
                                  : alpha(child!.colorCode, 0.3)}`,
                                color: isDarkMode ? '#FFFFFF' : '#333333',
                                fontSize: { xs: '0.75rem', sm: '0.85rem' },
                                fontWeight: 500,
                                borderRadius: '8px',
                                backdropFilter: 'blur(4px)',
                                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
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
                                avatar={<Avatar sx={{ bgcolor: alpha(child.colorCode || activity.color || '#06B6D4', 0.8) }}>{child.name.charAt(0).toUpperCase()}</Avatar>}
                                size={isMobile ? "small" : "medium"}
                                sx={{ 
                                  bgcolor: isDarkMode
                                    ? alpha(child.colorCode || activity.color || '#06B6D4', 0.2)
                                    : alpha(child.colorCode || activity.color || '#06B6D4', 0.1),
                                  border: `1px solid ${isDarkMode
                                    ? alpha(child.colorCode || activity.color || '#06B6D4', 0.5)
                                    : alpha(child.colorCode || activity.color || '#06B6D4', 0.3)}`,
                                  color: isDarkMode ? '#FFFFFF' : '#333333',
                                  fontSize: { xs: '0.75rem', sm: '0.85rem' },
                                  fontWeight: 500,
                                  borderRadius: '8px',
                                  backdropFilter: 'blur(4px)',
                                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                                }}
                              />
                            ) : null;
                          })()
                        ) : null
                      )}
                    </Box>
                    
                    <Divider sx={{ my: 1.5, backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' }} />
                    
                    <Box sx={{ 
                      display: 'flex', 
                      flexDirection: 'column',
                      gap: 1.5
                    }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Box sx={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'center',
                          width: 36, 
                          height: 36, 
                          borderRadius: '10px',
                          backgroundColor: isDarkMode
                            ? alpha(activity.color || '#06B6D4', 0.15)
                            : alpha(activity.color || '#06B6D4', 0.1),
                          border: `1px solid ${isDarkMode
                            ? alpha(activity.color || '#06B6D4', 0.3)
                            : alpha(activity.color || '#06B6D4', 0.2)}`,
                        }}>
                          {/* Activity icon based on activity title */}
                          <Typography sx={{ fontSize: '1.2rem' }}>
                            {getActivityEmoji(activity.title)}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                          <Typography 
                            variant="body2" 
                            sx={{ 
                              color: isDarkMode ? '#FFFFFF' : '#333333',
                              fontWeight: 500,
                              fontSize: { xs: '0.9rem', sm: '1rem' },
                              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                            }}
                          >
                            {activity.title}
                          </Typography>
                          <Typography 
                            variant="caption" 
                            sx={{ 
                              color: isDarkMode ? '#9CA3AF' : '#666666',
                              fontSize: { xs: '0.75rem', sm: '0.8rem' },
                              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                            }}
                          >
                            {formatTimeForDisplay(activity.startTime)} - {formatTimeForDisplay(activity.endTime)}
                          </Typography>
                        </Box>
                        <Chip
                          label={activity.status === 'completed' ? "Completed" : "Planned"}
                          size="small"
                          sx={{
                            ml: 'auto',
                            bgcolor: activity.status === 'completed' 
                              ? isDarkMode ? alpha('#10B981', 0.2) : alpha('#10B981', 0.1)
                              : isDarkMode ? alpha('#F59E0B', 0.2) : alpha('#F59E0B', 0.1),
                            color: activity.status === 'completed' ? '#10B981' : '#F59E0B',
                            border: `1px solid ${activity.status === 'completed'
                              ? isDarkMode ? alpha('#10B981', 0.4) : alpha('#10B981', 0.2)
                              : isDarkMode ? alpha('#F59E0B', 0.4) : alpha('#F59E0B', 0.2)}`,
                            fontWeight: 500,
                            borderRadius: '6px',
                            fontSize: '0.65rem',
                            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                          }}
                        />
                      </Box>
                      
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <CalendarIcon sx={{ 
                          color: '#06B6D4', 
                          mr: 1, 
                          fontSize: { xs: '1.2rem', sm: '1.4rem' } 
                        }} />
                        <Typography 
                          variant="body2" 
                          color={isDarkMode ? "#9CA3AF" : "#666666"}
                          sx={{ 
                            fontSize: { xs: '0.9rem', sm: '1rem' },
                            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                          }}
                        >
                          {formatDateForDisplay(activity.date)}
                          {activity.isRecurring && (
                            <>
                              {' • '}
                              <span style={{ color: '#F472B6' }}>{formatRecurrence(activity)}</span>
                            </>
                          )}
                        </Typography>
                      </Box>
                      
                      <Box sx={{ display: 'flex', alignItems: 'flex-start' }}>
                        <LocationIcon sx={{ 
                          color: '#06B6D4', 
                          mr: 1, 
                          mt: 0.2,
                          fontSize: { xs: '1.2rem', sm: '1.4rem' } 
                        }} />
                        <Typography 
                          variant="body2" 
                          color={isDarkMode ? "#9CA3AF" : "#666666"}
                          sx={{ 
                            fontSize: { xs: '0.9rem', sm: '1rem' },
                            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                          }}
                        >
                          {activity.location ? (
                            <a 
                              href={createMapLink(activity.location)} 
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ 
                                color: '#3B82F6',
                                textDecoration: 'none',
                                fontWeight: 500,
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
                            color: '#06B6D4', 
                            mr: 1, 
                            mt: 0.2,
                            fontSize: { xs: '1.2rem', sm: '1.4rem' } 
                          }} />
                          <Typography 
                            variant="body2" 
                            color={isDarkMode ? "#9CA3AF" : "#666666"}
                            sx={{ 
                              fontStyle: 'italic',
                              fontSize: { xs: '0.9rem', sm: '1rem' },
                              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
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
                      sx={{ 
                        color: '#3B82F6',
                        fontSize: { xs: '1.1rem', sm: '1.2rem' },
                        backgroundColor: isDarkMode ? alpha('#3B82F6', 0.1) : alpha('#3B82F6', 0.05),
                        borderRadius: '10px',
                        padding: '8px',
                        '&:hover': {
                          backgroundColor: isDarkMode ? alpha('#3B82F6', 0.2) : alpha('#3B82F6', 0.1),
                        },
                        transition: 'all 0.2s ease',
                      }}
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton 
                      size="small" 
                      onClick={() => openDeleteDialog(activity.id)}
                      sx={{ 
                        color: '#F472B6',
                        fontSize: { xs: '1.1rem', sm: '1.2rem' },
                        backgroundColor: isDarkMode ? alpha('#F472B6', 0.1) : alpha('#F472B6', 0.05),
                        borderRadius: '10px',
                        marginLeft: '8px',
                        padding: '8px',
                        '&:hover': {
                          backgroundColor: isDarkMode ? alpha('#F472B6', 0.2) : alpha('#F472B6', 0.1),
                        },
                        transition: 'all 0.2s ease',
                      }}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        </>
      )}

      {/* Floating Action Button for mobile */}
      {isMobile && (
        <Fab
          color="primary"
          aria-label="add"
          onClick={handleAddDialogOpen}
          sx={{
            position: 'fixed',
            bottom: 16,
            right: 16,
            background: 'linear-gradient(45deg, #06B6D4 30%, #3B82F6 90%)',
            boxShadow: '0 4px 12px rgba(6, 182, 212, 0.5)',
            '&:hover': {
              boxShadow: '0 6px 16px rgba(6, 182, 212, 0.7)',
            }
          }}
        >
          <AddIcon />
        </Fab>
      )}

      {/* Add/Edit Activity Dialog - Styling updated for dark mode */}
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
          sx={{ 
            width: '100%',
            backgroundColor: snackbar.severity === 'success' ? '#065F46' : 
                            snackbar.severity === 'error' ? '#991B1B' : 
                            snackbar.severity === 'warning' ? '#92400E' : '#1E40AF',
            color: '#FFFFFF',
            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            borderRadius: '10px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
            '.MuiAlert-icon': {
              color: '#FFFFFF'
            }
          }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>

      {/* Delete Activity Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        PaperProps={{
          style: {
            backgroundColor: '#121212',
            borderRadius: '16px',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
          }
        }}
      >
        <DialogTitle sx={{ 
          color: '#FFFFFF',
          fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
          fontWeight: 600,
        }}>
          Confirm Activity Deletion
        </DialogTitle>
        <DialogContent>
          <Typography sx={{ 
            color: '#9CA3AF',
            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
          }}>
            Are you sure you want to delete this activity? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => setDeleteDialogOpen(false)}
            sx={{
              color: '#9CA3AF',
              textTransform: 'none',
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
              '&:hover': {
                backgroundColor: alpha('#FFFFFF', 0.05),
              }
            }}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleDeleteActivity} 
            autoFocus
            sx={{
              background: 'linear-gradient(45deg, #F472B6 30%, #FBBF24 90%)',
              color: '#FFFFFF',
              fontWeight: 500,
              textTransform: 'none',
              borderRadius: '10px',
              padding: '6px 16px',
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
              '&:hover': {
                boxShadow: '0 2px 8px rgba(244, 114, 182, 0.5)',
              }
            }}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Activities; 