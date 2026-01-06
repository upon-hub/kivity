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
  Chip,
  Snackbar,
  Alert,
  useTheme,
  useMediaQuery,
  CircularProgress,
  Tabs,
  Tab,
  Tooltip,
  alpha,
  Checkbox
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  CheckCircle as CheckCircleIcon,
  RadioButtonUnchecked as UncheckedIcon,
  Assignment as AssignmentIcon,
  PriorityHigh as PriorityHighIcon,
  Schedule as ScheduleIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { 
  createTask, 
  getTasks, 
  updateTask, 
  deleteTask, 
  completeTask, 
  uncompleteTask,
  subscribeToTasks
} from '../services/taskService';
import { getAllAccessibleChildProfiles } from '../services/childProfileService';
import { Task, CreateTaskData } from '../types/task';
import { Child } from '../types/child';
import { format } from 'date-fns';

const Tasks: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isDarkMode = theme.palette.mode === 'dark';

  const [tasks, setTasks] = useState<Task[]>([]);
  const [children, setChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(0); // 0: All, 1: Pending, 2: Completed
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<string | null>(null);
  const [currentTask, setCurrentTask] = useState<Partial<Task>>({
    title: '',
    description: '',
    priority: 'medium',
    assignedToType: 'family',
    isCompleted: false
  });
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });

  useEffect(() => {
    if (!user) return;

    const loadData = async () => {
      try {
        setLoading(true);
        const [tasksData, childrenData] = await Promise.all([
          getTasks(user.uid),
          getAllAccessibleChildProfiles(user.uid)
        ]);
        setTasks(tasksData);
        setChildren(childrenData);
      } catch (error) {
        console.error('Error loading data:', error);
        setSnackbar({ open: true, message: 'Failed to load tasks', severity: 'error' });
      } finally {
        setLoading(false);
      }
    };

    loadData();

    // Subscribe to real-time updates
    const unsubscribe = subscribeToTasks(user.uid, (updatedTasks) => {
      setTasks(updatedTasks);
    });

    return () => unsubscribe();
  }, [user]);

  const filteredTasks = useMemo(() => {
    if (activeTab === 1) return tasks.filter(t => !t.isCompleted);
    if (activeTab === 2) return tasks.filter(t => t.isCompleted);
    return tasks;
  }, [tasks, activeTab]);

  const priorityColors = {
    high: '#F44336',
    medium: '#FF9800',
    low: '#4CAF50'
  };

  const handleOpenDialog = (task?: Task) => {
    if (task) {
      setCurrentTask(task);
    } else {
      setCurrentTask({
        title: '',
        description: '',
        priority: 'medium',
        assignedToType: 'family',
        isCompleted: false
      });
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setCurrentTask({
      title: '',
      description: '',
      priority: 'medium',
      assignedToType: 'family',
      isCompleted: false
    });
  };

  const handleSaveTask = async () => {
    if (!user || !currentTask.title) {
      setSnackbar({ open: true, message: 'Please enter a task title', severity: 'error' });
      return;
    }

    try {
      setLoading(true);
      const taskData: CreateTaskData = {
        title: currentTask.title,
        description: currentTask.description || '',
        assignedTo: currentTask.assignedTo || '',
        assignedToType: currentTask.assignedToType || 'family',
        priority: currentTask.priority || 'medium',
        dueDate: currentTask.dueDate || '',
        category: currentTask.category || ''
      };

      if (currentTask.id) {
        await updateTask(currentTask.id, taskData);
        setSnackbar({ open: true, message: 'Task updated successfully', severity: 'success' });
      } else {
        await createTask(taskData, user.uid);
        setSnackbar({ open: true, message: 'Task created successfully', severity: 'success' });
      }

      handleCloseDialog();
    } catch (error) {
      console.error('Error saving task:', error);
      setSnackbar({ open: true, message: 'Failed to save task', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleComplete = async (task: Task) => {
    if (!user) return;

    try {
      if (task.isCompleted) {
        await uncompleteTask(task.id || '');
      } else {
        await completeTask(task.id || '', user.uid);
      }
    } catch (error) {
      console.error('Error toggling task completion:', error);
      setSnackbar({ open: true, message: 'Failed to update task', severity: 'error' });
    }
  };

  const handleDeleteTask = async () => {
    if (!taskToDelete) return;

    try {
      setLoading(true);
      await deleteTask(taskToDelete);
      setSnackbar({ open: true, message: 'Task deleted successfully', severity: 'success' });
      setDeleteDialogOpen(false);
      setTaskToDelete(null);
    } catch (error) {
      console.error('Error deleting task:', error);
      setSnackbar({ open: true, message: 'Failed to delete task', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const getChildName = (childId: string) => {
    const child = children.find(c => c.id === childId);
    return child?.name || 'Unknown';
  };

  const isOverdue = (dueDate: string) => {
    if (!dueDate) return false;
    return new Date(dueDate) < new Date() && !tasks.find(t => t.dueDate === dueDate)?.isCompleted;
  };

  if (loading && tasks.length === 0) {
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
          To-Do Lists
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDialog()}
          sx={{ borderRadius: 2 }}
        >
          Add Task
        </Button>
      </Box>

      <Paper sx={{ mb: 3, borderRadius: 2 }}>
        <Tabs value={activeTab} onChange={(_, newValue) => setActiveTab(newValue)}>
          <Tab label={`All (${tasks.length})`} />
          <Tab label={`Pending (${tasks.filter(t => !t.isCompleted).length})`} />
          <Tab label={`Completed (${tasks.filter(t => t.isCompleted).length})`} />
        </Tabs>
      </Paper>

      <Grid container spacing={2}>
        {filteredTasks.map((task) => (
          <Grid item xs={12} sm={6} md={4} key={task.id}>
            <Card
              sx={{
                border: `2px solid ${task.isCompleted 
                  ? alpha('#10B981', 0.3) 
                  : isOverdue(task.dueDate || '')
                    ? alpha('#F44336', 0.5)
                    : alpha(priorityColors[task.priority], 0.3)}`,
                bgcolor: task.isCompleted ? alpha('#10B981', 0.05) : 'background.paper',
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
                    onClick={() => handleToggleComplete(task)}
                    sx={{ mt: -1, ml: -1 }}
                  >
                    {task.isCompleted ? (
                      <CheckCircleIcon sx={{ color: '#10B981', fontSize: 28 }} />
                    ) : (
                      <UncheckedIcon sx={{ color: 'text.secondary', fontSize: 28 }} />
                    )}
                  </IconButton>
                  <Box sx={{ flex: 1 }}>
                    <Typography
                      variant="h6"
                      sx={{
                        textDecoration: task.isCompleted ? 'line-through' : 'none',
                        opacity: task.isCompleted ? 0.6 : 1,
                        fontWeight: 600
                      }}
                    >
                      {task.title}
                    </Typography>
                    {task.description && (
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        {task.description}
                      </Typography>
                    )}
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                  <Chip
                    icon={<PriorityHighIcon sx={{ fontSize: 16 }} />}
                    label={task.priority}
                    size="small"
                    sx={{
                      bgcolor: alpha(priorityColors[task.priority], 0.1),
                      color: priorityColors[task.priority],
                      fontWeight: 600
                    }}
                  />
                  {task.assignedToType === 'child' && task.assignedTo && (
                    <Chip
                      label={getChildName(task.assignedTo)}
                      size="small"
                      variant="outlined"
                    />
                  )}
                  {task.category && (
                    <Chip
                      label={task.category}
                      size="small"
                      variant="outlined"
                    />
                  )}
                </Box>

                {task.dueDate && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 1 }}>
                    <ScheduleIcon sx={{ fontSize: 16, color: isOverdue(task.dueDate) ? '#F44336' : 'text.secondary' }} />
                    <Typography
                      variant="body2"
                      sx={{
                        color: isOverdue(task.dueDate) ? '#F44336' : 'text.secondary',
                        fontWeight: isOverdue(task.dueDate) ? 600 : 400
                      }}
                    >
                      {format(new Date(task.dueDate), 'MMM d, yyyy')}
                      {isOverdue(task.dueDate) && ' (Overdue)'}
                    </Typography>
                  </Box>
                )}
              </CardContent>

              <CardActions sx={{ justifyContent: 'flex-end' }}>
                <Tooltip title="Edit">
                  <IconButton size="small" onClick={() => handleOpenDialog(task)}>
                    <EditIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete">
                  <IconButton
                    size="small"
                    onClick={() => {
                      setTaskToDelete(task.id || '');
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

      {filteredTasks.length === 0 && (
        <Paper sx={{ p: 4, textAlign: 'center', mt: 4 }}>
          <AssignmentIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="text.secondary">
            {activeTab === 1 ? 'No pending tasks' : activeTab === 2 ? 'No completed tasks' : 'No tasks yet'}
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleOpenDialog()}
            sx={{ mt: 2 }}
          >
            Add Your First Task
          </Button>
        </Paper>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>{currentTask.id ? 'Edit Task' : 'Add Task'}</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Task Title"
            value={currentTask.title}
            onChange={(e) => setCurrentTask({ ...currentTask, title: e.target.value })}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            label="Description"
            value={currentTask.description || ''}
            onChange={(e) => setCurrentTask({ ...currentTask, description: e.target.value })}
            margin="normal"
            multiline
            rows={3}
          />
          <FormControl fullWidth margin="normal">
            <InputLabel>Priority</InputLabel>
            <Select
              value={currentTask.priority || 'medium'}
              onChange={(e) => setCurrentTask({ ...currentTask, priority: e.target.value as any })}
            >
              <MenuItem value="low">Low</MenuItem>
              <MenuItem value="medium">Medium</MenuItem>
              <MenuItem value="high">High</MenuItem>
            </Select>
          </FormControl>
          <FormControl fullWidth margin="normal">
            <InputLabel>Assign To</InputLabel>
            <Select
              value={currentTask.assignedToType || 'family'}
              onChange={(e) => {
                const type = e.target.value as 'parent' | 'child' | 'family';
                setCurrentTask({ 
                  ...currentTask, 
                  assignedToType: type,
                  assignedTo: type === 'family' ? '' : currentTask.assignedTo
                });
              }}
            >
              <MenuItem value="family">Family (All)</MenuItem>
              <MenuItem value="parent">Me (Parent)</MenuItem>
              <MenuItem value="child">Specific Child</MenuItem>
            </Select>
          </FormControl>
          {currentTask.assignedToType === 'child' && (
            <FormControl fullWidth margin="normal">
              <InputLabel>Child</InputLabel>
              <Select
                value={currentTask.assignedTo || ''}
                onChange={(e) => setCurrentTask({ ...currentTask, assignedTo: e.target.value })}
              >
                {children.map(child => (
                  <MenuItem key={child.id} value={child.id}>
                    {child.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}
          <TextField
            fullWidth
            label="Due Date"
            type="date"
            value={currentTask.dueDate || ''}
            onChange={(e) => setCurrentTask({ ...currentTask, dueDate: e.target.value })}
            margin="normal"
            InputLabelProps={{ shrink: true }}
          />
          <TextField
            fullWidth
            label="Category (Optional)"
            value={currentTask.category || ''}
            onChange={(e) => setCurrentTask({ ...currentTask, category: e.target.value })}
            margin="normal"
            placeholder="e.g., Shopping, Appointments, School"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button onClick={handleSaveTask} variant="contained" disabled={loading}>
            {currentTask.id ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Delete Task?</DialogTitle>
        <DialogContent>
          <Typography>Are you sure you want to delete this task? This action cannot be undone.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleDeleteTask} color="error" variant="contained" disabled={loading}>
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

export default Tasks;
