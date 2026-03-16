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
  ToggleButtonGroup,
  ToggleButton,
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
        setSnackbar({ open: true, message: t('tasks.failedToLoad'), severity: 'error' });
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
      setSnackbar({ open: true, message: t('tasks.taskTitle') + ' ' + t('common.required'), severity: 'error' });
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
        setSnackbar({ open: true, message: t('tasks.taskUpdated'), severity: 'success' });
      } else {
        await createTask(taskData, user.uid);
        setSnackbar({ open: true, message: t('tasks.taskCreated'), severity: 'success' });
      }

      // Explicit refresh — don't rely solely on real-time subscription
      const refreshed = await getTasks(user.uid);
      setTasks(refreshed);

      handleCloseDialog();
    } catch (error) {
      console.error('Error saving task:', error);
      const msg = error instanceof Error ? error.message : (error as { message?: string })?.message || t('tasks.failedToSave');
      setSnackbar({ open: true, message: msg, severity: 'error' });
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
      setSnackbar({ open: true, message: t('tasks.failedToUpdate'), severity: 'error' });
    }
  };

  const handleDeleteTask = async () => {
    if (!taskToDelete) return;

    try {
      setLoading(true);
      await deleteTask(taskToDelete);
      setSnackbar({ open: true, message: t('tasks.taskDeleted'), severity: 'success' });
      setDeleteDialogOpen(false);
      setTaskToDelete(null);
    } catch (error) {
      console.error('Error deleting task:', error);
      setSnackbar({ open: true, message: t('tasks.failedToDelete'), severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const getChildName = (childId: string) => {
    const child = children.find(c => c.id === childId);
    return child?.name || t('common.unknown');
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
    <Box sx={{ p: 0, maxWidth: '1200px', mx: 'auto', minHeight: '100vh' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
        <Typography
          variant="h6"
          sx={{
            fontWeight: 800,
            fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
            background: isDarkMode
              ? 'linear-gradient(135deg, #ffffff 0%, #e0e0e0 50%, #ffffff 100%)'
              : 'linear-gradient(135deg, #06B6D4 0%, #3B82F6 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            letterSpacing: '-0.02em',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <CheckCircleIcon sx={{ mr: 0.75, fontSize: '1.1em', WebkitTextFillColor: isDarkMode ? '#e0e0e0' : '#06B6D4' }} />
          {t('tasks.title')}
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDialog()}
          sx={{ borderRadius: 2 }}
        >
          {t('tasks.addTask')}
        </Button>
      </Box>

      <Box sx={{ mb: 1.5 }}>
        <ToggleButtonGroup
          value={activeTab}
          exclusive
          onChange={(_, v) => v !== null && setActiveTab(v)}
          sx={{
            backgroundColor: isDarkMode ? 'rgba(102,126,234,0.15)' : 'rgba(102,126,234,0.08)',
            borderRadius: '12px',
            padding: '4px',
            '& .MuiToggleButton-root': {
              borderRadius: '8px !important',
              fontWeight: 600,
              textTransform: 'none',
              px: 2,
              py: 0.75,
              border: 'none',
              color: 'text.secondary',
              '&.Mui-selected': {
                backgroundColor: theme.palette.background.paper,
                color: 'primary.main',
                boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                '&:hover': {
                  backgroundColor: theme.palette.background.paper,
                }
              }
            }
          }}
        >
          <ToggleButton value={0}>{`${t('tasks.all')} (${tasks.length})`}</ToggleButton>
          <ToggleButton value={1}>{`${t('tasks.pending')} (${tasks.filter(t => !t.isCompleted).length})`}</ToggleButton>
          <ToggleButton value={2}>{`${t('tasks.completed')} (${tasks.filter(t => t.isCompleted).length})`}</ToggleButton>
        </ToggleButtonGroup>
      </Box>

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
                      {isOverdue(task.dueDate) && ` (${t('tasks.overdue')})`}
                    </Typography>
                  </Box>
                )}
              </CardContent>

              <CardActions sx={{ justifyContent: 'flex-end' }}>
                <Tooltip title={t('common.edit')}>
                  <IconButton size="small" onClick={() => handleOpenDialog(task)}>
                    <EditIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title={t('common.delete')}>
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
            {activeTab === 1 ? t('tasks.noPendingTasks') : activeTab === 2 ? t('tasks.noCompletedTasks') : t('tasks.noTasks')}
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleOpenDialog()}
            sx={{ mt: 2 }}
          >
            {t('tasks.addFirstTask')}
          </Button>
        </Paper>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>{currentTask.id ? t('tasks.editTask') : t('tasks.addTask')}</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label={t('tasks.taskTitle')}
            value={currentTask.title}
            onChange={(e) => setCurrentTask({ ...currentTask, title: e.target.value })}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            label={t('tasks.description')}
            value={currentTask.description || ''}
            onChange={(e) => setCurrentTask({ ...currentTask, description: e.target.value })}
            margin="normal"
            multiline
            rows={3}
          />

          <Box sx={{ mt: 2 }}>
            <Typography variant="body2" sx={{ mb: 0.5, color: 'text.secondary' }}>{t('tasks.priority')}</Typography>
            <ToggleButtonGroup
              exclusive
              fullWidth
              size="small"
              value={currentTask.priority || 'medium'}
              onChange={(_, v) => v && setCurrentTask({ ...currentTask, priority: v })}
            >
              <ToggleButton
                value="low"
                sx={{
                  '&.Mui-selected': {
                    bgcolor: alpha('#4CAF50', 0.15),
                    borderColor: '#4CAF50 !important',
                    color: '#4CAF50',
                    '&:hover': { bgcolor: alpha('#4CAF50', 0.2) }
                  }
                }}
              >
                {t('tasks.priorityLow')}
              </ToggleButton>
              <ToggleButton
                value="medium"
                sx={{
                  '&.Mui-selected': {
                    bgcolor: alpha('#FF9800', 0.15),
                    borderColor: '#FF9800 !important',
                    color: '#FF9800',
                    '&:hover': { bgcolor: alpha('#FF9800', 0.2) }
                  }
                }}
              >
                {t('tasks.priorityMedium')}
              </ToggleButton>
              <ToggleButton
                value="high"
                sx={{
                  '&.Mui-selected': {
                    bgcolor: alpha('#F44336', 0.15),
                    borderColor: '#F44336 !important',
                    color: '#F44336',
                    '&:hover': { bgcolor: alpha('#F44336', 0.2) }
                  }
                }}
              >
                {t('tasks.priorityHigh')}
              </ToggleButton>
            </ToggleButtonGroup>
          </Box>

          <Box sx={{ mt: 2 }}>
            <Typography variant="body2" sx={{ mb: 0.5, color: 'text.secondary' }}>{t('tasks.assignTo')}</Typography>
            <ToggleButtonGroup
              exclusive
              fullWidth
              size="small"
              value={currentTask.assignedToType || 'family'}
              onChange={(_, v) => {
                if (!v) return;
                setCurrentTask({
                  ...currentTask,
                  assignedToType: v,
                  assignedTo: v === 'family' ? '' : currentTask.assignedTo
                });
              }}
            >
              <ToggleButton value="family">{t('tasks.familyAll')}</ToggleButton>
              <ToggleButton value="parent">{t('tasks.meParent')}</ToggleButton>
              <ToggleButton value="child">{t('tasks.specificChild')}</ToggleButton>
            </ToggleButtonGroup>
          </Box>

          {currentTask.assignedToType === 'child' && (
            <FormControl fullWidth margin="normal">
              <InputLabel>{t('children.name')}</InputLabel>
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
            label={t('tasks.dueDate')}
            type="date"
            value={currentTask.dueDate || ''}
            onChange={(e) => setCurrentTask({ ...currentTask, dueDate: e.target.value })}
            margin="normal"
            InputLabelProps={{ shrink: true }}
          />
          <TextField
            fullWidth
            label={t('tasks.category')}
            value={currentTask.category || ''}
            onChange={(e) => setCurrentTask({ ...currentTask, category: e.target.value })}
            margin="normal"
            placeholder={t('tasks.categoryPlaceholder')}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>{t('children.cancel')}</Button>
          <Button onClick={handleSaveTask} variant="contained" disabled={loading}>
            {currentTask.id ? t('common.update') : t('common.create')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>{t('tasks.confirmDelete')}</DialogTitle>
        <DialogContent>
          <Typography>{t('tasks.confirmDeleteMessage')}</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>{t('children.cancel')}</Button>
          <Button onClick={handleDeleteTask} color="error" variant="contained" disabled={loading}>
            {t('children.delete')}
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
