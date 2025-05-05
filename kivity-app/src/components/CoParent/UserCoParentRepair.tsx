import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Typography,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Chip
} from '@mui/material';
import { BuildRounded } from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { getUserProfile } from '../../services/userService';
import { 
  doc, 
  updateDoc, 
  collection, 
  query, 
  where, 
  getDocs 
} from 'firebase/firestore';
import { db } from '../../config/firebase';
import { CoParentEntry } from '../../types/coParent';
import { UserProfile } from '../../types/user';

export default function UserCoParentRepair() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [coParentEmail, setCoParentEmail] = useState('');
  const [hasCoParents, setHasCoParents] = useState(false);

  useEffect(() => {
    if (user) {
      checkForCoParents();
    }
  }, [user]);

  const checkForCoParents = async () => {
    if (!user) return;
    
    try {
      const userProfile = await getUserProfile(user.uid);
      if (userProfile && userProfile.coParents && userProfile.coParents.length > 0) {
        setHasCoParents(true);
      } else {
        setHasCoParents(false);
      }
    } catch (error) {
      console.error('Error checking for co-parents:', error);
    }
  };

  const handleOpen = () => {
    setOpen(true);
    setError(null);
    setSuccess(null);
  };

  const handleClose = () => {
    setOpen(false);
    setCoParentEmail('');
  };

  const handleRepairMyCoParentAccess = async () => {
    if (!user || !coParentEmail) {
      setError('Please enter the co-parent email address');
      return;
    }
    
    setLoading(true);
    setError(null);
    setSuccess(null);
    
    try {
      // Get current user profile
      const userProfile = await getUserProfile(user.uid);
      if (!userProfile) {
        throw new Error('Your profile could not be found');
      }
      
      // Find co-parent by email
      const coParentQuery = query(
        collection(db, 'users'),
        where('email', '==', coParentEmail)
      );
      const coParentSnapshot = await getDocs(coParentQuery);
      
      if (coParentSnapshot.empty) {
        throw new Error('No user found with that email address. They need to create an account first.');
      }
      
      const coParentDoc = coParentSnapshot.docs[0];
      const coParentUserId = coParentDoc.id;
      const coParentData = coParentDoc.data() as UserProfile;
      
      // Check if we already have this co-parent in our list
      const existingCoParents = userProfile.coParents || [];
      const existingCoParent = existingCoParents.find((cp: CoParentEntry) => cp.userId === coParentUserId);
      
      if (!existingCoParent) {
        throw new Error('This user is not in your co-parent list. Please send an invitation first.');
      }
      
      // Update the entry with any missing information
      const now = new Date().toISOString();
      const updatedCoParents = existingCoParents.filter((cp: CoParentEntry) => cp.userId !== coParentUserId);
      
      // Create an updated entry
      const updatedEntry: CoParentEntry = {
        userId: coParentUserId,
        email: coParentEmail,
        name: `${coParentData.firstName || ''} ${coParentData.lastName || ''}`.trim() || 'Co-parent',
        sharedChildren: existingCoParent.sharedChildren || [],
        since: existingCoParent.since || now
      };
      
      updatedCoParents.push(updatedEntry);
      
      // Update our profile (we can always update our own document)
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        coParents: updatedCoParents
      });
      
      // Successfully updated our side
      setSuccess(
        'Successfully repaired your side of the co-parent relationship. ' +
        'If you are still experiencing permissions issues, you may need to ask ' +
        'the other parent to use this tool on their account as well.'
      );
      
      setTimeout(() => window.location.reload(), 3000);
    } catch (error: any) {
      console.error('Error repairing co-parent relationship:', error);
      setError(error.message || 'An unknown error occurred');
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <>
      <Button
        variant="outlined"
        color="secondary"
        startIcon={<BuildRounded />}
        onClick={handleOpen}
        sx={{ my: 1, ml: 1 }}
      >
        Fix My Co-Parent Access
      </Button>
      
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle>Fix My Co-Parent Access</DialogTitle>
        <DialogContent>
          <Typography paragraph sx={{ fontWeight: 'medium' }}>
            This tool updates your side of a co-parent relationship to fix permission issues.
            You'll need to enter the email address of the co-parent you're having issues with.
          </Typography>
          
          <Typography paragraph variant="body2" color="text.secondary">
            Due to Firebase security rules, we can only update your user profile. If permissions 
            are still not working after using this tool, ask the other parent to use this same tool 
            on their account.
          </Typography>
          
          <Alert severity="info" sx={{ my: 2 }}>
            <Typography variant="body2">
              <strong>When to use this tool vs. others:</strong>
              <br />
              • Use "Fix My Co-Parent Access" (this tool) when you know which specific co-parent you're having issues with
              <br />
              • Use "Repair Co-Parent Access" for an automatic repair of all relationships
              <br />
              • Admin tools are only available to administrators
            </Typography>
          </Alert>
          
          {error && (
            <Alert severity="error" sx={{ my: 2 }}>
              {error}
            </Alert>
          )}
          
          {success && (
            <Alert severity="success" sx={{ my: 2 }}>
              {success}
            </Alert>
          )}
          
          {!hasCoParents && (
            <Alert severity="info" sx={{ my: 2 }}>
              You don't have any co-parents set up yet.
            </Alert>
          )}
          
          <TextField
            fullWidth
            label="Co-Parent Email Address"
            value={coParentEmail}
            onChange={(e) => setCoParentEmail(e.target.value)}
            margin="normal"
            disabled={loading}
            required
            placeholder="Enter the email of the co-parent"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="primary"
            onClick={handleRepairMyCoParentAccess}
            disabled={loading || !coParentEmail}
          >
            {loading ? <CircularProgress size={24} /> : 'Fix My Access'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
} 