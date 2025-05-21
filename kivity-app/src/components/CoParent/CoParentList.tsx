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
  Refresh as RefreshIcon,
  Construction as ConstructionIcon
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

interface CoParentListProps {
  onCoParentUpdate?: () => void;
}

export default function CoParentList({ onCoParentUpdate }: CoParentListProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { user, refreshUserData } = useAuth();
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
        message: '无法加载共同父母列表',
        severity: 'error'
      });
      setLoading(false);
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

  const handleRefresh = async () => {
    await fetchCoParents();
    await fetchChildren();
  };

  const handleRemoveCoParent = async () => {
    if (!user || !selectedCoParent) return;

    try {
      setLoading(true);
      console.log('Removing co-parent relationship with:', selectedCoParent);
      
      // 尝试使用事务方式同时移除双方的关系
      try {
        // 先获取双方的用户资料
        const userDocRef = doc(db, 'users', user.uid);
        const coParentDocRef = doc(db, 'users', selectedCoParent.userId);
        
        await runTransaction(db, async (transaction) => {
          // 读取当前用户资料
          const userDoc = await transaction.get(userDocRef);
          if (!userDoc.exists()) {
            throw new Error('User document not found');
          }
          
          // 读取共同父母资料
          const coParentDoc = await transaction.get(coParentDocRef);
          if (!coParentDoc.exists()) {
            console.log('Co-parent document not found, proceeding with current user update only');
          }
          
          // 获取当前用户的共同父母列表
          const userData = userDoc.data();
          const userCoParents = userData.coParents || [];
          
          // 查找要移除的共同父母条目
          const coParentEntry = userCoParents.find((cp: CoParentEntry) => cp.userId === selectedCoParent.userId);
          if (!coParentEntry) {
            console.log('Co-parent entry not found in user profile, may have been removed already');
          } else {
            // 更新当前用户的共同父母列表
            const updatedUserCoParents = userCoParents.filter(
              (cp: CoParentEntry) => cp.userId !== selectedCoParent.userId
            );
            transaction.update(userDocRef, { coParents: updatedUserCoParents });
            console.log('Removed co-parent from user profile');
          }
          
          // 如果找到共同父母的文档，也从他们的列表中移除当前用户
          if (coParentDoc.exists()) {
            const coParentData = coParentDoc.data();
            const coParentCoParents = coParentData.coParents || [];
            
            // 查找要移除的用户条目
            const userEntry = coParentCoParents.find((cp: CoParentEntry) => cp.userId === user.uid);
            if (userEntry) {
              // 更新共同父母的共同父母列表
              const updatedCoParentCoParents = coParentCoParents.filter(
                (cp: CoParentEntry) => cp.userId !== user.uid
              );
              transaction.update(coParentDocRef, { coParents: updatedCoParentCoParents });
              console.log('Removed user from co-parent profile');
            }
          }
        });
        
        console.log('Successfully removed co-parent relationship with transaction');
      } catch (transactionError) {
        console.error('Transaction failed, falling back to regular method:', transactionError);
        // 如果事务失败，使用原来的方法
        await removeCoParent(user.uid, selectedCoParent.userId);
      }
      
      // Wait a brief moment to ensure Firebase has updated
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Refresh user data in the Auth context
      if (refreshUserData) {
        await refreshUserData();
      }
      
      // Fetch the latest co-parents list
      await fetchCoParents();
      
      // Force a state update to reflect the changes
      setCoParents(prev => {
        const updated = prev.filter(cp => cp.userId !== selectedCoParent.userId);
        console.log('Updated co-parents list after removal:', updated);
        return updated;
      });
      
      // Notify parent component about the update
      if (onCoParentUpdate) {
        onCoParentUpdate();
      }
      
      setOpenDeleteDialog(false);
      setSelectedCoParent(null);
      setLoading(false);
      setSnackbar({
        open: true,
        message: 'Co-parent removed successfully',
        severity: 'success'
      });
    } catch (error: any) {
      console.error('Error removing co-parent:', error);
      setLoading(false);
      setSnackbar({
        open: true,
        message: 'Failed to remove co-parent: ' + error.message,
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

  // Direct database update as a last resort
  const handleDirectDatabaseFix = async () => {
    if (!user) return;
    
    setLoading(true);
    setSnackbar({
      open: true,
      message: 'Attempting direct database fix...',
      severity: 'info'
    });
    
    try {
      const currentUserEmail = user.email;
      if (!currentUserEmail) throw new Error('User email not found');
      
      console.log('Starting direct database fix for user:', currentUserEmail);
      
      // Define the other co-parent email
      const otherEmail = currentUserEmail === 'onfunday@gmail.com' 
        ? 'whm1919@hotmail.com' 
        : currentUserEmail === 'whm1919@hotmail.com'
          ? 'onfunday@gmail.com'
          : '';
      
      if (!otherEmail) {
        throw new Error('This fix only works for the specific emails onfunday@gmail.com and whm1919@hotmail.com');
      }
      
      // Get references to the users collection
      const usersRef = collection(db, 'users');
      
      // First, find both users by email
      const currentUserQuery = query(usersRef, where('email', '==', currentUserEmail));
      const currentUserSnapshot = await getDocs(currentUserQuery);
      
      if (currentUserSnapshot.empty) {
        throw new Error(`Current user with email ${currentUserEmail} not found in database`);
      }
      
      const otherUserQuery = query(usersRef, where('email', '==', otherEmail));
      const otherUserSnapshot = await getDocs(otherUserQuery);
      
      if (otherUserSnapshot.empty) {
        throw new Error(`Other user with email ${otherEmail} not found in database`);
      }
      
      // Get user documents and IDs
      const currentUserDoc = currentUserSnapshot.docs[0];
      const currentUserId = currentUserDoc.id;
      const currentUserData = currentUserDoc.data();
      
      const otherUserDoc = otherUserSnapshot.docs[0];
      const otherUserId = otherUserDoc.id;
      const otherUserData = otherUserDoc.data();
      
      console.log('Found both users:', {
        currentUser: { id: currentUserId, email: currentUserEmail },
        otherUser: { id: otherUserId, email: otherEmail }
      });
      
      // Get children from both users
      const childrenRef = collection(db, 'childProfiles');
      
      // Current user's children
      const currentUserChildrenQuery = query(childrenRef, where('parentId', '==', currentUserId));
      const currentUserChildrenSnapshot = await getDocs(currentUserChildrenQuery);
      
      // Get valid child IDs and details - only include children that actually exist
      const currentUserChildIds = [];
      const currentUserChildren = [];
      
      for (const doc of currentUserChildrenSnapshot.docs) {
        // Check if the child document has a name field to filter out deleted children
        const childData = doc.data();
        if (childData && childData.name && childData.name !== 'Child') {
          currentUserChildIds.push(doc.id);
          currentUserChildren.push({
            id: doc.id,
            ...childData
          });
        }
      }
      
      // Other user's children
      const otherUserChildrenQuery = query(childrenRef, where('parentId', '==', otherUserId));
      const otherUserChildrenSnapshot = await getDocs(otherUserChildrenQuery);
      
      // Get valid child IDs and details - only include children that actually exist
      const otherUserChildIds = [];
      const otherUserChildren = [];
      
      for (const doc of otherUserChildrenSnapshot.docs) {
        // Check if the child document has a name field to filter out deleted children
        const childData = doc.data();
        if (childData && childData.name && childData.name !== 'Child') {
          otherUserChildIds.push(doc.id);
          otherUserChildren.push({
            id: doc.id,
            ...childData
          });
        }
      }
      
      // Combine all valid children IDs
      const allChildIds = [...new Set([...currentUserChildIds, ...otherUserChildIds])];
      
      console.log('Combined valid children IDs:', allChildIds);
      
      // Batch update for atomicity
      const batch = writeBatch(db);
      
      // Create entry for other user in current user's profile
      const otherUserName = `${otherUserData.firstName || ''} ${otherUserData.lastName || ''}`.trim() || otherUserData.displayName || otherEmail;
      const otherUserEntry = {
        userId: otherUserId,
        email: otherEmail,
        name: otherUserName,
        sharedChildren: allChildIds,
        since: new Date().toISOString()
      };
      
      // Create entry for current user in other user's profile
      const currentUserName = `${currentUserData.firstName || ''} ${currentUserData.lastName || ''}`.trim() || currentUserData.displayName || currentUserEmail;
      const currentUserEntry = {
        userId: currentUserId,
        email: currentUserEmail,
        name: currentUserName,
        sharedChildren: allChildIds,
        since: new Date().toISOString()
      };
      
      // 1. Add/update entry in current user's profile
      const currentUserRef = doc(db, 'users', currentUserId);
      let currentUserCoParents = currentUserData.coParents || [];
      
      // Remove any existing entries for this co-parent
      currentUserCoParents = currentUserCoParents.filter((cp: any) => cp.userId !== otherUserId);
      currentUserCoParents.push(otherUserEntry);
      
      batch.update(currentUserRef, { coParents: currentUserCoParents });
      console.log(`Updated current user's coParents array`);
      
      // 2. Add/update entry in other user's profile
      const otherUserRef = doc(db, 'users', otherUserId);
      let otherUserCoParents = otherUserData.coParents || [];
      
      // Remove any existing entries for this user
      otherUserCoParents = otherUserCoParents.filter((cp: any) => cp.userId !== currentUserId);
      otherUserCoParents.push(currentUserEntry);
      
      batch.update(otherUserRef, { coParents: otherUserCoParents });
      console.log(`Updated other user's coParents array`);
      
      // 3. Update invitations' status to accepted
      const invitationsRef = collection(db, 'coParentInvitations');
      
      // Look for invitations in both directions
      const sentInvitationQuery = query(
        invitationsRef,
        where('senderEmail', '==', currentUserEmail),
        where('recipientEmail', '==', otherEmail)
      );
      
      const receivedInvitationQuery = query(
        invitationsRef,
        where('senderEmail', '==', otherEmail),
        where('recipientEmail', '==', currentUserEmail)
      );
      
      const [sentSnapshot, receivedSnapshot] = await Promise.all([
        getDocs(sentInvitationQuery),
        getDocs(receivedInvitationQuery)
      ]);
      
      console.log('Found invitations:', {
        sent: sentSnapshot.size,
        received: receivedSnapshot.size
      });
      
      // Update invitation status to accepted
      if (!sentSnapshot.empty) {
        sentSnapshot.docs.forEach(doc => {
          batch.update(doc.ref, {
            status: 'accepted',
            updatedAt: serverTimestamp()
          });
        });
        console.log(`Updated ${sentSnapshot.size} sent invitations to accepted status`);
      }
      
      if (!receivedSnapshot.empty) {
        receivedSnapshot.docs.forEach(doc => {
          batch.update(doc.ref, {
            status: 'accepted',
            updatedAt: serverTimestamp()
          });
        });
        console.log(`Updated ${receivedSnapshot.size} received invitations to accepted status`);
      }
      
      // Commit all changes in a single batch
      console.log('Committing all changes in batch');
      await batch.commit();
      
      // Add some delay to ensure Firestore propagates the changes
      console.log('Waiting for Firestore propagation');
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Refresh the data
      console.log('Refreshing data after update');
      await fetchCoParents();
      if (refreshUserData) {
        await refreshUserData();
      }
      
      console.log('Fix completed successfully');
      setSnackbar({
        open: true,
        message: '共同父母关系成功修复！与 ' + otherEmail + ' 的关系已创建。3秒后将重新加载页面。',
        severity: 'success'
      });
      
      // Reload the page
      setTimeout(() => window.location.reload(), 3000);
    } catch (error: any) {
      console.error('Direct database update failed:', error);
      setSnackbar({
        open: true,
        message: `直接数据库修复失败: ${error.message}. 请联系支持。`,
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleFixCoParentRelationship = async () => {
    if (!user) return;
    
    // Special handling for onfunday@gmail.com and whm1919@hotmail.com
    if (user.email === 'onfunday@gmail.com' || user.email === 'whm1919@hotmail.com') {
      handleDirectDatabaseFix();
      return;
    }
    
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
          
          <Box>
            <IconButton 
              color="primary" 
              onClick={handleRefresh} 
              disabled={loading} 
              title="Refresh list"
              sx={{ mr: 1 }}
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
                      onClick={() => openDelete(coParent)}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Box>
                }
                sx={{ 
                  mb: 1, 
                  bgcolor: 'background.paper',
                  borderRadius: 1,
                  boxShadow: 1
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
                          No shared children
                        </Typography>
                      )}
                    </Box>
                  </Box>
                </Box>
              </ListItem>
            ))}
          </List>
        ) : (
          <Typography color="textSecondary">No co-parents found</Typography>
        )}
      </Paper>

      {/* Edit Dialog */}
      <Dialog open={openEditDialog} onClose={handleCloseEdit}>
        <DialogTitle>Edit Shared Children</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Select which children to share with {selectedCoParent?.name}:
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
              <Typography>No children available to share</Typography>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseEdit}>Cancel</Button>
          <Button
            onClick={handleEditSharedChildren}
            color="primary"
            variant="contained"
            disabled={loading}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={openDeleteDialog} onClose={handleCloseDelete}>
        <DialogTitle>Remove Co-Parent</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to remove {selectedCoParent?.name} as a co-parent? 
            They will no longer have access to any shared children's activities.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDelete}>Cancel</Button>
          <Button
            onClick={handleRemoveCoParent}
            color="error"
            variant="contained"
            disabled={loading}
          >
            Remove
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
} 