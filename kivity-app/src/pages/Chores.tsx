import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  Grid,
  Card,
  CardContent,
  CardActions,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  FormControlLabel,
  Chip,
  Snackbar,
  Alert,
  useTheme,
  useMediaQuery,
  CircularProgress,
  Tabs,
  Tab,
  Avatar,
  Tooltip,
  alpha
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  CheckCircle as CheckCircleIcon,
  RadioButtonUnchecked as UncheckedIcon,
  Assignment as AssignmentIcon,
  People as PeopleIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { 
  createChore, 
  getChores, 
  updateChore, 
  deleteChore, 
  completeChore, 
  uncompleteChore,
  subscribeToChores
} from '../services/choreService';
import { getAllAccessibleChildProfiles } from '../services/childProfileService';
import { Chore, CreateChoreData } from '../types/chore';
import { Child } from '../types/child';

const Chores: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isDarkMode = theme.palette.mode === 'dark';

  const [chores, setChores] = useState<Chore[]>([]);
  const [children, setChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(0); // 0: All, 1: Pending, 2: Completed
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [choreToDelete, setChoreToDelete] = useState<string | null>(null);
  const [currentChore, setCurrentChore] = useState<Partial<Chore>>({
    title: '',
    description: '',
    frequency: 'weekly',
    dayOfWeek: [],
    points: 0,
    isCompleted: false
  });
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });

  const weekDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

  useEffect(() => {
    if (!user) return;

    const loadData = async () => {
      try {
        setLoading(true);
        const [choresData, childrenData] = await Promise.all([
          getChores(user.uid),
          getAllAccessibleChildProfiles(user.uid)
        ]);
        setChores(choresData);
        setChildren(childrenData);
      } catch (error) {
        console.error('Error loading data:', error);
        setSnackbar({ open: true, message: 'Failed to load chores', severity: 'error' });
      } finally {
        setLoading(false);
      }
    };

    loadData();

    // Subscribe to real-time updates
    const unsubscribe = subscribeToChores(user.uid, (updatedChores) => {
      setChores(updatedChores);
    });

    return () => unsubscribe();
  }, [user]);

  const filteredChores = useMemo(() => {
    if (activeTab === 1) return chores.filter(c => !c.isCompleted);
    if (activeTab === 2) return chores.filter(c => c.isCompleted);
    return chores;
  }, [chores, activeTab]);

  const handleOpenDialog = (chore?: Chore) => {
    if (chore) {
      setCurrentChore(chore);
    } else {
      setCurrentChore({
        title: '',
        description: '',
        frequency: 'weekly',
        dayOfWeek: [],
        points: 0,
        isCompleted: false
      });
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setCurrentChore({
      title: '',
      description: '',
      frequency: 'weekly',
      dayOfWeek: [],
      points: 0,
      isCompleted: false
    });
  };

  const handleSaveChore = async () => {
    if (!user || !currentChore.title) {
      setSnackbar({ open: true, message: 'Please enter a chore title', severity: 'error' });
      return;
    }

    try {
      setLoading(true);
      const choreData: CreateChoreData = {
        title: currentChore.title,
        description: currentChore.description || '',
        childId: currentChore.childId || '',
        children: currentChore.children || [],
        frequency: currentChore.frequency || 'weekly',
        dayOfWeek: currentChore.dayOfWeek || [],
        points: currentChore.points || 0,
        colorCode: currentChore.colorCode || '#06B6D4'
      };

      if (currentChore.id) {
        await updateChore(currentChore.id, choreData);
        setSnackbar({ open: true, message: 'Chore updated successfully', severity: 'success' });
      } else {
        await createChore(choreData, user.uid);
        setSnackbar({ open: true, message: 'Chore created successfully', severity: 'success' });
      }

      handleCloseDialog();
    } catch (error) {
      console.error('Error saving chore:', error);
      setSnackbar({ open: true, message: 'Failed to save chore', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleComplete = async (chore: Chore) => {
    if (!user) return;

    try {
      if (chore.isCompleted) {
        await uncompleteChore(chore.id || '');
      } else {
        await completeChore(chore.id || '', user.uid);
      }
    } catch (error) {
      console.error('Error toggling chore completion:', error);
      setSnackbar({ open: true, message: 'Failed to update chore', severity: 'error' });
    }
  };

  const handleDeleteChore = async () => {
    if (!choreToDelete) return;

    try {
      setLoading(true);
      await deleteChore(choreToDelete);
      setSnackbar({ open: true, message: 'Chore deleted successfully', severity: 'success' });
      setDeleteDialogOpen(false);
      setChoreToDelete(null);
    } catch (error) {
      console.error('Error deleting chore:', error);
      setSnackbar({ open: true, message: 'Failed to delete chore', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const getChildName = (childId: string) => {
    const child = children.find(c => c.id === childId);
    return child?.name || 'Unknown';
  };

  if (loading && chores.length === 0) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: isMobile ? 2 : 3, bgcolor: isDarkMode ? '#121212' : '#f5f5f5', minHeight: '100vh' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          Chore Chart
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDialog()}
          sx={{ borderRadius: 2 }}
        >
          Add Chore
        </Button>
      </Box>

      <Paper sx={{ mb: 3, borderRadius: 2 }}>
        <Tabs value={activeTab} onChange={(_, newValue) => setActiveTab(newValue)}>
          <Tab label={`All (${chores.length})`} />
          <Tab label={`Pending (${chores.filter(c => !c.isCompleted).length})`} />
          <Tab label={`Completed (${chores.filter(c => c.isCompleted).length})`} />
        </Tabs>
      </Paper>

      <Grid container spacing={2}>
        {filteredChores.map((chore) => (
          <Grid item xs={12} sm={6} md={4} key={chore.id}>
            <Card
              sx={{
                border: `2px solid ${chore.isCompleted ? alpha('#10B981', 0.3) : alpha(chore.colorCode || '#06B6D4', 0.3)}`,
                bgcolor: chore.isCompleted ? alpha('#10B981', 0.05) : 'background.paper',
                transition: 'all 0.2s ease',
                '&:hover': {
                  transform: 'translateY(-2px)',
                  boxShadow: 4
                }
              }}
            >
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mb: 2 }}>
                  <IconButton
                    size="small"
                    onClick={() => handleToggleComplete(chore)}
                    sx={{ mt: -1, ml: -1 }}
                  >
                    {chore.isCompleted ? (
                      <CheckCircleIcon sx={{ color: '#10B981', fontSize: 28 }} />
                    ) : (
                      <UncheckedIcon sx={{ color: 'text.secondary', fontSize: 28 }} />
                    )}
                  </IconButton>
                  <Box sx={{ flex: 1 }}>
                    <Typography
                      variant="h6"
                      sx={{
                        textDecoration: chore.isCompleted ? 'line-through' : 'none',
                        opacity: chore.isCompleted ? 0.6 : 1,
                        fontWeight: 600
                      }}
                    >
                      {chore.title}
                    </Typography>
                    {chore.description && (
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        {chore.description}
                      </Typography>
                    )}
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                  {chore.childId && (
                    <Chip
                      icon={<PeopleIcon sx={{ fontSize: 16 }} />}
                      label={getChildName(chore.childId)}
                      size="small"
                      sx={{ bgcolor: alpha(chore.colorCode || '#06B6D4', 0.1) }}
                    />
                  )}
                  <Chip
                    label={chore.frequency}
                    size="small"
                    variant="outlined"
                  />
                  {chore.points > 0 && (
                    <Chip
                      label={`${chore.points} pts`}
                      size="small"
                      sx={{ bgcolor: alpha('#F59E0B', 0.1), color: '#F59E0B' }}
                    />
                  )}
                </Box>

                {chore.dayOfWeek && chore.dayOfWeek.length > 0 && (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {weekDays.map(day => (
                      <Chip
                        key={day}
                        label={day.slice(0, 3)}
                        size="small"
                        sx={{
                          bgcolor: chore.dayOfWeek?.includes(day) 
                            ? alpha(chore.colorCode || '#06B6D4', 0.2)
                            : 'transparent',
                          fontSize: '0.7rem',
                          height: 20
                        }}
                      />
                    ))}
                  </Box>
                )}
              </CardContent>

              <CardActions sx={{ justifyContent: 'flex-end' }}>
                <Tooltip title="Edit">
                  <IconButton size="small" onClick={() => handleOpenDialog(chore)}>
                    <EditIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete">
                  <IconButton
                    size="small"
                    onClick={() => {
                      setChoreToDelete(chore.id || '');
                      setDeleteDialogOpen(true);
                    }}
                    sx={{ color: 'error.main' }}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>

      {filteredChores.length === 0 && (
        <Paper sx={{ p: 4, textAlign: 'center', mt: 4 }}>
          <AssignmentIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="text.secondary">
            {activeTab === 1 ? 'No pending chores' : activeTab === 2 ? 'No completed chores' : 'No chores yet'}
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleOpenDialog()}
            sx={{ mt: 2 }}
          >
            Add Your First Chore
          </Button>
        </Paper>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>{currentChore.id ? 'Edit Chore' : 'Add Chore'}</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Chore Title"
            value={currentChore.title}
            onChange={(e) => setCurrentChore({ ...currentChore, title: e.target.value })}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            label="Description"
            value={currentChore.description || ''}
            onChange={(e) => setCurrentChore({ ...currentChore, description: e.target.value })}
            margin="normal"
            multiline
            rows={3}
          />
          <FormControl fullWidth margin="normal">
            <InputLabel>Frequency</InputLabel>
            <Select
              value={currentChore.frequency || 'weekly'}
              onChange={(e) => setCurrentChore({ ...currentChore, frequency: e.target.value as any })}
            >
              <MenuItem value="daily">Daily</MenuItem>
              <MenuItem value="weekly">Weekly</MenuItem>
              <MenuItem value="monthly">Monthly</MenuItem>
              <MenuItem value="one-time">One-Time</MenuItem>
            </Select>
          </FormControl>
          {currentChore.frequency === 'weekly' && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Days of Week</Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {weekDays.map(day => (
                  <FormControlLabel
                    key={day}
                    control={
                      <Checkbox
                        checked={currentChore.dayOfWeek?.includes(day) || false}
                        onChange={(e) => {
                          const days = currentChore.dayOfWeek || [];
                          if (e.target.checked) {
                            setCurrentChore({ ...currentChore, dayOfWeek: [...days, day] });
                          } else {
                            setCurrentChore({ ...currentChore, dayOfWeek: days.filter(d => d !== day) });
                          }
                        }}
                      />
                    }
                    label={day.charAt(0).toUpperCase() + day.slice(1)}
                  />
                ))}
              </Box>
            </Box>
          )}
          <FormControl fullWidth margin="normal">
            <InputLabel>Assign To</InputLabel>
            <Select
              value={currentChore.childId || ''}
              onChange={(e) => setCurrentChore({ ...currentChore, childId: e.target.value })}
            >
              <MenuItem value="">Family (All)</MenuItem>
              {children.map(child => (
                <MenuItem key={child.id} value={child.id}>
                  {child.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            fullWidth
            label="Points (Optional)"
            type="number"
            value={currentChore.points || 0}
            onChange={(e) => setCurrentChore({ ...currentChore, points: parseInt(e.target.value) || 0 })}
            margin="normal"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button onClick={handleSaveChore} variant="contained" disabled={loading}>
            {currentChore.id ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Delete Chore?</DialogTitle>
        <DialogContent>
          <Typography>Are you sure you want to delete this chore? This action cannot be undone.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleDeleteChore} color="error" variant="contained" disabled={loading}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert severity={snackbar.severity}>{snackbar.message}</Alert>
      </Snackbar>
    </Box>
  );
};

export default Chores;
