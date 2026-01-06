import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  TextField,
  Typography,
  Paper,
  Alert,
  CircularProgress,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  SelectChangeEvent,
  Divider
} from '@mui/material';
import { useAuth } from '../contexts/AuthContext';
import { 
  collection, 
  query, 
  where, 
  getDocs,
  doc,
  updateDoc,
  arrayUnion,
  arrayRemove,
  writeBatch,
  setDoc,
  serverTimestamp,
  addDoc
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { Child } from '../types/child';
import { getChildProfiles } from '../services/childProfileService';
import { getUserProfile } from '../services/userService';
import { cleanupOrphanedChildrenAccess } from '../services/coParentService';

const AdminCoParentTool: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  const [originalParentEmail, setOriginalParentEmail] = useState('');
  const [coParentEmail, setCoParentEmail] = useState('');
  const [childId, setChildId] = useState('');
  
  const [children, setChildren] = useState<Child[]>([]);
  const [mode, setMode] = useState<'create' | 'remove' | 'cleanup'>('create');
  const [cleanupEmail, setCleanupEmail] = useState('');

  useEffect(() => {
    if (user) {
      fetchChildren();
    }
  }, [user]);

  const fetchChildren = async () => {
    try {
      if (!user) return;
      
      setLoading(true);
      const childProfiles = await getChildProfiles(user.uid);
      if (childProfiles) {
        setChildren(childProfiles);
      }
    } catch (error: any) {
      console.error('Error fetching children:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setOriginalParentEmail('');
    setCoParentEmail('');
    setChildId('');
    setCleanupEmail('');
    setError(null);
    setSuccess(null);
  };

  const handleCleanupOrphanedAccess = async () => {
    if (!cleanupEmail) {
      setError('Email is required for cleanup');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await cleanupOrphanedChildrenAccess(cleanupEmail);
      setSuccess(`Successfully cleaned up orphaned children access for ${cleanupEmail}`);
      resetForm();
    } catch (error: any) {
      console.error('Error cleaning up orphaned access:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFixCoParentRelationship = async () => {
    if (!originalParentEmail || !coParentEmail || !childId) {
      setError('All fields are required');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      console.log('Starting co-parent relationship fix with:', {
        originalParent: originalParentEmail,
        coParent: coParentEmail,
        childId
      });

      // Find the original parent by email
      const originalParentQuery = query(
        collection(db, 'users'),
        where('email', '==', originalParentEmail)
      );
      const originalParentSnapshot = await getDocs(originalParentQuery);
      
      if (originalParentSnapshot.empty) {
        throw new Error(`Original parent with email ${originalParentEmail} not found`);
      }
      
      // Find the co-parent by email
      const coParentQuery = query(
        collection(db, 'users'),
        where('email', '==', coParentEmail)
      );
      const coParentSnapshot = await getDocs(coParentQuery);
      
      if (coParentSnapshot.empty) {
        throw new Error(`Co-parent with email ${coParentEmail} not found`);
      }

      // Find the child
      const childQuery = query(
        collection(db, 'children'),
        where('id', '==', childId)
      );
      const childSnapshot = await getDocs(childQuery);
      
      if (childSnapshot.empty) {
        throw new Error(`Child with ID ${childId} not found`);
      }
      
      const originalParentDoc = originalParentSnapshot.docs[0];
      const coParentDoc = coParentSnapshot.docs[0];
      const childDoc = childSnapshot.docs[0];
      
      const originalParentId = originalParentDoc.id;
      const coParentId = coParentDoc.id;
      const originalParentData = originalParentDoc.data();
      const coParentData = coParentDoc.data();
      const childData = childDoc.data();

      console.log('Found records:', {
        originalParent: {id: originalParentId, email: originalParentData.email},
        coParent: {id: coParentId, email: coParentData.email},
        child: {id: childId, name: childData.name}
      });

      if (mode === 'create') {
        // Create co-parent relationship
        const now = new Date().toISOString();
        
        // Entry for original parent's profile
        const coParentEntry = {
          userId: coParentId,
          email: coParentData.email,
          name: `${coParentData.firstName || ''} ${coParentData.lastName || ''}`.trim() || 'Co-parent',
          sharedChildren: [childId],
          since: now
        };
        
        // Entry for co-parent's profile
        const originalParentEntry = {
          userId: originalParentId,
          email: originalParentData.email,
          name: `${originalParentData.firstName || ''} ${originalParentData.lastName || ''}`.trim() || 'Parent',
          sharedChildren: [childId],
          since: now
        };

        console.log('Created entries:', {coParentEntry, originalParentEntry});
  
        try {
          // Update original parent document - direct approach
          console.log('Updating original parent document:', originalParentId);
          const originalParentRef = doc(db, 'users', originalParentId);
          
          // Get current co-parents array
          let currentCoParents = originalParentData.coParents || [];
          
          // Remove existing entry if it exists
          currentCoParents = currentCoParents.filter((cp: any) => cp.userId !== coParentId);
          
          // Add the new entry
          currentCoParents.push(coParentEntry);
          
          // Update the document
          await updateDoc(originalParentRef, {
            coParents: currentCoParents
          });
          console.log('Original parent document updated');
        } catch (error) {
          console.error('Failed to update original parent document:', error);
          throw new Error('Failed to update original parent document');
        }
        
        try {
          // Update co-parent document - direct approach
          console.log('Updating co-parent document:', coParentId);
          const coParentRef = doc(db, 'users', coParentId);
          
          // Get current co-parents array
          let currentCoParents = coParentData.coParents || [];
          
          // Remove existing entry if it exists
          currentCoParents = currentCoParents.filter((cp: any) => cp.userId !== originalParentId);
          
          // Add the new entry
          currentCoParents.push(originalParentEntry);
          
          // Update the document
          await updateDoc(coParentRef, {
            coParents: currentCoParents
          });
          console.log('Co-parent document updated');
        } catch (error) {
          console.error('Failed to update co-parent document:', error);
          throw new Error('Failed to update co-parent document');
        }

        try {
          // Also create a record in coParentInvitations to maintain history
          console.log('Creating invitation record');
          const invitationsRef = collection(db, 'coParentInvitations');
          const invitation = {
            senderId: originalParentId,
            senderEmail: originalParentData.email,
            senderName: `${originalParentData.firstName || ''} ${originalParentData.lastName || ''}`.trim() || 'Parent',
            recipientEmail: coParentData.email,
            childId: childId,
            childName: childData.name,
            status: 'accepted',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          };
          
          await addDoc(invitationsRef, invitation);
          console.log('Invitation record created');
        } catch (error) {
          console.error('Failed to create invitation record:', error);
          // Don't throw here, as the main relationship is already set up
        }

        setSuccess('Co-parent relationship created successfully! Refresh the page to see changes.');
      } else {
        // Remove co-parent relationship
        try {
          // Update original parent document - direct approach
          console.log('Removing from original parent document:', originalParentId);
          const originalParentRef = doc(db, 'users', originalParentId);
          
          // Get current co-parents array
          let currentCoParents = originalParentData.coParents || [];
          
          // Remove the entry
          currentCoParents = currentCoParents.filter((cp: any) => cp.userId !== coParentId);
          
          // Update the document
          await updateDoc(originalParentRef, {
            coParents: currentCoParents
          });
          console.log('Entry removed from original parent document');
        } catch (error) {
          console.error('Failed to update original parent document:', error);
          throw new Error('Failed to update original parent document');
        }
        
        try {
          // Update co-parent document - direct approach
          console.log('Removing from co-parent document:', coParentId);
          const coParentRef = doc(db, 'users', coParentId);
          
          // Get current co-parents array
          let currentCoParents = coParentData.coParents || [];
          
          // Remove the entry
          currentCoParents = currentCoParents.filter((cp: any) => cp.userId !== originalParentId);
          
          // Update the document
          await updateDoc(coParentRef, {
            coParents: currentCoParents
          });
          console.log('Entry removed from co-parent document');
        } catch (error) {
          console.error('Failed to update co-parent document:', error);
          throw new Error('Failed to update co-parent document');
        }

        try {
          // Find and update the invitation
          console.log('Updating invitation status');
          const invitationQuery = query(
            collection(db, 'coParentInvitations'),
            where('senderId', '==', originalParentId),
            where('recipientEmail', '==', coParentEmail),
            where('childId', '==', childId)
          );
          const invitationSnapshot = await getDocs(invitationQuery);
          
          if (!invitationSnapshot.empty) {
            for (const doc of invitationSnapshot.docs) {
              await updateDoc(doc.ref, {
                status: 'removed',
                updatedAt: serverTimestamp()
              });
            }
            console.log('Invitation status updated');
          } else {
            console.log('No matching invitations found');
          }
        } catch (error) {
          console.error('Failed to update invitation status:', error);
          // Don't throw here, as the main relationship is already removed
        }

        setSuccess('Co-parent relationship removed successfully! Refresh the page to see changes.');
      }
      
      resetForm();
    } catch (error: any) {
      console.error('Error fixing co-parent relationship:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <Typography>Please log in to access admin tools.</Typography>
    );
  }

  return (
    <Paper sx={{ p: 3, mb: 3 }}>
      <Typography variant="h5" sx={{ mb: 2 }}>
        Admin Co-Parent Relationship Tool
      </Typography>
      
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        This tool allows administrators to directly create or remove co-parent relationships
        in the database. Use with caution.
      </Typography>
      
      <Divider sx={{ mb: 2 }} />
      
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      
      {success && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {success}
        </Alert>
      )}
      
      <Box sx={{ mb: 2 }}>
        <Button 
          variant={mode === 'create' ? 'contained' : 'outlined'} 
          color="primary"
          onClick={() => setMode('create')}
          sx={{ mr: 1 }}
        >
          Create Relationship
        </Button>
        <Button 
          variant={mode === 'remove' ? 'contained' : 'outlined'} 
          color="error"
          onClick={() => setMode('remove')}
          sx={{ mr: 1 }}
        >
          Remove Relationship
        </Button>
        <Button 
          variant={mode === 'cleanup' ? 'contained' : 'outlined'} 
          color="warning"
          onClick={() => setMode('cleanup')}
        >
          Cleanup Orphaned Access
        </Button>
      </Box>
      
      {mode === 'cleanup' ? (
        <>
          <Alert severity="info" sx={{ mb: 2 }}>
            This tool cleans up orphaned children access for users who still see shared children 
            after co-parent relationships have been removed. Enter the email of the user who 
            needs their access cleaned up.
          </Alert>
          <TextField
            fullWidth
            label="User Email to Clean Up"
            value={cleanupEmail}
            onChange={(e) => setCleanupEmail(e.target.value)}
            margin="normal"
            required
            disabled={loading}
            placeholder="onfunday@gmail.com"
            helperText="Email of the user who still sees orphaned shared children"
          />
        </>
      ) : (
        <>
          <TextField
            fullWidth
            label="Original Parent Email"
            value={originalParentEmail}
            onChange={(e) => setOriginalParentEmail(e.target.value)}
            margin="normal"
            required
            disabled={loading}
          />
          
          <TextField
            fullWidth
            label="Co-Parent Email"
            value={coParentEmail}
            onChange={(e) => setCoParentEmail(e.target.value)}
            margin="normal"
            required
            disabled={loading}
          />
          
          <FormControl fullWidth margin="normal">
            <InputLabel id="child-select-label">Child</InputLabel>
            <Select
              labelId="child-select-label"
              value={childId}
              label="Child"
              onChange={(e) => setChildId(e.target.value)}
              disabled={loading}
              required
            >
              <MenuItem value="">
                <em>Select a child</em>
              </MenuItem>
              {children.map((child) => (
                <MenuItem key={child.id} value={child.id}>
                  {child.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </>
      )}
      
      <Box sx={{ mt: 3, display: 'flex', justifyContent: 'space-between' }}>
        <Button 
          variant="outlined" 
          onClick={resetForm}
          disabled={loading}
        >
          Reset
        </Button>
        <Button 
          variant="contained" 
          color={mode === 'create' ? 'primary' : mode === 'remove' ? 'error' : 'warning'}
          onClick={mode === 'cleanup' ? handleCleanupOrphanedAccess : handleFixCoParentRelationship}
          disabled={loading || (mode === 'cleanup' ? !cleanupEmail : (!originalParentEmail || !coParentEmail || !childId))}
          startIcon={loading ? <CircularProgress size={24} /> : null}
        >
          {mode === 'create' ? 'Create Relationship' : mode === 'remove' ? 'Remove Relationship' : 'Clean Up Access'}
        </Button>
      </Box>
    </Paper>
  );
};

export default AdminCoParentTool; 