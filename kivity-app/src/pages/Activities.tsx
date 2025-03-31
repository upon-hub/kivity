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
import { Activity, CreateActivityData } from '../types/activity';
import { deepOrange, deepPurple, blue, pink, green, red, amber, teal, indigo } from '@mui/material/colors';
import dayjs from 'dayjs';
import { format } from 'date-fns';
import { parse } from 'date-fns';
import { v4 as uuidv4 } from 'uuid';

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
  const [currentActivity, setCurrentActivity] = useState<any>({
    ...emptyActivity,
    title: '',
    children: [], // Ensure this is initialized as an empty array
    childId: '',
    startDate: getCurrentDate(),
    startTime: getCurrentTime(),
    endTime: getCurrentTime(),
    location: '',
    notes: '',
    color: '#2196f3',
    colorCode: '#2196f3',
    recurring: false,
    recurrencePattern: 'weekly',
    recurrenceDays: []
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
    
    const newActivityData = {
      ...emptyActivity,
      childId: defaultChildId,
      color: defaultColor,
      startDate: getCurrentDate(),
      startTime: getCurrentTime(),
      endTime: getCurrentTime()
    };
    
    console.log('Activities: Setting current activity with defaultChildId:', defaultChildId);
    setCurrentActivity(newActivityData);
    setOpenAddDialog(true);
  };

  const handleEditDialogOpen = (activity: Activity) => {
    // Map all activity fields properly
    const mappedActivity = {
      id: activity.id,
      title: activity.title || '',
      location: activity.location || '',
      startDate: activity.date || getCurrentDate(),
      startTime: activity.startTime || getCurrentTime(),
      endTime: activity.endTime || getCurrentTime(),
      notes: activity.notes || '',
      childId: activity.childId || '',
      children: Array.isArray(activity.children) ? activity.children : activity.childId ? [activity.childId] : [],
      color: activity.color || '#2196f3',
      colorCode: activity.color || '#2196f3',
      recurring: !!activity.isRecurring,
      recurrencePattern: activity.recurrence?.pattern || 'weekly',
      recurrenceDays: Array.isArray(activity.recurrence?.days) ? activity.recurrence.days : []
    };
    
    console.log('Opening edit dialog with activity:', mappedActivity);
    setCurrentActivity(mappedActivity);
    setOpenEditDialog(true);
  };

  const handleDialogClose = () => {
    setOpenAddDialog(false);
    setOpenEditDialog(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    console.log(`Updating ${name} to ${value}`);
    setCurrentActivity((prev: any) => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (e: any) => {
    const { name, value } = e.target;
    console.log(`Select change: ${name} = ${value}`);
    
    // Special case for color - if selecting a child's color
    if (name === 'childId' && value !== '') {
      const selectedChild = children.find(child => child.id === value);
      if (selectedChild) {
        setCurrentActivity((prev: any) => ({
          ...prev,
          childId: value,
          colorCode: selectedChild.colorCode || '#1976d2'
        }));
        return;
      }
    }
    
    // Create a safe copy to avoid reference issues
    setCurrentActivity((prev: any) => ({ 
      ...prev, 
      [name]: value,
      // Ensure children is always an array if it's the children field being updated
      ...(name === 'children' ? { children: Array.isArray(value) ? value : [] } : {})
    }));
  };

  const handleRecurringChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const isChecked = e.target.checked;
    setCurrentActivity((prev: any) => ({
      ...prev,
      recurring: isChecked,
      recurrencePattern: isChecked ? 'weekly' : '', 
      recurrenceDays: isChecked ? ['monday'] : []
    }));
  };

  const handleRecurrencePatternChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newPattern = e.target.value as 'daily' | 'weekly' | 'monthly';
    setCurrentActivity((prev: any) => ({
      ...prev,
      recurrencePattern: newPattern,
      // Reset days if switching from weekly
      recurrenceDays: newPattern === 'weekly' ? 
        prev.recurrenceDays && prev.recurrenceDays.length > 0 ? 
          prev.recurrenceDays : ['monday'] : []
    }));
  };

  const handleRecurrenceDaysChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const dayToToggle = e.target.name;
    const isChecked = e.target.checked;
    
    console.log(`Toggling day ${dayToToggle}, checked: ${isChecked}`);
    
    // For weekly recurrence, handle multiple day selection
    if (currentActivity.recurrencePattern === 'weekly') {
      setCurrentActivity((prev: any) => {
        // Ensure we're working with an array
        const currentDays = Array.isArray(prev.recurrenceDays) ? prev.recurrenceDays : [];
        let newDays = [...currentDays];
        
        if (isChecked && !currentDays.includes(dayToToggle)) {
          // Add the day if it's checked and not already in the array
          newDays.push(dayToToggle);
        } else if (!isChecked && currentDays.includes(dayToToggle)) {
          // Remove the day if it's unchecked and in the array
          newDays = currentDays.filter((day: string) => day !== dayToToggle);
        }
        
        console.log('New recurrence days:', newDays);
        
        return {
          ...prev,
          recurrenceDays: newDays
        };
      });
    }
  };

  const handleAddActivity = async () => {
    if (!user) {
      console.log('Activities: Cannot add activity - no user logged in');
      return;
    }

    // Make sure we have either childId or at least one child in the children array
    const hasChildId = !!currentActivity.childId;
    const hasChildren = Array.isArray(currentActivity.children) && currentActivity.children.length > 0;
    
    if (!hasChildId && !hasChildren) {
      console.log('Activities: No child selected for activity');
      setSnackbar({ open: true, message: 'Please select a child for this activity', severity: 'error' });
      return;
    }

    try {
      console.log('Activities: Adding new activity:', JSON.stringify(currentActivity));
      setLoading(true);
      
      // If no explicit childId but we have children array, use the first child as childId
      const childId = currentActivity.childId || 
        (Array.isArray(currentActivity.children) && currentActivity.children.length > 0 
          ? currentActivity.children[0] 
          : '');
      
      // Create proper activityData object from currentActivity
      const activityData = {
        title: currentActivity.title || '',
        date: currentActivity.startDate || getCurrentDate(),
        startTime: currentActivity.startTime || getCurrentTime(),
        endTime: currentActivity.endTime || getCurrentTime(),
        location: currentActivity.location || '',
        notes: currentActivity.notes || '',
        childId: childId,
        children: Array.isArray(currentActivity.children) ? currentActivity.children : [],
        color: currentActivity.color || currentActivity.colorCode || '#2196f3',
        isRecurring: !!currentActivity.recurring,
        recurrence: currentActivity.recurring ? {
          pattern: currentActivity.recurrencePattern || 'weekly',
          days: Array.isArray(currentActivity.recurrenceDays) ? currentActivity.recurrenceDays : [],
          interval: 1 
        } : null,
        isCompleted: false,
        parentId: user.uid
      };

      console.log('Activities: Submitting activity data:', JSON.stringify(activityData));
      
      // Close dialog first, before processing
      handleDialogClose();
      
      // Add the activity through the service
      const addedActivity = await createActivity(activityData, user.uid);
      console.log('Activities: Activity added successfully with ID:', addedActivity.id);
      
      // Reload the full activities list to ensure consistency
      console.log('Activities: Reloading activities after add');
      const updatedActivities = await getActivities(user.uid);
      setActivities(updatedActivities || []);
      
      // Then show the success message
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
    if (!user) {
      console.log('Activities: Cannot update activity - no user logged in');
      return;
    }
    
    if (!currentActivity.id) {
      console.log('Activities: No activity ID for update');
      setSnackbar({ open: true, message: 'Cannot update activity: Missing ID', severity: 'error' });
      return;
    }

    try {
      console.log('Activities: Updating activity:', JSON.stringify(currentActivity));
      setLoading(true);
      
      // Get the selected child's color code
      const selectedChild = children.find(child => child.id === currentActivity.childId);
      const childColorCode = selectedChild?.colorCode || '#2196f3';
      
      // Create proper activityData object from currentActivity
      const activityData = {
        title: currentActivity.title || '',
        date: currentActivity.startDate || getCurrentDate(),
        startTime: currentActivity.startTime || getCurrentTime(),
        endTime: currentActivity.endTime || getCurrentTime(),
        location: currentActivity.location || '',
        notes: currentActivity.notes || '',
        childId: currentActivity.childId || '',
        children: Array.isArray(currentActivity.children) ? currentActivity.children : [],
        color: childColorCode, // Use child's color code
        isRecurring: !!currentActivity.recurring,
        recurrence: currentActivity.recurring ? {
          pattern: currentActivity.recurrencePattern || 'weekly',
          days: Array.isArray(currentActivity.recurrenceDays) ? currentActivity.recurrenceDays : [],
          interval: 1 
        } : null
      };
      
      console.log('Activities: Submitting update data:', JSON.stringify(activityData));
      
      // Close dialog first, before processing
      handleDialogClose();
      
      // Update the activity
      await updateActivity(currentActivity.id, activityData);
      console.log('Activities: Activity updated successfully with ID:', currentActivity.id);
      
      // Reload the full activities list to ensure consistency
      console.log('Activities: Reloading activities after update');
      const updatedActivities = await getActivities(user.uid);
      setActivities(updatedActivities || []);
      
      // Show success message
      setSnackbar({ open: true, message: 'Activity updated successfully!', severity: 'success' });
    } catch (error) {
      console.error('Activities: Error updating activity:', error);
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
    if (!activity) return '';
    
    const { pattern, days } = activity.recurrence || {};
    if (pattern === 'daily') return 'Daily';
    if (pattern === 'weekly') {
      return `Weekly (${days?.map(day => day.charAt(0).toUpperCase() + day.slice(1, 3)).join(', ') || 'No days selected'})`;
    }
    return 'Monthly';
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
      const currentDays = currentActivity.recurrenceDays || [];
      const newDays = currentDays.includes(dayToToggle)
        ? currentDays.filter((day: string) => day !== dayToToggle)
        : [...currentDays, dayToToggle];
      
      setCurrentActivity({
        ...currentActivity,
        recurrenceDays: newDays
      });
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
      <Dialog 
        open={openAddDialog || openEditDialog} 
        onClose={handleDialogClose} 
        maxWidth="md" 
        fullWidth
      >
        <DialogTitle>
          {openAddDialog ? 'Add New Activity' : 'Edit Activity'}
          <IconButton
            aria-label="close"
            onClick={handleDialogClose}
            sx={{
              position: 'absolute',
              right: 8,
              top: 8,
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                required
                fullWidth
                label="Activity Name"
                name="title"
                value={currentActivity.title}
                onChange={handleInputChange}
              />
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Location"
                name="location"
                value={currentActivity.location}
                onChange={handleInputChange}
                placeholder="Enter a full address that can be used in maps"
                helperText="Address will be clickable to open in maps"
              />
            </Grid>

            <Grid item xs={12}>
              <FormControl fullWidth required>
                <InputLabel id="children-label">Assign Children</InputLabel>
                <Select
                  labelId="children-label"
                  id="children"
                  multiple
                  name="children"
                  value={currentActivity.children || []}
                  onChange={handleSelectChange}
                  renderValue={(selected) => {
                    // Defensive programming to ensure selected is always treated as an array
                    const selectedArray = Array.isArray(selected) ? selected : [];
                    return (
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {selectedArray.map((childId) => {
                          const child = children.find(c => c.id === childId);
                          return child ? (
                            <Chip 
                              key={childId}
                              label={child.name}
                              size="small"
                              sx={{ 
                                bgcolor: child.colorCode || '#1976d2',
                                color: '#fff'
                              }}
                            />
                          ) : null;
                        })}
                      </Box>
                    );
                  }}
                  label="Assign Children"
                >
                  {children.map((child) => (
                    <MenuItem key={child.id} value={child.id}>
                      <Checkbox 
                        checked={Array.isArray(currentActivity.children) && 
                          currentActivity.children.indexOf(child.id) > -1} 
                      />
                      <Box sx={{ 
                        width: 12, 
                        height: 12, 
                        borderRadius: '50%', 
                        bgcolor: child.colorCode || '#1976d2',
                        mr: 1,
                        display: 'inline-block'
                      }} />
                      <ListItemText primary={child.name} />
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={currentActivity.recurring}
                    onChange={handleRecurringChange}
                    name="recurring"
                  />
                }
                label="Recurring Activity"
              />
            </Grid>

            {currentActivity.recurring && (
              <>
                <Grid item xs={12}>
                  <FormControl component="fieldset">
                    <FormLabel component="legend">Recurrence Pattern</FormLabel>
                    <RadioGroup
                      row
                      name="recurrencePattern"
                      value={currentActivity.recurrencePattern}
                      onChange={handleRecurrencePatternChange}
                    >
                      <FormControlLabel value="daily" control={<Radio />} label="Daily" />
                      <FormControlLabel value="weekly" control={<Radio />} label="Weekly" />
                      <FormControlLabel value="monthly" control={<Radio />} label="Monthly" />
                    </RadioGroup>
                  </FormControl>
                </Grid>

                {currentActivity.recurrencePattern === 'weekly' && (
                  <Grid item xs={12}>
                    <FormControl component="fieldset">
                      <FormLabel component="legend">Recurrence Days</FormLabel>
                      <FormGroup row>
                        {weekdays.map(day => (
                          <FormControlLabel
                            key={day.value}
                            control={
                              <Checkbox
                                checked={Array.isArray(currentActivity.recurrenceDays) && 
                                  currentActivity.recurrenceDays.includes(day.value)}
                                onChange={handleRecurrenceDaysChange}
                                name={day.value}
                              />
                            }
                            label={day.name.substring(0, 3)}
                          />
                        ))}
                      </FormGroup>
                    </FormControl>
                  </Grid>
                )}
              </>
            )}

            <Grid item xs={12} sm={6}>
              <TextField
                required
                fullWidth
                label="Start Date"
                name="startDate"
                type="date"
                value={currentActivity.startDate}
                onChange={handleInputChange}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="End Date"
                name="endDate"
                type="date"
                value={currentActivity.endDate || ''}
                onChange={handleInputChange}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                required
                fullWidth
                label="Start Time"
                name="startTime"
                type="time"
                value={currentActivity.startTime}
                onChange={handleInputChange}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <TextField
                required
                fullWidth
                label="End Time"
                name="endTime"
                type="time"
                value={currentActivity.endTime}
                onChange={handleInputChange}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            <Grid item xs={12}>
              <FormControl fullWidth required>
                <InputLabel id="colorCode-label">Color Code</InputLabel>
                <Select
                  labelId="colorCode-label"
                  id="colorCode"
                  name="colorCode"
                  value={currentActivity.colorCode}
                  onChange={handleSelectChange}
                  label="Color Code"
                >
                  {activityColors.map((color) => (
                    <MenuItem key={color.name} value={color.value}>
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <Box sx={{ 
                          width: 20, 
                          height: 20, 
                          borderRadius: '50%', 
                          bgcolor: color.value,
                          mr: 1
                        }} />
                        {color.name}
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Notes"
                name="notes"
                value={currentActivity.notes}
                onChange={handleInputChange}
                multiline
                rows={3}
                placeholder="Equipment needed, contacts, instructions, etc."
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDialogClose}>Cancel</Button>
          <Button 
            onClick={openAddDialog ? handleAddActivity : handleUpdateActivity} 
            variant="contained"
            disabled={!currentActivity.title || 
              ((!currentActivity.childId || currentActivity.childId === '') && 
              (!Array.isArray(currentActivity.children) || currentActivity.children.length === 0))}
          >
            {openAddDialog ? 'Add Activity' : 'Update Activity'}
          </Button>
        </DialogActions>
      </Dialog>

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