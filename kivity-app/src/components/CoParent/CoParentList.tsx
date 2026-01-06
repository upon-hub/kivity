import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  List,
  ListItem,
  ListItemText,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
  Chip,
  Snackbar,
  Alert,
  useTheme,
  useMediaQuery,
  CircularProgress
} from '@mui/material';
import {
  Delete as DeleteIcon,
  Person as PersonIcon,
  Edit as EditIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import {
  getCoParents,
  removeCoParent,
  getSharedChildren,
  updateSharedChildren
} from '../../services/coParentService';
import { getChildProfiles } from '../../services/childProfileService';
import { UserProfile } from '../../types/user';
import { ChildProfile } from '../../types/child';
import { CoParent, CoParentEntry } from '../../types/coParent';
import { getUserProfile } from '../../services/userService';
import { doc, updateDoc, arrayRemove, arrayUnion, runTransaction, collection, query, where, getDocs, writeBatch, serverTimestamp } from '../../config/firebase';
import { db } from '../../config/firebase';
import { useLanguage } from '../../contexts/LanguageContext';

interface CoParentListProps {
  onCoParentUpdate?: () => void;
}

const CoParentList = React.memo<CoParentListProps>(({ onCoParentUpdate }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { user, refreshUserData } = useAuth();
  const { t } = useLanguage();
  const [coParents, setCoParents] = useState<CoParent[]>([]);
  const [children, setChildren] = useState<ChildProfile[]>([]);
  const [selectedCoParent, setSelectedCoParent] = useState<{
    userId: string;
    name: string;
  } | null>(null);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [selectedChildren, setSelectedChildren] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error' | 'warning' | 'info'
  });

  useEffect(() => {
    if (user) {
      fetchCoParents();
      fetchChildren();
    }
  }, [user]);

  const fetchCoParents = async () => {
    if (!user) return;
    try {
      setLoading(true);
      console.log('CoParentList: 正在获取共同父母列表...');
      const coParentsList = await getCoParents(user.uid);
      console.log('CoParentList: 获取到的共同父母列表:', coParentsList);
      
      // 确保每个coParent都有有效的sharedChildren数组
      const validatedCoParents = coParentsList.map((coParent: CoParent) => ({
        ...coParent,
        sharedChildren: Array.isArray(coParent.sharedChildren) ? coParent.sharedChildren : []
      }));
      
      console.log('CoParentList: 验证后的共同父母列表:', validatedCoParents);
      setCoParents(validatedCoParents || []);
      setLoading(false);
    } catch (error: any) {
      console.error('CoParentList: 获取共同父母列表时出错:', error);
      setSnackbar({
        open: true,
        message: t('coparent.list.errorLoading'),
        severity: 'error'
      });
      setLoading(false);
    }
  };

  const fetchChildren = async () => {
    if (!user) return;
    try {
      const childrenData = await getChildProfiles(user.uid);
      setChildren(childrenData);
    } catch (error: any) {
      console.error('Error fetching children:', error);
    }
  };

  const handleRefresh = async () => {
    await fetchCoParents();
    await fetchChildren();
  };

  const handleRemoveCoParent = async () => {
    if (!user || !selectedCoParent) return;
    
    setLoading(true);
    try {
      console.log('Removing co-parent:', selectedCoParent);
      await removeCoParent(user.uid, selectedCoParent.userId);


      setSnackbar({
        open: true,
        message: `${t('coparent.list.successRemoved')} ${selectedCoParent.name}`,
        severity: 'success'
      });
      
      // Refresh the list
      await fetchCoParents();
      
      // Notify parent component
      if (onCoParentUpdate) {
        onCoParentUpdate();
      }
      
      // Close the dialog
      setOpenDeleteDialog(false);
      setSelectedCoParent(null);
    } catch (error: any) {
      console.error('Error removing co-parent:', error);
      let errorMessage = t('coparent.list.errorRemoving');

      if (error.message) {
        errorMessage = error.message;
      }

      setSnackbar({
        open: true,
        message: errorMessage,
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEditSharedChildren = async () => {
    if (!user || !selectedCoParent) return;
    
    setLoading(true);
    try {
      await updateSharedChildren(user.uid, selectedCoParent.userId, selectedChildren);

      setSnackbar({
        open: true,
        message: t('coparent.list.successUpdated'),
        severity: 'success'
      });
      
      // Refresh the list
      await fetchCoParents();
      
      // Close the dialog
      setOpenEditDialog(false);
      setSelectedCoParent(null);
      setSelectedChildren([]);
      
      // Notify parent component
      if (onCoParentUpdate) {
        onCoParentUpdate();
      }
    } catch (error: any) {
      console.error('Error updating shared children:', error);
      setSnackbar({
        open: true,
        message: t('coparent.list.errorUpdating'),
        severity: 'error'
      });
    }
  };

  return (
    <Box sx={{ width: '100%' }}>
      <Paper elevation={2} sx={{ p: { xs: 1.5, sm: 2 } }}>
        <Box sx={{
          display: 'flex',
          flexDirection: { xs: 'row', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 2,
          gap: 1
        }}>
          <Typography variant={isMobile ? "subtitle1" : "h6"} sx={{ fontWeight: 'bold' }}>
            {t('coparent.list.title')}
          </Typography>

          <Box>
            <IconButton
              color="primary"
              onClick={handleRefresh}
              disabled={loading}
              title={t('coparent.list.refreshButton')}
              size={isMobile ? 'small' : 'medium'}
            >
              <RefreshIcon />
            </IconButton>
          </Box>
        </Box>

        {coParents && coParents.length > 0 ? (
          <List>
            {coParents.map((coParent) => (
              <ListItem
                key={coParent.userId}
                secondaryAction={
                  <Box sx={{
                    display: 'flex',
                    gap: { xs: 0.5, sm: 1 },
                    flexWrap: 'nowrap'
                  }}>
                    <IconButton
                      edge="end"
                      aria-label="edit"
                      onClick={() => openEdit(coParent)}
                      size={isMobile ? 'small' : 'medium'}
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton
                      edge="end"
                      aria-label="delete"
                      onClick={() => openDelete(coParent)}
                      size={isMobile ? 'small' : 'medium'}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Box>
                }
                sx={{
                  mb: 1,
                  bgcolor: 'background.paper',
                  borderRadius: 1,
                  boxShadow: 1,
                  flexDirection: { xs: 'column', sm: 'row' },
                  alignItems: { xs: 'flex-start', sm: 'center' },
                  py: { xs: 1.5, sm: 1 },
                  px: { xs: 1.5, sm: 2 }
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                  <PersonIcon sx={{ mr: 2, color: 'primary.main' }} />
                  <Box sx={{ flexGrow: 1 }}>
                    <Typography variant="subtitle1" fontWeight="bold">
                      {coParent.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {coParent.email}
                    </Typography>
                    <Box sx={{ mt: 1 }}>
                      {coParent.sharedChildren && coParent.sharedChildren.length > 0 ? (
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                          {coParent.sharedChildren
                            .map(childId => {
                              const child = children.find(c => c.id === childId);
                              return child && child.name && child.name !== 'Child' ? {
                                id: childId,
                                name: child.name,
                                colorCode: child.colorCode
                              } : null;
                            })
                            .filter(child => child !== null) // Filter out null entries (deleted children)
                            .map(child => (
                              <Chip
                                key={child!.id}
                                label={child!.name}
                                size="small"
                                sx={{ 
                                  bgcolor: child!.colorCode || '#1976d2',
                                  color: 'white'
                                }}
                              />
                            ))
                          }
                        </Box>
                      ) : (
                        <Typography variant="body2" color="text.secondary">
                          {t('coparent.list.noSharedChildren')}
                        </Typography>
                      )}
                    </Box>
                  </Box>
                </Box>
              </ListItem>
            ))}
          </List>
        ) : (
          <Typography color="textSecondary">{t('coparent.list.noCoParents')}</Typography>
        )}
      </Paper>

      {/* Edit Dialog */}
      <Dialog open={openEditDialog} onClose={handleCloseEdit}>
        <DialogTitle>{t('coparent.list.editTitle')}</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {`${t('coparent.list.editDesc')} ${selectedCoParent?.name}:`}
          </DialogContentText>
          <Box sx={{ mt: 2 }}>
            {children.length > 0 ? (
              children.map((child) => (
                <Box
                  key={child.id}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    mb: 1,
                  }}
                >
                  <Chip
                    label={child.name}
                    onClick={() => handleToggleChild(child.id || '')}
                    sx={{
                      bgcolor: selectedChildren.includes(child.id || '')
                        ? child.colorCode || '#2196f3'
                        : 'grey.300',
                      color: selectedChildren.includes(child.id || '')
                        ? 'white'
                        : 'text.primary',
                      cursor: 'pointer',
                      '&:hover': {
                        opacity: 0.8,
                      },
                    }}
                  />
                </Box>
              ))
            ) : (
              <Typography>{t('coparent.list.noChildren')}</Typography>
            )}
          </Box>
        </DialogContent>
        <DialogActions sx={{
          flexDirection: { xs: 'column-reverse', sm: 'row' },
          gap: { xs: 1, sm: 0 },
          px: { xs: 2, sm: 3 },
          pb: { xs: 2, sm: 2 }
        }}>
          <Button
            onClick={handleCloseEdit}
            fullWidth={isMobile}
          >
            {t('coparent.list.cancelButton')}
          </Button>
          <Button
            onClick={handleEditSharedChildren}
            color="primary"
            variant="contained"
            disabled={loading}
            fullWidth={isMobile}
          >
            {t('coparent.list.saveButton')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={openDeleteDialog} onClose={handleCloseDelete}>
        <DialogTitle>{t('coparent.list.removeTitle')}</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {`${t('coparent.list.removeConfirm')} ${selectedCoParent?.name}?`}
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{
          flexDirection: { xs: 'column-reverse', sm: 'row' },
          gap: { xs: 1, sm: 0 },
          px: { xs: 2, sm: 3 },
          pb: { xs: 2, sm: 2 }
        }}>
          <Button
            onClick={handleCloseDelete}
            fullWidth={isMobile}
          >
            {t('coparent.list.cancelButton')}
          </Button>
          <Button
            onClick={handleRemoveCoParent}
            color="error"
            variant="contained"
            disabled={loading}
            fullWidth={isMobile}
          >
            {t('coparent.list.removeButton')}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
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
  
  // Helper functions
  function openEdit(coParent: CoParent) {
    setSelectedCoParent({
      userId: coParent.userId,
      name: coParent.name
    });
    
    // Pre-select currently shared children
    setSelectedChildren(coParent.sharedChildren || []);
    setOpenEditDialog(true);
  }
  
  function openDelete(coParent: CoParent) {
    setSelectedCoParent({
      userId: coParent.userId,
      name: coParent.name
    });
    setOpenDeleteDialog(true);
  }
  
  function handleCloseEdit() {
    setOpenEditDialog(false);
    setSelectedCoParent(null);
    setSelectedChildren([]);
  }
  
  function handleCloseDelete() {
    setOpenDeleteDialog(false);
    setSelectedCoParent(null);
  }
  
  function handleCloseSnackbar(event?: React.SyntheticEvent | Event, reason?: string) {
    if (reason === 'clickaway') {
      return;
    }
    setSnackbar({ ...snackbar, open: false });
  }
  
  function handleToggleChild(childId: string) {
    if (selectedChildren.includes(childId)) {
      setSelectedChildren(selectedChildren.filter(id => id !== childId));
    } else {
      setSelectedChildren([...selectedChildren, childId]);
    }
  }
});

CoParentList.displayName = 'CoParentList';

export default CoParentList;