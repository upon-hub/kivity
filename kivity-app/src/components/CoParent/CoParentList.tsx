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
  useMediaQuery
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
import { doc, updateDoc, arrayRemove, arrayUnion } from '../../config/firebase';
import { db } from '../../config/firebase';

export default function CoParentList() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { user } = useAuth();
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
    } catch (error: any) {
      console.error('CoParentList: 获取共同父母列表时出错:', error);
      setSnackbar({
        open: true,
        message: '无法加载共同父母列表',
        severity: 'error'
      });
    }
  };

  const fetchChildren = async () => {
    if (!user) return;
    try {
      const childProfiles = await getChildProfiles(user.uid);
      setChildren(childProfiles);
    } catch (error: any) {
      console.error('Error fetching children:', error);
    }
  };

  const handleRemoveCoParent = async () => {
    if (!user || !selectedCoParent) return;

    try {
      await removeCoParent(user.uid, selectedCoParent.userId);
      await fetchCoParents();
      setOpenDeleteDialog(false);
      setSelectedCoParent(null);
      setSnackbar({
        open: true,
        message: 'Co-parent removed successfully',
        severity: 'success'
      });
    } catch (error: any) {
      console.error('Error removing co-parent:', error);
      setSnackbar({
        open: true,
        message: 'Failed to remove co-parent',
        severity: 'error'
      });
    }
  };

  const handleEditSharedChildren = async () => {
    if (!user || !selectedCoParent) return;

    try {
      await updateSharedChildren(user.uid, selectedCoParent.userId, selectedChildren);
      await fetchCoParents();
      setOpenEditDialog(false);
      setSelectedCoParent(null);
      setSelectedChildren([]);
      setSnackbar({
        open: true,
        message: 'Shared children updated successfully',
        severity: 'success'
      });
    } catch (error: any) {
      console.error('Error updating shared children:', error);
      setSnackbar({
        open: true,
        message: 'Failed to update shared children',
        severity: 'error'
      });
    }
  };

  const openEdit = async (coParent: CoParent) => {
    setSelectedCoParent(coParent);
    try {
      const sharedChildren = await getSharedChildren(user!.uid, coParent.userId);
      setSelectedChildren(sharedChildren);
      setOpenEditDialog(true);
    } catch (error: any) {
      console.error('Error getting shared children:', error);
    }
  };

  // Fix co-parent relationship function
  const handleFixCoParentRelationship = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      // Get user's children
      const userChildren = await getChildProfiles(user.uid);
      console.log('Current user children:', userChildren);
      
      // Get user's profile
      const userProfile = await getUserProfile(user.uid);
      if (!userProfile) {
        setSnackbar({
          open: true,
          message: 'User profile not found',
          severity: 'error'
        });
        setLoading(false);
        return;
      }
      
      // Check if there are any co-parents
      if (!userProfile.coParents || userProfile.coParents.length === 0) {
        setSnackbar({
          open: true,
          message: 'No co-parent relationships found. Please add a co-parent first.',
          severity: 'warning'
        });
        setLoading(false);
        return;
      }
      
      const userChildIds = userChildren?.map(child => child.id) || [];
      if (userChildIds.length === 0) {
        console.log('Current user has no children');
      }
      
      // For each co-parent, update the shared children
      for (const coParent of userProfile.coParents) {
        // Skip if no userId
        if (!coParent.userId) continue;
        
        // Get co-parent's profile
        const coParentProfile = await getUserProfile(coParent.userId);
        if (!coParentProfile) continue;
        
        // Get co-parent's children
        const coParentChildren = await getChildProfiles(coParent.userId);
        const coParentChildIds = coParentChildren?.map(child => child.id) || [];
        
        console.log(`Co-parent ${coParent.name} has ${coParentChildIds.length} children`);
        
        // If neither user has children, skip this co-parent
        if (userChildIds.length === 0 && coParentChildIds.length === 0) {
          console.log(`Skipping co-parent ${coParent.name} - neither user has children`);
          continue;
        }
        
        // Combine both user's and co-parent's children
        const childIdsSet = new Set([...userChildIds, ...coParentChildIds]);
        const allChildIds = Array.from(childIdsSet).filter((id): id is string => id !== undefined);
        
        console.log(`Updating co-parent relationship with ${coParent.name}. Shared children:`, allChildIds);
        
        // Update user's coParent entry
        const userCoParents = userProfile.coParents || [];
        const existingCoParentEntry = userCoParents.find((cp: CoParentEntry) => cp.userId === coParent.userId);
        
        if (existingCoParentEntry) {
          // Update existing entry
          const updatedEntry = {
            ...existingCoParentEntry,
            sharedChildren: allChildIds
          };
          
          const userRef = doc(db, 'users', user.uid);
          await updateDoc(userRef, {
            coParents: arrayRemove(existingCoParentEntry)
          });
          await updateDoc(userRef, {
            coParents: arrayUnion(updatedEntry)
          });
          
          console.log(`Updated user's entry for co-parent ${coParent.name}`);
        }
        
        // Update co-parent's user entry
        const coParentCoParents = coParentProfile.coParents || [];
        const userEntryInCoParent = coParentCoParents.find((cp: CoParentEntry) => cp.userId === user.uid);
        
        if (userEntryInCoParent) {
          // Update existing entry
          const updatedEntry = {
            ...userEntryInCoParent,
            sharedChildren: allChildIds
          };
          
          const coParentRef = doc(db, 'users', coParent.userId);
          await updateDoc(coParentRef, {
            coParents: arrayRemove(userEntryInCoParent)
          });
          await updateDoc(coParentRef, {
            coParents: arrayUnion(updatedEntry)
          });
          
          console.log(`Updated co-parent's entry for user`);
        } else {
          // Co-parent doesn't have user as a co-parent, create a new entry
          console.log(`Co-parent ${coParent.name} does not have user as co-parent. Creating new entry.`);
          
          const newEntry: CoParentEntry = {
            userId: user.uid,
            email: userProfile.email || '',
            name: `${userProfile.firstName || ''} ${userProfile.lastName || ''}`.trim() || 'Unknown User',
            sharedChildren: allChildIds,
            since: new Date().toISOString()
          };
          
          const coParentRef = doc(db, 'users', coParent.userId);
          await updateDoc(coParentRef, {
            coParents: arrayUnion(newEntry)
          });
          
          console.log(`Created new co-parent entry for user in co-parent's profile`);
        }
      }
      
      // Refresh the co-parents list
      await fetchCoParents();
      
      setSnackbar({
        open: true,
        message: 'Co-parent relationships fixed successfully! All child data is now shared. Please refresh the page to see changes.',
        severity: 'success'
      });
      
      // Reload page after a delay
      setTimeout(() => window.location.reload(), 2000);
    } catch (error: any) {
      console.error('Error fixing co-parent relationships:', error);
      setSnackbar({
        open: true,
        message: `Failed to fix co-parent relationships: ${error.message}`,
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ width: '100%' }}>
      <Paper elevation={2} sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6">
            Current Co-Parents
          </Typography>
          
          <Button
            variant="contained"
            color="error"
            startIcon={<RefreshIcon />}
            onClick={handleFixCoParentRelationship}
            disabled={loading}
            sx={{ fontWeight: 'bold' }}
          >
            修复共享儿童问题
          </Button>
        </Box>

        {coParents && coParents.length > 0 ? (
          <List>
            {coParents.map((coParent) => (
              <ListItem
                key={coParent.userId}
                secondaryAction={
                  <Box>
                    <IconButton
                      edge="end"
                      aria-label="edit"
                      onClick={() => openEdit(coParent)}
                      sx={{ mr: 1 }}
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton
                      edge="end"
                      aria-label="delete"
                      onClick={() => {
                        setSelectedCoParent(coParent);
                        setOpenDeleteDialog(true);
                      }}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Box>
                }
              >
                <ListItemText
                  primary={
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <PersonIcon sx={{ mr: 1 }} />
                      <Typography>{coParent.name || 'Unknown Co-Parent'}</Typography>
                    </Box>
                  }
                  secondary={
                    <Box sx={{ mt: 1 }}>
                      <Typography variant="body2" color="textSecondary">
                        {coParent.email || 'No email provided'}
                      </Typography>
                      <Box sx={{ mt: 0.5 }}>
                        {Array.isArray(coParent.sharedChildren) && coParent.sharedChildren.length > 0 ? (
                          coParent.sharedChildren.map((childId) => {
                            const child = children.find((c) => c.id === childId);
                            return child ? (
                              <Chip
                                key={childId}
                                label={child.name}
                                size="small"
                                sx={{ mr: 0.5, mb: 0.5 }}
                              />
                            ) : (
                              <Chip
                                key={childId}
                                label={`Child ID: ${childId.substring(0, 6)}...`}
                                size="small"
                                color="default"
                                sx={{ mr: 0.5, mb: 0.5 }}
                              />
                            );
                          })
                        ) : (
                          <Typography variant="body2" color="error">
                            No shared children
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  }
                />
              </ListItem>
            ))}
          </List>
        ) : (
          <Typography color="textSecondary">No co-parents found</Typography>
        )}
      </Paper>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={openDeleteDialog}
        onClose={() => setOpenDeleteDialog(false)}
      >
        <DialogTitle>Remove Co-Parent</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to remove {selectedCoParent?.name || 'this co-parent'} as a co-parent?
            This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDeleteDialog(false)}>Cancel</Button>
          <Button onClick={handleRemoveCoParent} color="error" variant="contained">
            Remove
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Shared Children Dialog */}
      <Dialog
        open={openEditDialog}
        onClose={() => setOpenEditDialog(false)}
      >
        <DialogTitle>Edit Shared Children</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Select the children you want to share with {selectedCoParent?.name}
          </DialogContentText>
          <Box sx={{ mt: 2 }}>
            {children.map((child) => (
              <Chip
                key={child.id}
                label={child.name}
                onClick={() => {
                  setSelectedChildren((prev) =>
                    prev.includes(child.id!)
                      ? prev.filter((id) => id !== child.id)
                      : [...prev, child.id!]
                  );
                }}
                color={selectedChildren.includes(child.id!) ? 'primary' : 'default'}
                sx={{ mr: 0.5, mb: 0.5 }}
              />
            ))}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenEditDialog(false)}>Cancel</Button>
          <Button onClick={handleEditSharedChildren} color="primary" variant="contained">
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
} 