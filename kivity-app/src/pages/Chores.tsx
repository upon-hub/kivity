import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Container,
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
  People as PeopleIcon,
  Lock as LockIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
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
import { hasFamilyPlusAccess } from '../utils/tierUtils';

const Chores: React.FC = () => {
  const { user, userProfile } = useAuth();
  const navigate = useNavigate();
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
    points: 1,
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
        setSnackbar({ open: true, message: t('chores.failedToLoad'), severity: 'error' });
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
        points: 1,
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
      points: 1,
      isCompleted: false
    });
  };

  const handleSaveChore = async () => {
    if (!user || !currentChore.title) {
      setSnackbar({ open: true, message: t('chores.choreTitle') + ' ' + t('common.required'), severity: 'error' });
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
        points: currentChore.points ?? 1,
        colorCode: currentChore.colorCode || '#06B6D4'
      };

      if (currentChore.id) {
        await updateChore(currentChore.id, choreData);
        setSnackbar({ open: true, message: t('chores.choreUpdated'), severity: 'success' });
      } else {
        await createChore(choreData, user.uid);
        setSnackbar({ open: true, message: t('chores.choreCreated'), severity: 'success' });
      }

      // Explicit refresh — don't rely solely on real-time subscription
      const refreshed = await getChores(user.uid);
      setChores(refreshed);

      handleCloseDialog();
    } catch (error) {
      console.error('Error saving chore:', error);
      const msg = error instanceof Error ? error.message : (error as { message?: string })?.message || t('chores.failedToSave');
      setSnackbar({ open: true, message: msg, severity: 'error' });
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
      setSnackbar({ open: true, message: t('chores.failedToSave'), severity: 'error' });
    }
  };

  const handleDeleteChore = async () => {
    if (!choreToDelete) return;

    try {
      setLoading(true);
      await deleteChore(choreToDelete);
      setSnackbar({ open: true, message: t('chores.choreDeleted'), severity: 'success' });
      setDeleteDialogOpen(false);
      setChoreToDelete(null);
    } catch (error) {
      console.error('Error deleting chore:', error);
      setSnackbar({ open: true, message: t('chores.failedToDelete'), severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const getChildName = (childId: string) => {
    const child = children.find(c => c.id === childId);
    return child?.name || t('common.unknown');
  };

  if (!hasFamilyPlusAccess(userProfile?.tier, userProfile?.isPremium)) {
    return (
      <Container maxWidth="lg" sx={{ py: 6, textAlign: 'center' }}>
        <LockIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
        <Typography variant="h5" gutterBottom>Family+ Feature</Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Chores is available on the Family+ plan. Upgrade to get Chores, Messages, Grocery and all Family features.
        </Typography>
        <Button variant="contained" size="large" onClick={() => navigate('/premium-upgrade')}>
          View Plans
        </Button>
      </Container>
    );
  }

  if (loading && chores.length === 0) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 0, maxWidth: '1200px', mx: 'auto', minHeight: '100vh', color: isDarkMode ? '#EAEAEA' : '#333333' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
        <Typography
          variant="h6"
          sx={{
            fontWeight: 700,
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
          <AssignmentIcon sx={{ mr: 0.75, fontSize: '1.1em', WebkitTextFillColor: isDarkMode ? '#e0e0e0' : '#06B6D4' }} />
          {t('chores.title')}
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDialog()}
          sx={{ borderRadius: 2 }}
        >
          {t('chores.addChore')}
        </Button>
      </Box>

      <Paper sx={{ mb: 3, borderRadius: 2 }}>
        <Tabs
          value={activeTab}
          onChange={(_, newValue) => setActiveTab(newValue)}
          indicatorColor="primary"
          textColor="primary"
          sx={{ '& .MuiTabs-indicator': { height: 3, borderRadius: '3px 3px 0 0' } }}
        >
          <Tab label={`${t('chores.all')} (${chores.length})`} />
          <Tab label={`${t('chores.pending')} (${chores.filter(c => !c.isCompleted).length})`} />
          <Tab label={`${t('chores.completed')} (${chores.filter(c => c.isCompleted).length})`} />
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
                  {(chore.points || 0) > 0 && (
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
                <Tooltip title={t('common.edit')}>
                  <IconButton size="small" onClick={() => handleOpenDialog(chore)}>
                    <EditIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title={t('common.delete')}>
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
            {activeTab === 1 ? t('chores.noPendingChores') : activeTab === 2 ? t('chores.noCompletedChores') : t('chores.noChores')}
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleOpenDialog()}
            sx={{ mt: 2 }}
          >
            {t('chores.addFirstChore')}
          </Button>
        </Paper>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>{currentChore.id ? t('chores.editChore') : t('chores.addChore')}</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label={t('chores.choreTitle')}
            value={currentChore.title}
            onChange={(e) => setCurrentChore({ ...currentChore, title: e.target.value })}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            label={t('chores.description')}
            value={currentChore.description || ''}
            onChange={(e) => setCurrentChore({ ...currentChore, description: e.target.value })}
            margin="normal"
            multiline
            rows={3}
          />
          <FormControl fullWidth margin="normal">
            <InputLabel>{t('chores.frequency')}</InputLabel>
            <Select
              value={currentChore.frequency || 'weekly'}
              onChange={(e) => setCurrentChore({ ...currentChore, frequency: e.target.value as Chore['frequency'] })}
            >
              <MenuItem value="daily">{t('chores.daily')}</MenuItem>
              <MenuItem value="weekly">{t('chores.weekly')}</MenuItem>
              <MenuItem value="monthly">{t('chores.monthly')}</MenuItem>
              <MenuItem value="one-time">{t('chores.oneTime')}</MenuItem>
            </Select>
          </FormControl>
          {currentChore.frequency === 'weekly' && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>{t('chores.daysOfWeek')}</Typography>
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
            <InputLabel>{t('chores.assignTo')}</InputLabel>
            <Select
              value={currentChore.childId || ''}
              onChange={(e) => setCurrentChore({ ...currentChore, childId: e.target.value })}
            >
              <MenuItem value="">{t('chores.familyAll')}</MenuItem>
              {children.map(child => (
                <MenuItem key={child.id} value={child.id}>
                  {child.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            fullWidth
            label={t('chores.points')}
            type="number"
            value={currentChore.points || 0}
            onChange={(e) => setCurrentChore({ ...currentChore, points: parseInt(e.target.value) || 0 })}
            margin="normal"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>{t('children.cancel')}</Button>
          <Button onClick={handleSaveChore} variant="contained" disabled={loading}>
            {currentChore.id ? t('common.update') : t('common.create')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>{t('chores.confirmDelete')}</DialogTitle>
        <DialogContent>
          <Typography>{t('chores.confirmDeleteMessage')}</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>{t('children.cancel')}</Button>
          <Button onClick={handleDeleteChore} color="error" variant="contained" disabled={loading}>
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

export default Chores;
