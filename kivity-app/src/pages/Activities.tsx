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
  Menu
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
  FilterList as FilterIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext.tsx';
import { deepOrange, deepPurple, blue, pink, green, red, amber, teal, indigo } from '@mui/material/colors';

// Define Activity and Child types
interface Child {
  id: string;
  name: string;
  colorCode: string;
}

interface Activity {
  id: string;
  title: string;
  location: string;
  startDate: string;
  endDate: string | null;
  startTime: string;
  endTime: string;
  children: string[]; // Array of child IDs
  recurring: boolean;
  recurrencePattern: 'daily' | 'weekly' | 'monthly';
  recurrenceDays: string[]; // For weekly recurrence: ['monday', 'wednesday', etc.]
  colorCode: string;
  notes: string;
}

// Sample data for children (this would normally come from your Children context or API)
const mockChildren: Child[] = [
  { id: '1', name: 'Emma Thompson', colorCode: pink[500] },
  { id: '2', name: 'Liam Johnson', colorCode: blue[500] },
  { id: '3', name: 'Olivia Wilson', colorCode: deepPurple[500] }
];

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

// Create map link based on platform
const createMapLink = (address: string): string => {
  if (!address) return '';
  
  const encodedAddress = encodeURIComponent(address);
  
  // Check if iOS device (for Apple Maps)
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
  
  if (isIOS) {
    return `maps://?q=${encodedAddress}`;
  } else {
    // Default to Google Maps for Android and other platforms
    return `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`;
  }
};

// Sample data for activities
const mockActivities: Activity[] = [
  { 
    id: '1', 
    title: 'Piano Lessons', 
    location: 'Music Academy',
    startDate: '2023-09-01',
    endDate: '2023-12-15',
    startTime: '16:00',
    endTime: '17:00',
    children: ['1'], // Just Emma
    recurring: true,
    recurrencePattern: 'weekly',
    recurrenceDays: ['wednesday'],
    colorCode: pink[500], // Same as Emma's color
    notes: 'Bring sheet music'
  },
  { 
    id: '2', 
    title: 'Soccer Practice', 
    location: 'Community Field',
    startDate: '2023-09-05',
    endDate: '2023-12-20',
    startTime: '15:30',
    endTime: '17:00',
    children: ['2', '3'], // Liam and Olivia
    recurring: true,
    recurrencePattern: 'weekly',
    recurrenceDays: ['tuesday', 'thursday'],
    colorCode: blue[500], // Same as Liam's color
    notes: 'Wear cleats and shin guards'
  }
];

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

const emptyActivity: Activity = {
  id: '',
  title: '',
  location: '',
  startDate: getCurrentDate(),
  endDate: getFutureDate(),
  startTime: '15:00',
  endTime: '16:00',
  children: [],
  recurring: true,
  recurrencePattern: 'weekly',
  recurrenceDays: ['monday'],
  colorCode: blue[500],
  notes: ''
};

const Activities: React.FC = () => {
  const { user } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.down('md'));
  
  const [activities, setActivities] = useState<Activity[]>(mockActivities);
  const [children, setChildren] = useState<Child[]>(mockChildren);
  const [isLoading, setIsLoading] = useState(true);
  const [openAddDialog, setOpenAddDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [currentActivity, setCurrentActivity] = useState<Activity>(emptyActivity);
  const [filter, setFilter] = useState('all');
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });
  
  // For mobile filter menu
  const [filterAnchorEl, setFilterAnchorEl] = useState<null | HTMLElement>(null);
  const openFilterMenu = Boolean(filterAnchorEl);
  
  useEffect(() => {
    // Simulate API call to fetch data
    setTimeout(() => {
      setActivities(mockActivities);
      setChildren(mockChildren);
      setIsLoading(false);
    }, 300);
  }, []);

  const handleFilterClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setFilterAnchorEl(event.currentTarget);
  };

  const handleFilterClose = () => {
    setFilterAnchorEl(null);
  };

  const handleFilterSelect = (value: string) => {
    setFilter(value);
    handleFilterClose();
  };

  const handleAddDialogOpen = () => {
    setCurrentActivity({
      ...emptyActivity,
      startDate: getCurrentDate(),
      endDate: getFutureDate(),
      startTime: '15:00',
      endTime: '16:00'
    });
    setOpenAddDialog(true);
  };

  const handleEditDialogOpen = (activity: Activity) => {
    setCurrentActivity({...activity});
    setOpenEditDialog(true);
  };

  const handleDialogClose = () => {
    setOpenAddDialog(false);
    setOpenEditDialog(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setCurrentActivity({ ...currentActivity, [name]: value });
  };

  const handleSelectChange = (e: any) => {
    const { name, value } = e.target;
    
    // Special handling for children multi-select
    if (name === 'children') {
      setCurrentActivity({ ...currentActivity, [name]: value });
      
      // If children are selected, default to the first child's color
      if (value.length > 0 && !currentActivity.colorCode) {
        const firstChildId = value[0];
        const childColor = children.find(child => child.id === firstChildId)?.colorCode;
        if (childColor) {
          setCurrentActivity(prev => ({ ...prev, colorCode: childColor }));
        }
      }
    } else {
      setCurrentActivity({ ...currentActivity, [name]: value });
    }
  };

  const handleRecurringChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { checked } = e.target;
    setCurrentActivity({ 
      ...currentActivity, 
      recurring: checked,
      // Reset recurrence pattern and days if turning off recurring
      ...(checked ? {} : { recurrencePattern: 'weekly', recurrenceDays: ['monday'] })
    });
  };

  const handleRecurrencePatternChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    setCurrentActivity({ 
      ...currentActivity, 
      recurrencePattern: value as 'daily' | 'weekly' | 'monthly',
      // Reset days when pattern changes
      recurrenceDays: value === 'weekly' ? ['monday'] : []
    });
  };

  const handleRecurrenceDaysChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    
    // For checkbox, toggle the selection
    const newDays = [...currentActivity.recurrenceDays];
    const index = newDays.indexOf(value);
    
    if (index === -1) {
      newDays.push(value);
    } else {
      newDays.splice(index, 1);
    }
    
    setCurrentActivity({ ...currentActivity, recurrenceDays: newDays });
  };

  const handleAddActivity = () => {
    const newActivity: Activity = {
      ...currentActivity,
      id: Date.now().toString() // Simple ID generation for now
    };

    setActivities([...activities, newActivity]);
    setSnackbar({ open: true, message: 'Activity added successfully!', severity: 'success' });
    handleDialogClose();
  };

  const handleUpdateActivity = () => {
    setActivities(activities.map(activity => 
      activity.id === currentActivity.id ? currentActivity : activity
    ));
    setSnackbar({ open: true, message: 'Activity updated successfully!', severity: 'success' });
    handleDialogClose();
  };

  const handleDeleteActivity = (id: string) => {
    setActivities(activities.filter(activity => activity.id !== id));
    setSnackbar({ open: true, message: 'Activity removed successfully!', severity: 'success' });
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  // Format recurrence for display
  const formatRecurrence = (activity: Activity) => {
    if (!activity.recurring) return 'One-time';
    
    if (activity.recurrencePattern === 'daily') {
      return 'Daily';
    } else if (activity.recurrencePattern === 'weekly') {
      const days = activity.recurrenceDays.map(day => 
        day.charAt(0).toUpperCase() + day.slice(1).substring(0, 2)
      ).join(', ');
      return `Weekly on ${days}`;
    } else {
      return 'Monthly';
    }
  };

  // Get the list of children for an activity
  const getActivityChildren = (activity: Activity) => {
    return children.filter(child => activity.children.includes(child.id));
  };

  // Filter activities by child if needed
  const filteredActivities = filter === 'all' 
    ? activities 
    : activities.filter(activity => activity.children.includes(filter));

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
                value={filter}
                onChange={(e) => setFilter(e.target.value as string)}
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
                  {filter === 'all' ? 'All Children' : children.find(c => c.id === filter)?.name || 'Filter'}
                </Button>
                <Menu
                  anchorEl={filterAnchorEl}
                  open={openFilterMenu}
                  onClose={handleFilterClose}
                  PaperProps={{
                    style: {
                      width: '200px',
                    },
                  }}
                >
                  <MenuItem
                    selected={filter === 'all'}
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
                      selected={filter === child.id}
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
                borderLeft: `6px solid ${activity.colorCode}`,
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
                    {activity.children.map(childId => {
                      const child = children.find(c => c.id === childId);
                      return child ? (
                        <Chip 
                          key={childId}
                          label={child.name}
                          size={isMobile ? "small" : "medium"}
                          sx={{ 
                            bgcolor: child.colorCode, 
                            color: 'white',
                            fontSize: { xs: '0.75rem', sm: '0.85rem' }
                          }}
                        />
                      ) : null;
                    })}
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
                        {formatDateForDisplay(activity.startDate)}
                        {activity.endDate && ` to ${formatDateForDisplay(activity.endDate)}`}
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
                        {activity.recurring && (
                          <>
                            {' • '}
                            {activity.recurrencePattern === 'daily' ? 'Daily' : 
                             activity.recurrencePattern === 'weekly' ? 
                              `Weekly (${activity.recurrenceDays.map(day => day.charAt(0).toUpperCase() + day.slice(1, 3)).join(', ')})` : 
                              'Monthly'}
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
                    //onClick={() => handleDeleteActivity(activity.id)}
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
                  value={currentActivity.children}
                  onChange={handleSelectChange}
                  renderValue={(selected) => (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {selected.map((childId) => {
                        const child = children.find(c => c.id === childId);
                        return child ? (
                          <Chip 
                            key={child.id} 
                            label={child.name} 
                            size="small"
                            sx={{ 
                              backgroundColor: child.colorCode,
                              color: 'white',
                              fontWeight: 'medium'
                            }}
                          />
                        ) : null;
                      })}
                    </Box>
                  )}
                  label="Assign Children"
                >
                  {children.map((child) => (
                    <MenuItem key={child.id} value={child.id}>
                      <Checkbox checked={currentActivity.children.indexOf(child.id) > -1} />
                      <Box sx={{ 
                        width: 12, 
                        height: 12, 
                        borderRadius: '50%', 
                        bgcolor: child.colorCode,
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
                                checked={currentActivity.recurrenceDays.includes(day.value)}
                                onChange={handleRecurrenceDaysChange}
                                name="recurrenceDays"
                                value={day.value}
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
            disabled={!currentActivity.title || currentActivity.children.length === 0}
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
    </Box>
  );
};

export default Activities; 