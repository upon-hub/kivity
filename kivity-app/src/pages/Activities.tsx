import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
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
  Tooltip,
  InputAdornment
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Close as CloseIcon,
  CalendarMonth as CalendarIcon,
  Sports as SportsIcon,
  Schedule as ScheduleIcon,
  LocationOn as LocationIcon,
  Notes as NotesIcon,
  FilterList as FilterIcon,
  CheckCircle as CheckCircleIcon,
  Notifications as NotificationsIcon,
  LightMode as LightModeIcon,
  DarkMode as DarkModeIcon,
  ContentCopy as CopyIcon,
  ViewModule as ViewModuleIcon,
  ViewList as ViewListIcon,
  ViewComfy as ViewComfyIcon,
  Search as SearchIcon,
  Clear as ClearIcon,
  CheckBox as CheckBoxIcon,
  CheckBoxOutlineBlank as CheckBoxOutlineBlankIcon,
  SelectAll as SelectAllIcon,
  DeleteSweep as DeleteSweepIcon,
  DateRange as DateRangeIcon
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
import { useLanguage } from '../contexts/LanguageContext';
import { Child } from '../types/child';
import { Activity, CreateActivityData, UpdateActivityData } from '../types/activity';
import { CHILD_COLORS } from '../constants/childColors';
import dayjs from 'dayjs';
import { format, parse } from 'date-fns';
import { v4 as uuidv4 } from 'uuid';
import ActivityFormDialog from '../components/ActivityFormDialog';
import ActivityCard from '../components/Cards/ActivityCard';
import { ActivityCardSkeleton } from '../components/Cards/CardSkeleton';
import PageHeader from '../components/common/PageHeader';

interface ActivityState extends Activity {
  recurring?: boolean;
  recurrencePattern?: 'daily' | 'weekly' | 'monthly';
  recurrenceDays?: string[];
}

// Utility functions with improved validation
const formatDateForInput = (dateStr: string) => {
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

// Create map link — Apple Maps on Apple devices, Google Maps elsewhere
const createMapLink = (location?: string): string => {
  if (!location) return '';
  const isApple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  return isApple
    ? `https://maps.apple.com/?q=${encodeURIComponent(location)}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
};

const activityColors = CHILD_COLORS;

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
  const { t } = useLanguage();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.down('md'));
  const [searchParams, setSearchParams] = useSearchParams();

  // Use the theme mode from Material UI instead of a separate state
  const isDarkMode = theme.palette.mode === 'dark';

  // State variables - Initialize arrays as empty arrays
  const [activities, setActivities] = useState<Activity[]>([]);
  const [children, setChildren] = useState<Child[]>([]);
  const [openAddDialog, setOpenAddDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [searchText, setSearchText] = useState('');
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
  const [viewMode, setViewMode] = useState<'grid' | 'compact' | 'list' | 'grouped'>('grid');

  // Batch operations state
  const [batchMode, setBatchMode] = useState(false);
  const [selectedActivities, setSelectedActivities] = useState<string[]>([]);
  const [batchRescheduleDialogOpen, setBatchRescheduleDialogOpen] = useState(false);
  const [batchRescheduleDate, setBatchRescheduleDate] = useState(getCurrentDate());
  const [batchDeleteDialogOpen, setBatchDeleteDialogOpen] = useState(false);
  const [dateFilter, setDateFilter] = useState<'all' | 'this-week' | 'this-month' | 'upcoming' | 'past'>('all');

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
      setSnackbar({ open: true, message: t('activities.userNotLoggedIn'), severity: 'error' });
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [fetchedActivities, fetchedChildren] = await Promise.all([
        getAllAccessibleActivities(user.uid),
        getAllAccessibleChildProfiles(user.uid)
      ]);

      // Ensure fetchedActivities is always an array before sorting
      const safeActivities = Array.isArray(fetchedActivities) ? fetchedActivities : [];
      const safeChildren = Array.isArray(fetchedChildren) ? fetchedChildren : [];

      setActivities(safeActivities.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime() || (b.startTime || '').localeCompare(a.startTime || '')));
      setChildren(safeChildren);

      if (safeActivities.length === 0) {
        setSnackbar({ open: true, message: t('activities.noActivities'), severity: 'info' });
      }
      if (safeChildren.length === 0 && safeActivities.length > 0) {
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

  // Handle URL parameters for search and quick-add
  useEffect(() => {
    const searchQuery = searchParams.get('search');
    const action = searchParams.get('action');

    // Set search text from URL parameter
    if (searchQuery) {
      setSearchText(searchQuery);
    }

    // Auto-open add dialog if action=add
    if (action === 'add' && !loading && children.length >= 0) {
      handleAddDialogOpen();
      // Clear the action parameter after opening dialog
      searchParams.delete('action');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, loading]);

  // Children state tracking (optimized)
  useEffect(() => {
    // Children state updated - no logging needed in production
  }, [children]);

  const handleFilterClick = (event: React.MouseEvent<HTMLElement>) => {
    setFilterAnchorEl(event.currentTarget);
  };

  const handleFilterClose = () => {
    setFilterAnchorEl(null);
  };

  const handleFilterSelect = (childId: string | undefined) => {
    setSelectedFilter(childId || 'all');
    setFilterAnchorEl(null); // Close the filter menu after selection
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

  // Sanitized input change handler
  const handleInputChange = (name: string, value: string) => {
    console.log(`INPUT CHANGE: ${name} = ${value}`);

    if (!name || typeof name !== 'string') {
      console.error('Invalid field name:', name);
      return;
    }

    if (value === undefined || value === null) {
      value = '';
    }

    if (name === 'recurrence') {
      try {
        const recurrenceValue = value === 'null' || value === '' ? null : JSON.parse(value);
        console.log(`Parsed recurrence:`, recurrenceValue);

        let sanitizedRecurrence: { pattern: 'daily' | 'weekly' | 'monthly'; days: string[]; interval: number; endDate: string } | null = null;
        if (recurrenceValue && typeof recurrenceValue === 'object') {
          const validPatterns: ('daily' | 'weekly' | 'monthly')[] = ['daily', 'weekly', 'monthly'];
          const pattern = validPatterns.includes(recurrenceValue.pattern) ? recurrenceValue.pattern : 'weekly';
          const days = Array.isArray(recurrenceValue.days)
            ? recurrenceValue.days.filter((day: any) => typeof day === 'string' && day.trim() !== '')
            : [];
          const interval = typeof recurrenceValue.interval === 'number' && recurrenceValue.interval > 0
            ? recurrenceValue.interval : 1;
          const endDate = typeof recurrenceValue.endDate === 'string' ? recurrenceValue.endDate.trim() : '';

          sanitizedRecurrence = { pattern, days, interval, endDate };
        }

        setCurrentActivity((prev: ActivityState) => ({
          ...prev,
          recurrence: sanitizedRecurrence
        }));
      } catch (error) {
        console.error('Error parsing recurrence JSON:', error);
        setCurrentActivity((prev: ActivityState) => ({
          ...prev,
          recurrence: null
        }));
      }
    } else if (name === 'date') {
      const sanitizedDate = typeof value === 'string' ? value.trim() : '';
      console.log(`Setting date to: ${sanitizedDate}`);
      setCurrentActivity((prev: ActivityState) => ({
        ...prev,
        date: sanitizedDate
      }));
    } else if (name === 'location') {
      // Preserve spaces in location (addresses often have spaces)
      const sanitizedLocation = typeof value === 'string' ? value : '';
      console.log(`Setting location to: ${sanitizedLocation}`);
      setCurrentActivity((prev: ActivityState) => ({
        ...prev,
        location: sanitizedLocation
      }));
    } else if (name === 'title') {
      // Don't trim title during input - allow spaces while typing
      // Trimming will happen during validation on submit
      const sanitizedTitle = typeof value === 'string' ? value : '';
      setCurrentActivity((prev: ActivityState) => ({
        ...prev,
        title: sanitizedTitle
      }));
    } else if (name === 'startTime' || name === 'endTime') {
      // Validate time format (HH:MM)
      const sanitizedTime = typeof value === 'string' ? value.trim() : '';
      if (sanitizedTime === '' || sanitizedTime.match(/^\d{2}:\d{2}$/)) {
        setCurrentActivity((prev: ActivityState) => ({
          ...prev,
          [name]: sanitizedTime
        }));
      }
    } else if (name === 'notes') {
      const sanitizedNotes = typeof value === 'string' ? value.trim() : '';
      setCurrentActivity((prev: ActivityState) => ({
        ...prev,
        notes: sanitizedNotes
      }));
    } else if (name === 'isRecurring' || name === 'recurring') {
      const boolValue = typeof value === 'string' ? value.toLowerCase() === 'true' : Boolean(value);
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
      // Generic handler for other fields
      const sanitizedValue = typeof value === 'string' ? value.trim() : String(value);
      setCurrentActivity((prev: ActivityState) => ({
        ...prev,
        [name]: sanitizedValue
      }));
    }
  };

  // Sanitized select change handler
  const handleSelectChange = (name: string, value: any) => {
    console.log(`Select change: ${name} = ${value}`);

    if (!name || typeof name !== 'string') {
      console.error('Invalid field name for select:', name);
      return;
    }

    if (name === 'children') {
      // Sanitize children array
      const sanitizedChildren = Array.isArray(value)
        ? value.filter(id => id && typeof id === 'string' && id.trim() !== '')
        : [];

      setCurrentActivity((prev: ActivityState) => ({
        ...prev,
        children: sanitizedChildren
      }));
    } else {
      // Generic handler with basic sanitization
      const sanitizedValue = typeof value === 'string' ? value.trim() : value;
      setCurrentActivity((prev: ActivityState) => ({
        ...prev,
        [name]: sanitizedValue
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

    // Validate required fields
    if (!currentActivity.title?.trim()) {
      setSnackbar({
        open: true,
        message: t('activities.validationTitle'),
        severity: 'error'
      });
      return;
    }

    const activityChildren = Array.isArray(currentActivity.children) ? currentActivity.children : [];
    if (activityChildren.length === 0) {
      setSnackbar({
        open: true,
        message: t('activities.validationOneChild'),
        severity: 'error'
      });
      return;
    }

    try {
      setLoading(true);

      const startTime = currentActivity.startTime || '';
      const endTime = currentActivity.endTime || '';
      if (startTime && endTime && endTime <= startTime) {
        setSnackbar({
          open: true,
          message: t('activities.validationEndTime'),
          severity: 'error'
        });
        setLoading(false);
        return;
      }

      if (currentActivity.isRecurring && currentActivity.recurrence?.endDate && currentActivity.date) {
        if (currentActivity.recurrence.endDate < currentActivity.date) {
          setSnackbar({
            open: true,
            message: t('activities.validationRecurrenceDate'),
            severity: 'error'
          });
          setLoading(false);
          return;
        }
      }

      const activityChildren = Array.isArray(currentActivity.children) ? currentActivity.children : [];
      const derivedChildId = activityChildren.length > 0 ? activityChildren[0] : '';

      // Ensure proper date format
      const formattedDate = formatDateForInput(currentActivity.date || getCurrentDate());

      // Create a properly formatted recurrence object if activity is recurring
      let recurrenceData = null;
      if (currentActivity.isRecurring) {
        recurrenceData = {
          pattern: (currentActivity.recurrence?.pattern || 'weekly') as 'daily' | 'weekly' | 'monthly',
          days: Array.isArray(currentActivity.recurrence?.days)
            ? currentActivity.recurrence?.days?.map(day => day.toLowerCase()) || []
            : [],
          interval: 1,
          endDate: currentActivity.recurrence?.endDate || ''
        };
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
        await createSmartReminders(user.uid);

        // Schedule browser notification for upcoming activities
        scheduleActivityReminder(addedActivity, childName);

        console.log('Smart reminders and notifications created for activity:', addedActivity.title);
      } catch (notificationError) {
        console.error('Error creating notifications for activity:', notificationError);
        // Don't fail the activity creation if notifications fail
      }

      const updatedActivities = await getAllAccessibleActivities(user.uid);
      setActivities(updatedActivities || []);

      setSnackbar({ open: true, message: t('activities.activityAdded'), severity: 'success' });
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
      setSnackbar({ open: true, message: t('activities.cannotUpdate'), severity: 'error' });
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
        await createSmartReminders(user.uid);

        // Schedule browser notification for upcoming activities
        scheduleActivityReminder({ ...currentActivity, ...activityData }, childName);

        console.log('Smart reminders updated for activity:', currentActivity.title);
      } catch (notificationError) {
        console.error('Error updating notifications for activity:', notificationError);
        // Don't fail the activity update if notifications fail
      }

      const updatedActivities = await getAllAccessibleActivities(user.uid);
      setActivities(updatedActivities || []);

      setSnackbar({ open: true, message: t('activities.activityUpdated'), severity: 'success' });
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
      setSnackbar({ open: true, message: t('activities.activityDeleted'), severity: 'success' });
    } catch (error) {
      console.error('Error deleting activity:', error);
      setSnackbar({ open: true, message: t('activities.errorDeleting'), severity: 'error' });
    } finally {
      setLoading(false);
      setDeleteDialogOpen(false);
      setActivityToDelete(null);
    }
  };

  const handleCopyActivity = (activity: Activity) => {
    console.log('Copying activity:', activity);

    // Create a copy of the activity with today's date and current time
    const copiedActivity: ActivityState = {
      ...activity,
      id: '', // Clear ID so it creates a new activity
      title: `${activity.title} (Copy)`, // Add (Copy) suffix to distinguish
      date: getCurrentDate(), // Set to today
      startTime: getCurrentTime(), // Set to current time
      endTime: getCurrentTime(), // Set to current time
      status: 'pending', // Reset status to pending
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    console.log('Opening add dialog with copied activity:', copiedActivity);
    setCurrentActivity(copiedActivity);
    setOpenAddDialog(true);

    setSnackbar({
      open: true,
      message: t('activities.activityCopied'),
      severity: 'info'
    });
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  // Batch operations handlers
  const toggleBatchMode = () => {
    setBatchMode(!batchMode);
    setSelectedActivities([]);
  };

  const toggleActivitySelection = (activityId: string) => {
    setSelectedActivities(prev =>
      prev.includes(activityId)
        ? prev.filter(id => id !== activityId)
        : [...prev, activityId]
    );
  };

  const selectAllActivities = () => {
    if (selectedActivities.length === filteredActivities.length) {
      setSelectedActivities([]);
    } else {
      setSelectedActivities(filteredActivities.map(a => a.id));
    }
  };

  const handleBatchDelete = () => {
    if (selectedActivities.length === 0) return;
    setBatchDeleteDialogOpen(true);
  };

  const executeBatchDelete = async () => {
    setBatchDeleteDialogOpen(false);
    try {
      setLoading(true);
      for (const activityId of selectedActivities) {
        await deleteActivity(activityId);
      }
      setActivities(prev => prev.filter(a => !selectedActivities.includes(a.id)));
      setSnackbar({
        open: true,
        message: `Successfully deleted ${selectedActivities.length} activities.`,
        severity: 'success'
      });
      setSelectedActivities([]);
      setBatchMode(false);
    } catch (error) {
      console.error('Batch delete error:', error);
      setSnackbar({
        open: true,
        message: t('activities.batchDeleteError'),
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleBatchReschedule = async () => {
    if (selectedActivities.length === 0 || !batchRescheduleDate) return;

    try {
      setLoading(true);
      const updatedActivities = [...activities];

      for (const activityId of selectedActivities) {
        const activityIndex = updatedActivities.findIndex(a => a.id === activityId);
        if (activityIndex !== -1) {
          const activity = updatedActivities[activityIndex];
          await updateActivity(activityId, { date: batchRescheduleDate });
          updatedActivities[activityIndex] = { ...activity, date: batchRescheduleDate };
        }
      }

      setActivities(updatedActivities);
      setSnackbar({
        open: true,
        message: `Successfully rescheduled ${selectedActivities.length} activities to ${formatDateForDisplay(batchRescheduleDate)}.`,
        severity: 'success'
      });
      setSelectedActivities([]);
      setBatchMode(false);
      setBatchRescheduleDialogOpen(false);
    } catch (error) {
      console.error('Batch reschedule error:', error);
      setSnackbar({
        open: true,
        message: t('activities.batchRescheduleError'),
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleBatchCopy = async () => {
    if (selectedActivities.length === 0) return;

    try {
      setLoading(true);
      const newActivities: Activity[] = [];

      for (const activityId of selectedActivities) {
        const activity = activities.find(a => a.id === activityId);
        if (activity) {
          const newActivityData: CreateActivityData = {
            title: `${activity.title} (Copy)`,
            description: activity.description || '',
            parentId: user?.uid || '',
            childId: activity.childId || '',
            children: activity.children || [],
            startTime: activity.startTime,
            endTime: activity.endTime,
            date: activity.date,
            status: 'pending',
            color: activity.color || '#2196f3',
            isRecurring: false,
            recurrence: null,
            isCompleted: false,
            notes: activity.notes || '',
            location: activity.location || ''
          };
          const newActivity = await createActivity(newActivityData, user?.uid || '');
          newActivities.push(newActivity);
        }
      }

      setActivities(prev => [...newActivities, ...prev]);
      setSnackbar({
        open: true,
        message: `Successfully copied ${selectedActivities.length} activities.`,
        severity: 'success'
      });
      setSelectedActivities([]);
      setBatchMode(false);
    } catch (error) {
      console.error('Batch copy error:', error);
      setSnackbar({
        open: true,
        message: t('activities.batchCopyError'),
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  // Clean up orphaned activities
  const handleCleanupOrphanedActivities = async () => {
    if (!user) return;

    try {
      setLoading(true);

      // Find all orphaned activities
      const orphanedActivities = activities.filter(activity =>
        !activity.childId && (!activity.children || activity.children.length === 0)
      );

      if (orphanedActivities.length === 0) {
        setSnackbar({
          open: true,
          message: t('activities.noOrphanedFound'),
          severity: 'info'
        });
        return;
      }

      // Delete all orphaned activities
      for (const activity of orphanedActivities) {
        if (activity.id) {
          await deleteActivity(activity.id);
        }
      }

      // Update local state
      setActivities(prev => prev.filter(activity =>
        activity.childId || (activity.children && activity.children.length > 0)
      ));

      setSnackbar({
        open: true,
        message: `Successfully cleaned up ${orphanedActivities.length} orphaned ${orphanedActivities.length === 1 ? 'activity' : 'activities'}.`,
        severity: 'success'
      });
    } catch (error) {
      console.error('Error cleaning up orphaned activities:', error);
      setSnackbar({
        open: true,
        message: t('activities.cleanupError'),
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  // Format recurrence for display
  const formatRecurrence = (activity: Activity) => {
    if (!activity.isRecurring || !activity.recurrence) return '';

    const { pattern, days } = activity.recurrence;
    if (!pattern) return '';

    if (pattern === 'daily') return t('activities.recurrenceDaily');
    if (pattern === 'weekly' && Array.isArray(days)) {
      const validDays = days.filter(day => typeof day === 'string' && day !== 'recurrenceDays');
      const DAY_SHORT_MAP: Record<string, string> = {
        sunday: t('calendar.sun'), monday: t('calendar.mon'), tuesday: t('calendar.tue'),
        wednesday: t('calendar.wed'), thursday: t('calendar.thu'), friday: t('calendar.fri'), saturday: t('calendar.sat'),
      };
      return validDays.length > 0 ?
        `${t('activities.recurrenceWeekly')} (${validDays.map(day => DAY_SHORT_MAP[day.toLowerCase()] ?? (day.charAt(0).toUpperCase() + day.slice(1, 3))).join(', ')})` :
        t('activities.recurrenceWeekly');
    }
    return pattern === 'monthly' ? t('activities.recurrenceMonthly') : '';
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
        name: t('activities.unassigned'), // More descriptive than 'Child'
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

  // Optimized activity filtering with search support
  const filteredActivities = useMemo(() => {
    // Ensure activities is always an array
    const safeActivities = Array.isArray(activities) ? activities : [];

    // First apply child filter
    let filtered = safeActivities;

    if (selectedFilter !== 'all') {
      // Special case: if selectedFilter is 'no-child', show activities without children
      if (selectedFilter === 'no-child') {
        filtered = safeActivities.filter(activity =>
          !activity.childId && (!activity.children || activity.children.length === 0)
        );
      } else {
        filtered = safeActivities.filter(activity => {
          // Check if the activity's single childId matches
          if (activity.childId === selectedFilter) {
            return true;
          }
          // Check if the selected child is in the activity's children array
          return activity.children?.includes(selectedFilter) || false;
        });
      }
    }

    // Apply search text filter
    if (searchText.trim()) {
      const searchLower = searchText.toLowerCase().trim();

      filtered = filtered.filter(activity => {
        // Search in title
        if (activity.title?.toLowerCase().includes(searchLower)) return true;

        // Search in description
        if (activity.description?.toLowerCase().includes(searchLower)) return true;

        // Search in location
        if (activity.location?.toLowerCase().includes(searchLower)) return true;

        // Search in notes
        if (activity.notes?.toLowerCase().includes(searchLower)) return true;

        // Search in date (formatted)
        const dateStr = formatDateForDisplay(activity.date);
        if (dateStr.includes(searchText)) return true;

        // Search in child names
        const activityChildIds = activity.children?.length
          ? activity.children
          : activity.childId ? [activity.childId] : [];

        const childNames = activityChildIds
          .map(childId => children.find(c => c.id === childId)?.name || '')
          .join(' ').toLowerCase();

        if (childNames.includes(searchLower)) return true;

        return false;
      });
    }

    // Apply date / status filter
    if (dateFilter !== 'all') {
      const now = new Date();
      const todayStr = format(now, 'yyyy-MM-dd');
      if (dateFilter === 'this-week') {
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - now.getDay() + (now.getDay() === 0 ? -6 : 1)); // Mon
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        const weekStartStr = format(weekStart, 'yyyy-MM-dd');
        const weekEndStr = format(weekEnd, 'yyyy-MM-dd');
        filtered = filtered.filter(a => a.date >= weekStartStr && a.date <= weekEndStr);
      } else if (dateFilter === 'this-month') {
        const monthStart = format(new Date(now.getFullYear(), now.getMonth(), 1), 'yyyy-MM-dd');
        const monthEnd = format(new Date(now.getFullYear(), now.getMonth() + 1, 0), 'yyyy-MM-dd');
        filtered = filtered.filter(a => a.date >= monthStart && a.date <= monthEnd);
      } else if (dateFilter === 'upcoming') {
        filtered = filtered.filter(a => a.date >= todayStr);
      } else if (dateFilter === 'past') {
        filtered = filtered.filter(a => a.date < todayStr);
      }
    }

    return filtered;
  }, [activities, selectedFilter, searchText, children, dateFilter]);

  const clearAllFilters = useCallback(() => {
    setSearchText('');
    setSelectedFilter('all');
    setDateFilter('all');
    searchParams.delete('search');
    setSearchParams(searchParams, { replace: true });
  }, [searchParams, setSearchParams]);

  // Count activities without children assigned
  const orphanedActivitiesCount = useMemo(() => {
    const safeActivities = Array.isArray(activities) ? activities : [];
    return safeActivities.filter(activity =>
      !activity.childId && (!activity.children || activity.children.length === 0)
    ).length;
  }, [activities]);

  // Activities grouped by date for grouped view
  const groupedActivities = useMemo(() =>
    Array.from(
      filteredActivities.reduce((map, a) => {
        map.set(a.date, [...(map.get(a.date) ?? []), a]);
        return map;
      }, new Map<string, typeof filteredActivities>())
    )
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, acts]) => ({ date, activities: acts })),
    [filteredActivities]
  );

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
    const safeActivities = Array.isArray(activities) ? activities : [];
    const upcoming = safeActivities.filter(activity =>
      new Date(activity.date) >= new Date() && activity.status !== 'completed'
    ).length;

    const completed = safeActivities.filter(activity =>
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
      }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{
      p: 0,
      maxWidth: '1200px',
      mx: 'auto',
      minHeight: '100vh',
    }}>

      <Box sx={{ mb: 1.5 }}>
        <PageHeader
          icon={<SportsIcon />}
          title={t('activities.title')}
          action={
            <Stack direction="row" spacing={1} alignItems="center">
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
                  {t('activities.addActivity')}
                </Button>
              )}

              {/* View Mode Toggle */}
              {!isMobile && (
                <Box sx={{
                  display: 'flex',
                  gap: 0.5,
                  backgroundColor: alpha(theme.palette.primary.main, isDarkMode ? 0.08 : 0.05),
                  borderRadius: '10px',
                  padding: '4px'
                }}>
                  <Tooltip title={t('activities.gridView')} arrow>
                    <IconButton
                      size="small"
                      onClick={() => setViewMode('grid')}
                      sx={{
                        color: viewMode === 'grid' ? theme.palette.primary.main : (isDarkMode ? '#9CA3AF' : '#666666'),
                        backgroundColor: viewMode === 'grid' ? alpha(theme.palette.primary.main, isDarkMode ? 0.2 : 0.15) : 'transparent',
                        borderRadius: '8px',
                        '&:hover': {
                          backgroundColor: alpha(theme.palette.primary.main, isDarkMode ? 0.15 : 0.1),
                        }
                      }}
                    >
                      <ViewModuleIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title={t('activities.compactView')} arrow>
                    <IconButton
                      size="small"
                      onClick={() => setViewMode('compact')}
                      sx={{
                        color: viewMode === 'compact' ? theme.palette.primary.main : (isDarkMode ? '#9CA3AF' : '#666666'),
                        backgroundColor: viewMode === 'compact' ? alpha(theme.palette.primary.main, isDarkMode ? 0.2 : 0.15) : 'transparent',
                        borderRadius: '8px',
                        '&:hover': {
                          backgroundColor: alpha(theme.palette.primary.main, isDarkMode ? 0.15 : 0.1),
                        }
                      }}
                    >
                      <ViewComfyIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title={t('activities.listView')} arrow>
                    <IconButton
                      size="small"
                      onClick={() => setViewMode('list')}
                      sx={{
                        color: viewMode === 'list' ? theme.palette.primary.main : (isDarkMode ? '#9CA3AF' : '#666666'),
                        backgroundColor: viewMode === 'list' ? alpha(theme.palette.primary.main, isDarkMode ? 0.2 : 0.15) : 'transparent',
                        borderRadius: '8px',
                        '&:hover': {
                          backgroundColor: alpha(theme.palette.primary.main, isDarkMode ? 0.15 : 0.1),
                        }
                      }}
                    >
                      <ViewListIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Grouped by date" arrow>
                    <IconButton
                      size="small"
                      onClick={() => setViewMode('grouped')}
                      sx={{
                        color: viewMode === 'grouped' ? theme.palette.primary.main : (isDarkMode ? '#9CA3AF' : '#666666'),
                        backgroundColor: viewMode === 'grouped' ? alpha(theme.palette.primary.main, isDarkMode ? 0.2 : 0.15) : 'transparent',
                        borderRadius: '8px',
                        '&:hover': {
                          backgroundColor: alpha(theme.palette.primary.main, isDarkMode ? 0.15 : 0.1),
                        }
                      }}
                    >
                      <DateRangeIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>
              )}

              {/* Batch Mode Toggle */}
              <Tooltip title={batchMode ? t('activities.exitBatchMode') : t('activities.batchOperations')} arrow>
                <IconButton
                  onClick={toggleBatchMode}
                  size={isMobile ? "small" : "medium"}
                  sx={{
                    color: batchMode ? '#FF5722' : (isDarkMode ? '#9CA3AF' : '#666666'),
                    backgroundColor: batchMode
                      ? alpha('#FF5722', isDarkMode ? 0.2 : 0.15)
                      : alpha('#06B6D4', isDarkMode ? 0.08 : 0.05),
                    borderRadius: '10px',
                    padding: '8px',
                    '&:hover': {
                      backgroundColor: batchMode
                        ? alpha('#FF5722', isDarkMode ? 0.25 : 0.2)
                        : alpha('#06B6D4', isDarkMode ? 0.15 : 0.1),
                    }
                  }}
                >
                  <SelectAllIcon />
                </IconButton>
              </Tooltip>

              {/* Search Input Field */}
              <TextField
                size="small"
                placeholder={isMobile ? t('activities.search') : t('activities.searchActivities')}
                value={searchText}
                onChange={(e) => {
                  setSearchText(e.target.value);
                  // Update URL if search text changes
                  if (e.target.value) {
                    searchParams.set('search', e.target.value);
                  } else {
                    searchParams.delete('search');
                  }
                  setSearchParams(searchParams, { replace: true });
                }}
                sx={{
                  flex: { xs: 1, sm: 'unset' },
                  width: { sm: 200, md: 250 },
                  minWidth: 0,
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                    backgroundColor: isDarkMode ? alpha('#ffffff', 0.05) : alpha('#000000', 0.03),
                    '& fieldset': {
                      borderColor: isDarkMode ? alpha('#ffffff', 0.1) : alpha('#000000', 0.1),
                    },
                    '&:hover fieldset': {
                      borderColor: alpha('#06B6D4', 0.5),
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: '#06B6D4',
                    }
                  },
                  '& .MuiInputBase-input': {
                    fontSize: { xs: '0.875rem', sm: '1rem' },
                    padding: '8px 12px',
                  }
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: isDarkMode ? '#9CA3AF' : '#666666', fontSize: '1.2rem' }} />
                    </InputAdornment>
                  ),
                  endAdornment: searchText && (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={() => {
                          setSearchText('');
                          searchParams.delete('search');
                          setSearchParams(searchParams, { replace: true });
                        }}
                        sx={{ padding: '2px' }}
                      >
                        <ClearIcon sx={{ fontSize: '1rem' }} />
                      </IconButton>
                    </InputAdornment>
                  )
                }}
              />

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
          }
        />

        {/* Stats summary bar */}
        {!loading && filteredActivities.length > 0 && (() => {
          const now = new Date();
          const dayOfWeekNow = now.getDay();
          const diffToMondayNow = dayOfWeekNow === 0 ? -6 : 1 - dayOfWeekNow;
          const weekStartDate = new Date(now);
          weekStartDate.setDate(now.getDate() + diffToMondayNow);
          weekStartDate.setHours(0, 0, 0, 0);
          const weekEndDate = new Date(weekStartDate);
          weekEndDate.setDate(weekStartDate.getDate() + 6);
          const weekStart = format(weekStartDate, 'yyyy-MM-dd');
          const weekEnd = format(weekEndDate, 'yyyy-MM-dd');
          const weekActs = filteredActivities.filter(a => a.date >= weekStart && a.date <= weekEnd);
          const weekHrs = weekActs.reduce((s, a) => {
            if (!a.startTime || !a.endTime) return s;
            const [sh, sm] = a.startTime.split(':').map(Number);
            const [eh, em] = a.endTime.split(':').map(Number);
            return s + Math.max(0, (eh + em / 60) - (sh + sm / 60));
          }, 0);
          const childIds = new Set(weekActs.flatMap(a => a.children?.length ? a.children : a.childId ? [a.childId] : []));
          return (
            <Stack direction="row" spacing={1} sx={{ mt: 1.5, mb: 0.5, flexWrap: 'wrap', gap: 1 }}>
              <Chip size="small" label={`${weekActs.length} this week`} variant="outlined" sx={{ borderRadius: '8px' }} />
              <Chip size="small" label={`${Math.round(weekHrs * 10) / 10}h`} variant="outlined" sx={{ borderRadius: '8px' }} />
              <Chip size="small" label={`${childIds.size} ${childIds.size === 1 ? 'child' : 'children'}`} variant="outlined" sx={{ borderRadius: '8px' }} />
            </Stack>
          );
        })()}

        {/* Date & Status Filter Chips */}
        <Stack direction="row" spacing={1} sx={{ mt: 1.5, flexWrap: 'wrap', gap: 1 }}>
          {(['all', 'this-week', 'this-month', 'upcoming', 'past'] as const).map(f => {
            const labels: Record<string, string> = {
              'all': t('activities.filterAll'),
              'this-week': t('activities.filterThisWeek'),
              'this-month': t('activities.filterThisMonth'),
              'upcoming': t('activities.filterUpcoming'),
              'past': t('activities.filterPast'),
            };
            return (
              <Chip
                key={f}
                label={labels[f]}
                size="small"
                onClick={() => setDateFilter(f)}
                color={dateFilter === f ? 'primary' : 'default'}
                variant={dateFilter === f ? 'filled' : 'outlined'}
                sx={{ borderRadius: '8px', fontWeight: dateFilter === f ? 600 : 400 }}
              />
            );
          })}
        </Stack>

        <Menu
          anchorEl={filterAnchorEl}
          open={Boolean(filterAnchorEl)}
          onClose={handleFilterClose}
          PaperProps={{
            sx: {
              width: '200px',
              backgroundColor: theme.palette.background.paper,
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
            {t('activities.allChildren')}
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
          {orphanedActivitiesCount > 0 && (
            <>
              <Divider sx={{ backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' }} />
              <MenuItem
                onClick={() => handleFilterSelect('no-child')}
                selected={selectedFilter === 'no-child'}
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
                Unassigned Activities ({orphanedActivitiesCount})
              </MenuItem>
            </>
          )}
        </Menu>
      </Box>

      {/* Batch Action Toolbar */}
      {batchMode && (
        <Paper
          sx={{
            p: 2,
            mb: 2,
            borderRadius: '14px',
            backgroundColor: alpha('#FF5722', isDarkMode ? 0.1 : 0.05),
            border: `2px solid ${alpha('#FF5722', 0.3)}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 2
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, color: '#FF5722' }}>
              {selectedActivities.length} selected
            </Typography>
            <Button
              size="small"
              startIcon={<SelectAllIcon />}
              onClick={selectAllActivities}
              sx={{ textTransform: 'none' }}
            >
              {selectedActivities.length === filteredActivities.length ? t('activities.deselectAll') : t('activities.selectAll')}
            </Button>
          </Box>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button
              size="small"
              variant="outlined"
              startIcon={<DateRangeIcon />}
              onClick={() => setBatchRescheduleDialogOpen(true)}
              disabled={selectedActivities.length === 0}
              sx={{
                textTransform: 'none',
                borderColor: '#06B6D4',
                color: '#06B6D4',
                '&:hover': {
                  borderColor: '#0891B2',
                  backgroundColor: alpha('#06B6D4', 0.1)
                }
              }}
            >
              {t('activities.reschedule')}
            </Button>
            <Button
              size="small"
              variant="outlined"
              startIcon={<CopyIcon />}
              onClick={handleBatchCopy}
              disabled={selectedActivities.length === 0}
              sx={{
                textTransform: 'none',
                borderColor: '#10B981',
                color: '#10B981',
                '&:hover': {
                  borderColor: '#059669',
                  backgroundColor: alpha('#10B981', 0.1)
                }
              }}
            >
              {t('activities.copy')}
            </Button>
            <Button
              size="small"
              variant="outlined"
              startIcon={<DeleteSweepIcon />}
              onClick={handleBatchDelete}
              disabled={selectedActivities.length === 0}
              sx={{
                textTransform: 'none',
                borderColor: '#EF4444',
                color: '#EF4444',
                '&:hover': {
                  borderColor: '#DC2626',
                  backgroundColor: alpha('#EF4444', 0.1)
                }
              }}
            >
              {t('common.delete')}
            </Button>
            <Button
              size="small"
              variant="text"
              onClick={toggleBatchMode}
              sx={{ textTransform: 'none', color: theme.palette.text.secondary }}
            >
              Cancel
            </Button>
          </Box>
        </Paper>
      )}

      {filteredActivities.length === 0 && !loading && (
        <Paper sx={{
          p: 4,
          textAlign: 'center',
          backgroundColor: isDarkMode ? '#121212' : '#ffffff',
          borderRadius: '14px',
          boxShadow: isDarkMode
            ? '0 4px 20px rgba(0, 0, 0, 0.25)'
            : '0 4px 20px rgba(0, 0, 0, 0.05)'
        }}>
          {(searchText || selectedFilter !== 'all' || dateFilter !== 'all') ? (
            <>
              <FilterIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 2 }} />
              <Typography variant="h6" color="text.secondary" gutterBottom>
                {t('activities.noMatchFilters')}
              </Typography>
              <Typography variant="body2" color="text.disabled" gutterBottom>
                {t('activities.tryDifferentFilter')}
              </Typography>
              <Button variant="outlined" onClick={clearAllFilters} sx={{ mt: 2, borderRadius: '8px', textTransform: 'none' }}>
                {t('activities.clearFilters')}
              </Button>
            </>
          ) : (
            <>
              <Typography variant="h2" sx={{ mb: 1, opacity: 0.3 }}>📅</Typography>
              <Typography
                variant="h6"
                color={isDarkMode ? "#9CA3AF" : "#555555"}
                sx={{ mb: 0.5, fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif' }}
              >
                {t('activities.noActivities')}
              </Typography>
            </>
          )}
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
                  label={t('activities.allChildren')}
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
                {orphanedActivitiesCount > 0 && (
                  <Tab
                    value="no-child"
                    label={`${t('activities.unassigned')} (${orphanedActivitiesCount})`}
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
                )}
              </Tabs>
            </Paper>
          )}

          {/* Cleanup button for orphaned activities */}
          {selectedFilter === 'no-child' && orphanedActivitiesCount > 0 && (
            <Paper sx={{
              p: 2,
              mb: 3,
              backgroundColor: isDarkMode ? '#121212' : '#ffffff',
              borderRadius: '14px',
              boxShadow: isDarkMode
                ? '0 4px 20px rgba(0, 0, 0, 0.25)'
                : '0 4px 20px rgba(0, 0, 0, 0.05)',
              border: `1px solid ${isDarkMode ? 'rgba(255, 193, 7, 0.2)' : 'rgba(255, 193, 7, 0.3)'}`,
              background: isDarkMode
                ? 'linear-gradient(45deg, rgba(255, 193, 7, 0.05) 0%, rgba(255, 152, 0, 0.05) 100%)'
                : 'linear-gradient(45deg, rgba(255, 193, 7, 0.1) 0%, rgba(255, 152, 0, 0.1) 100%)'
            }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
                <Box>
                  <Typography variant="h6" sx={{
                    color: isDarkMode ? '#FFFFFF' : '#333333',
                    fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                    fontWeight: 600,
                    mb: 0.5
                  }}>
                    {t('activities.cleanupTitle')}
                  </Typography>
                  <Typography variant="body2" sx={{
                    color: isDarkMode ? '#9CA3AF' : '#666666',
                    fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif'
                  }}>
                    {t('activities.cleanupDesc')}
                  </Typography>
                </Box>
                <Button
                  variant="contained"
                  color="warning"
                  onClick={handleCleanupOrphanedActivities}
                  disabled={loading}
                  startIcon={loading ? <CircularProgress size={20} /> : <DeleteIcon />}
                  sx={{
                    background: 'linear-gradient(45deg, #FF9800 30%, #F57C00 90%)',
                    color: '#FFFFFF',
                    fontWeight: 500,
                    textTransform: 'none',
                    borderRadius: '12px',
                    fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                    boxShadow: '0 4px 12px rgba(255, 152, 0, 0.3)',
                    '&:hover': {
                      boxShadow: '0 6px 16px rgba(255, 152, 0, 0.45)',
                    },
                    '&:disabled': {
                      background: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)',
                      color: isDarkMode ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.3)',
                    }
                  }}
                >
                  Clean Up All ({orphanedActivitiesCount})
                </Button>
              </Box>
            </Paper>
          )}

          {/* Grid View - Using optimized ActivityCard component */}
          {viewMode === 'grid' && (
            <Grid container spacing={isMobile ? 2 : 3}>
              {loading && filteredActivities.length === 0 ? (
                <Grid item xs={12}>
                  <ActivityCardSkeleton count={6} />
                </Grid>
              ) : (
                filteredActivities.map((activity) => (
                  <Grid item xs={12} sm={6} lg={4} key={activity.id}>
                    <ActivityCard
                      activity={activity}
                      children={children}
                      onEdit={handleEditDialogOpen}
                      onDelete={openDeleteDialog}
                      onCopy={handleCopyActivity}
                      onClick={handleEditDialogOpen}
                      isSelected={selectedActivities.includes(activity.id || '')}
                      onSelect={toggleActivitySelection}
                      batchMode={batchMode}
                    />
                  </Grid>
                ))
              )}
            </Grid>
          )}

          {/* Legacy Grid View - Keeping for reference but replaced above */}
          {false && (viewMode as any) === 'grid-legacy' && (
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
                      {/* Batch Mode Checkbox */}
                      {batchMode && (
                        <Box sx={{ position: 'absolute', top: 8, left: 8, zIndex: 10 }}>
                          <IconButton
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleActivitySelection(activity.id);
                            }}
                            sx={{
                              backgroundColor: selectedActivities.includes(activity.id)
                                ? alpha('#FF5722', 0.9)
                                : alpha(isDarkMode ? '#ffffff' : '#000000', 0.1),
                              color: selectedActivities.includes(activity.id) ? '#fff' : theme.palette.text.secondary,
                              '&:hover': {
                                backgroundColor: selectedActivities.includes(activity.id)
                                  ? '#FF5722'
                                  : alpha(isDarkMode ? '#ffffff' : '#000000', 0.2)
                              }
                            }}
                          >
                            {selectedActivities.includes(activity.id) ? (
                              <CheckBoxIcon fontSize="small" />
                            ) : (
                              <CheckBoxOutlineBlankIcon fontSize="small" />
                            )}
                          </IconButton>
                        </Box>
                      )}
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                        <Typography
                          variant="h6"
                          component="h2"
                          sx={{
                            fontWeight: 'bold',
                            fontSize: { xs: '1.1rem', sm: '1.25rem' },
                            color: isDarkMode ? '#FFFFFF' : '#333333',
                            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                            ml: batchMode ? 4 : 0
                          }}
                        >
                          {activity.title}
                        </Typography>
                        {activity.isShared && activity.sharedBy && (
                          <Tooltip title={`Shared by ${activity.sharedBy}`} arrow>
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
                      <Tooltip title="Copy Activity" arrow>
                        <IconButton
                          size="small"
                          onClick={() => handleCopyActivity(activity)}
                          sx={{
                            color: '#10B981',
                            fontSize: { xs: '1.1rem', sm: '1.2rem' },
                            backgroundColor: isDarkMode ? alpha('#10B981', 0.1) : alpha('#10B981', 0.05),
                            borderRadius: '10px',
                            padding: '8px',
                            '&:hover': {
                              backgroundColor: isDarkMode ? alpha('#10B981', 0.2) : alpha('#10B981', 0.1),
                            },
                            transition: 'all 0.2s ease',
                          }}
                        >
                          <CopyIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Edit Activity" arrow>
                        <IconButton
                          size="small"
                          onClick={() => handleEditDialogOpen(activity)}
                          sx={{
                            color: '#3B82F6',
                            fontSize: { xs: '1.1rem', sm: '1.2rem' },
                            backgroundColor: isDarkMode ? alpha('#3B82F6', 0.1) : alpha('#3B82F6', 0.05),
                            borderRadius: '10px',
                            marginLeft: '8px',
                            padding: '8px',
                            '&:hover': {
                              backgroundColor: isDarkMode ? alpha('#3B82F6', 0.2) : alpha('#3B82F6', 0.1),
                            },
                            transition: 'all 0.2s ease',
                          }}
                        >
                          <EditIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete Activity" arrow>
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
                      </Tooltip>
                    </CardActions>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}

          {/* Compact View - Using optimized ActivityCard component */}
          {viewMode === 'compact' && (
            <Grid container spacing={2}>
              {loading && filteredActivities.length === 0 ? (
                <Grid item xs={12}>
                  <ActivityCardSkeleton count={8} compact />
                </Grid>
              ) : (
                filteredActivities.map((activity) => (
                  <Grid item xs={12} sm={6} md={4} lg={3} key={activity.id}>
                    <ActivityCard
                      activity={activity}
                      children={children}
                      onEdit={handleEditDialogOpen}
                      onDelete={openDeleteDialog}
                      onCopy={handleCopyActivity}
                      onClick={handleEditDialogOpen}
                      isSelected={selectedActivities.includes(activity.id || '')}
                      onSelect={toggleActivitySelection}
                      batchMode={batchMode}
                      compact
                    />
                  </Grid>
                ))
              )}
            </Grid>
          )}

          {/* Legacy Compact View - Keeping for reference */}
          {false && (viewMode as any) === 'compact-legacy' && (
            <Grid container spacing={2}>
              {filteredActivities.map((activity) => {
                const activityChildren = getActivityChildren(activity);
                return (
                  <Grid item xs={12} sm={6} md={4} lg={3} key={activity.id}>
                    <Card sx={{
                      position: 'relative',
                      borderRadius: '12px',
                      background: isDarkMode ? '#121212' : '#ffffff',
                      boxShadow: isDarkMode
                        ? `0 4px 12px rgba(0, 0, 0, 0.2), 0 0 0 2px ${alpha(activity.color || '#06B6D4', 0.2)}`
                        : `0 4px 12px rgba(0, 0, 0, 0.04), 0 0 0 2px ${alpha(activity.color || '#06B6D4', 0.1)}`,
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        transform: 'translateY(-2px)',
                        boxShadow: isDarkMode
                          ? `0 6px 16px rgba(0, 0, 0, 0.3), 0 0 0 2px ${alpha(activity.color || '#06B6D4', 0.3)}`
                          : `0 6px 16px rgba(0, 0, 0, 0.08), 0 0 0 2px ${alpha(activity.color || '#06B6D4', 0.15)}`,
                      }
                    }}>
                      <CardContent sx={{ p: 1.5, pb: 0.5, flexGrow: 1 }}>
                        {/* Title and Status */}
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 0.5 }}>
                          <Typography variant="subtitle2" sx={{
                            fontWeight: 600,
                            fontSize: '0.95rem',
                            color: isDarkMode ? '#FFFFFF' : '#333333',
                            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                            lineHeight: 1.3
                          }}>
                            {activity.title}
                          </Typography>
                        </Box>

                        {/* Children chips - compact */}
                        {activityChildren.length > 0 && (
                          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 0.75 }}>
                            {activityChildren.map(child => (
                              <Chip
                                key={child.id}
                                label={child.name}
                                size="small"
                                sx={{
                                  height: '20px',
                                  fontSize: '0.7rem',
                                  bgcolor: alpha(child.colorCode || activity.color || '#06B6D4', isDarkMode ? 0.2 : 0.1),
                                  border: `1px solid ${alpha(child.colorCode || activity.color || '#06B6D4', isDarkMode ? 0.4 : 0.2)}`,
                                  color: isDarkMode ? '#FFFFFF' : '#333333',
                                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                                }}
                              />
                            ))}
                          </Box>
                        )}

                        {/* Date and Time - compact */}
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                          <CalendarIcon sx={{ fontSize: '0.9rem', color: '#06B6D4' }} />
                          <Typography variant="caption" sx={{
                            color: isDarkMode ? '#9CA3AF' : '#666666',
                            fontSize: '0.75rem',
                            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                          }}>
                            {formatDateForDisplay(activity.date)}
                          </Typography>
                        </Box>

                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <ScheduleIcon sx={{ fontSize: '0.9rem', color: '#06B6D4' }} />
                          <Typography variant="caption" sx={{
                            color: isDarkMode ? '#9CA3AF' : '#666666',
                            fontSize: '0.75rem',
                            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                          }}>
                            {formatTimeForDisplay(activity.startTime)} - {formatTimeForDisplay(activity.endTime)}
                          </Typography>
                        </Box>
                      </CardContent>

                      {/* Compact action buttons */}
                      <CardActions sx={{ p: 0.75, pt: 0, justifyContent: 'flex-end', gap: 0.5 }}>
                        <IconButton
                          size="small"
                          onClick={() => handleCopyActivity(activity)}
                          sx={{
                            color: '#10B981',
                            fontSize: '0.9rem',
                            padding: '4px',
                            backgroundColor: alpha('#10B981', isDarkMode ? 0.1 : 0.05),
                            borderRadius: '6px',
                            '&:hover': { backgroundColor: alpha('#10B981', isDarkMode ? 0.2 : 0.1) },
                          }}
                        >
                          <CopyIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => handleEditDialogOpen(activity)}
                          sx={{
                            color: '#3B82F6',
                            fontSize: '0.9rem',
                            padding: '4px',
                            backgroundColor: alpha('#3B82F6', isDarkMode ? 0.1 : 0.05),
                            borderRadius: '6px',
                            '&:hover': { backgroundColor: alpha('#3B82F6', isDarkMode ? 0.2 : 0.1) },
                          }}
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => openDeleteDialog(activity.id)}
                          sx={{
                            color: '#F472B6',
                            fontSize: '0.9rem',
                            padding: '4px',
                            backgroundColor: alpha('#F472B6', isDarkMode ? 0.1 : 0.05),
                            borderRadius: '6px',
                            '&:hover': { backgroundColor: alpha('#F472B6', isDarkMode ? 0.2 : 0.1) },
                          }}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </CardActions>
                    </Card>
                  </Grid>
                );
              })}
            </Grid>
          )}

          {/* List View - Ultra-compact single-line items */}
          {viewMode === 'list' && (
            <Paper sx={{
              borderRadius: '14px',
              backgroundColor: isDarkMode ? '#121212' : '#ffffff',
              boxShadow: isDarkMode
                ? '0 4px 20px rgba(0, 0, 0, 0.25)'
                : '0 4px 20px rgba(0, 0, 0, 0.05)',
              overflow: 'hidden'
            }}>
              {filteredActivities.map((activity, index) => {
                const activityChildren = getActivityChildren(activity);
                return (
                  <Box key={activity.id}>
                    <Box sx={{
                      p: 1.5,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 2,
                      transition: 'background 0.2s ease',
                      borderLeft: `3px solid ${activity.color || '#06B6D4'}`,
                      '&:hover': {
                        backgroundColor: alpha(activity.color || '#06B6D4', isDarkMode ? 0.08 : 0.04),
                      }
                    }}>
                      {/* Activity Emoji */}
                      <Typography sx={{ fontSize: '1.5rem', minWidth: '32px', textAlign: 'center' }}>
                        {getActivityEmoji(activity.title)}
                      </Typography>

                      {/* Activity Title and Children */}
                      <Box sx={{ flex: '1 1 auto', minWidth: 0 }}>
                        <Typography variant="body2" sx={{
                          fontWeight: 600,
                          fontSize: '0.95rem',
                          color: isDarkMode ? '#FFFFFF' : '#333333',
                          fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                          mb: activityChildren.length > 0 ? 0.3 : 0,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}>
                          {activity.title}
                        </Typography>
                        {activityChildren.length > 0 && (
                          <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                            {activityChildren.map(child => (
                              <Chip
                                key={child.id}
                                label={child.name}
                                size="small"
                                sx={{
                                  height: '18px',
                                  fontSize: '0.65rem',
                                  bgcolor: alpha(child.colorCode || activity.color || '#06B6D4', isDarkMode ? 0.2 : 0.1),
                                  border: `1px solid ${alpha(child.colorCode || activity.color || '#06B6D4', isDarkMode ? 0.4 : 0.2)}`,
                                  color: isDarkMode ? '#FFFFFF' : '#333333',
                                }}
                              />
                            ))}
                          </Box>
                        )}
                      </Box>

                      {/* Date */}
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, minWidth: '110px' }}>
                        <CalendarIcon sx={{ fontSize: '1rem', color: '#06B6D4' }} />
                        <Typography variant="caption" sx={{
                          color: isDarkMode ? '#9CA3AF' : '#666666',
                          fontSize: '0.8rem',
                          fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                        }}>
                          {formatDateForDisplay(activity.date)}
                        </Typography>
                      </Box>

                      {/* Time */}
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, minWidth: '140px' }}>
                        <ScheduleIcon sx={{ fontSize: '1rem', color: '#06B6D4' }} />
                        <Typography variant="caption" sx={{
                          color: isDarkMode ? '#9CA3AF' : '#666666',
                          fontSize: '0.8rem',
                          fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                        }}>
                          {formatTimeForDisplay(activity.startTime)} - {formatTimeForDisplay(activity.endTime)}
                        </Typography>
                      </Box>

                      {/* Status Badge */}
                      <Chip
                        label={activity.status === 'completed' ? "Done" : "Pending"}
                        size="small"
                        sx={{
                          height: '22px',
                          fontSize: '0.7rem',
                          minWidth: '70px',
                          bgcolor: activity.status === 'completed'
                            ? alpha('#10B981', isDarkMode ? 0.2 : 0.1)
                            : alpha('#F59E0B', isDarkMode ? 0.2 : 0.1),
                          color: activity.status === 'completed' ? '#10B981' : '#F59E0B',
                          border: `1px solid ${activity.status === 'completed'
                            ? alpha('#10B981', isDarkMode ? 0.4 : 0.2)
                            : alpha('#F59E0B', isDarkMode ? 0.4 : 0.2)}`,
                          fontWeight: 500,
                        }}
                      />

                      {/* Action Buttons */}
                      <Box sx={{ display: 'flex', gap: 0.5 }}>
                        <IconButton
                          size="small"
                          onClick={() => handleCopyActivity(activity)}
                          sx={{
                            color: '#10B981',
                            padding: '6px',
                            '&:hover': { backgroundColor: alpha('#10B981', isDarkMode ? 0.1 : 0.05) },
                          }}
                        >
                          <CopyIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => handleEditDialogOpen(activity)}
                          sx={{
                            color: '#3B82F6',
                            padding: '6px',
                            '&:hover': { backgroundColor: alpha('#3B82F6', isDarkMode ? 0.1 : 0.05) },
                          }}
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => openDeleteDialog(activity.id)}
                          sx={{
                            color: '#F472B6',
                            padding: '6px',
                            '&:hover': { backgroundColor: alpha('#F472B6', isDarkMode ? 0.1 : 0.05) },
                          }}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Box>
                    </Box>

                    {/* Divider between items */}
                    {index < filteredActivities.length - 1 && (
                      <Divider sx={{ backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)' }} />
                    )}
                  </Box>
                );
              })}
            </Paper>
          )}

          {/* Grouped by Date View */}
          {viewMode === 'grouped' && (
            <Box>
              {groupedActivities.map(({ date, activities: dayActs }) => {
                const dateObj = new Date(date + 'T12:00:00');
                const todayStr = format(new Date(), 'yyyy-MM-dd');
                const diffDays = Math.round((dateObj.getTime() - new Date(todayStr + 'T12:00:00').getTime()) / 86400000);
                const dateLabel = diffDays === 0 ? 'Today' : diffDays === 1 ? 'Tomorrow' : diffDays === -1 ? 'Yesterday'
                  : dateObj.toLocaleDateString('en', { weekday: 'long', month: 'short', day: 'numeric' });
                return (
                  <Box key={date} sx={{ mb: 3 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                      <Typography variant="overline" sx={{ fontWeight: 800, letterSpacing: 1.2, color: diffDays === 0 ? theme.palette.primary.main : theme.palette.text.secondary }}>
                        {dateLabel}
                      </Typography>
                      <Box sx={{ flex: 1, height: 1, bgcolor: isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)' }} />
                      <Typography variant="caption" color="text.disabled">{dayActs.length} {dayActs.length === 1 ? 'activity' : 'activities'}</Typography>
                    </Box>
                    <Grid container spacing={isMobile ? 2 : 3}>
                      {dayActs.map(activity => (
                        <Grid item xs={12} sm={6} lg={4} key={activity.id}>
                          <ActivityCard
                            activity={activity}
                            children={children}
                            onEdit={handleEditDialogOpen}
                            onDelete={openDeleteDialog}
                            onCopy={handleCopyActivity}
                            onClick={handleEditDialogOpen}
                            isSelected={selectedActivities.includes(activity.id || '')}
                            onSelect={toggleActivitySelection}
                            batchMode={batchMode}
                          />
                        </Grid>
                      ))}
                    </Grid>
                  </Box>
                );
              })}
            </Box>
          )}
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
        onRecurrencePatternChange={handleRecurrencePatternChange || ((pattern: 'daily' | 'weekly' | 'monthly') => { })}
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

      {/* Batch Delete Confirmation Dialog */}
      <Dialog
        open={batchDeleteDialogOpen}
        onClose={() => setBatchDeleteDialogOpen(false)}
        PaperProps={{
          sx: {
            borderRadius: '16px',
            backgroundColor: isDarkMode ? '#1E1E1E' : '#ffffff',
            backgroundImage: 'none',
            minWidth: { xs: '90%', sm: '400px' }
          }
        }}
      >
        <DialogTitle sx={{ fontWeight: 600, color: theme.palette.text.primary }}>
          Delete {selectedActivities.length} {selectedActivities.length === 1 ? 'Activity' : 'Activities'}?
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            This will permanently delete {selectedActivities.length} {selectedActivities.length === 1 ? 'activity' : 'activities'}. This cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button
            onClick={() => setBatchDeleteDialogOpen(false)}
            sx={{ textTransform: 'none', color: theme.palette.text.secondary }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={executeBatchDelete}
            sx={{
              background: 'linear-gradient(45deg, #EF4444 30%, #DC2626 90%)',
              borderRadius: '10px',
              textTransform: 'none',
              fontWeight: 500
            }}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* Batch Reschedule Dialog */}
      <Dialog
        open={batchRescheduleDialogOpen}
        onClose={() => setBatchRescheduleDialogOpen(false)}
        PaperProps={{
          sx: {
            borderRadius: '16px',
            backgroundColor: isDarkMode ? '#1E1E1E' : '#ffffff',
            backgroundImage: 'none',
            minWidth: { xs: '90%', sm: '400px' }
          }
        }}
      >
        <DialogTitle sx={{
          fontWeight: 600,
          fontSize: '1.25rem',
          color: theme.palette.text.primary
        }}>
          Reschedule {selectedActivities.length} Activities
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Select a new date for the selected activities. This will update all {selectedActivities.length} activities.
          </Typography>
          <TextField
            fullWidth
            type="date"
            label="New Date"
            value={batchRescheduleDate}
            onChange={(e) => setBatchRescheduleDate(e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: '12px',
              }
            }}
          />
        </DialogContent>
        <DialogActions sx={{ p: 3, gap: 1 }}>
          <Button
            onClick={() => setBatchRescheduleDialogOpen(false)}
            sx={{
              textTransform: 'none',
              color: theme.palette.text.secondary
            }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleBatchReschedule}
            disabled={loading}
            startIcon={<DateRangeIcon />}
            sx={{
              background: 'linear-gradient(45deg, #06B6D4 30%, #3B82F6 90%)',
              borderRadius: '10px',
              textTransform: 'none',
              fontWeight: 500
            }}
          >
            {loading ? 'Rescheduling...' : 'Reschedule'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Activities;
