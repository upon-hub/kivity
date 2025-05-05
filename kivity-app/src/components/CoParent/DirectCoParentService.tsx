import React, { useState, useEffect } from 'react';
import {
  Button,
  TextField,
  Typography,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert
} from '@mui/material';
import { useAuth } from '../../contexts/AuthContext';
import { getChildProfiles } from '../../services/childProfileService';
import { adminManageCoParent } from '../../services/coParentService';
import { Child } from '../../types/child';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';

export default function DirectCoParentService() {
  const { user, userProfile, isAdmin } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [coParentEmail, setCoParentEmail] = useState('');
  const [selectedChild, setSelectedChild] = useState<string>('');
  const [children, setChildren] = useState<Child[]>([]);
  const [open, setOpen] = useState(false);
  const [debugInfo, setDebugInfo] = useState<string | null>(null);

  // Fetch user's children
  const fetchChildren = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const childProfiles = await getChildProfiles(user.uid);
      if (childProfiles) {
        setChildren(childProfiles);
      }
    } catch (error: any) {
      console.error('Error fetching children:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpen = () => {
    setOpen(true);
    fetchChildren();

    // Check admin permissions immediately when opening dialog
    if (!isAdmin) {
      setError('You do not have administrator permissions. This tool is only available to admin users.');
    }
  };

  const handleClose = () => {
    setOpen(false);
    setError(null);
    setSuccess(null);
    setCoParentEmail('');
    setSelectedChild('');
    setDebugInfo(null);
  };

  const handleDirectCoParentSetup = async () => {
    if (!user || !coParentEmail || !selectedChild) {
      setError('All fields are required.');
      return;
    }

    // Verify admin status
    if (!isAdmin) {
      setError('Administrator privileges are required for this operation. You are not authorized.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);
    setDebugInfo(null);

    try {
      const result = await adminManageCoParent(
        'add',
        user.uid,
        coParentEmail,
        selectedChild
      );

      if (result.success) {
        setSuccess(`${result.message} Please refresh the page.`);
        setTimeout(() => window.location.reload(), 2000);
      } else {
        throw new Error(result.message);
      }
    } catch (error: any) {
      console.error('Error setting up co-parent relationship:', error);
      setError(error.message || 'An unknown error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveCoParent = async () => {
    if (!user || !coParentEmail) {
      setError('Co-parent email is required.');
      return;
    }

    // Verify admin status
    if (!isAdmin) {
      setError('Administrator privileges are required for this operation. You are not authorized.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);
    setDebugInfo(null);

    try {
      // Find co-parent user ID from email first
      const coParentQuery = query(
        collection(db, 'users'),
        where('email', '==', coParentEmail)
      );

      const coParentSnapshot = await getDocs(coParentQuery);
      
      if (coParentSnapshot.empty) {
        throw new Error('Co-parent user not found with that email address');
      }
      
      const coParentDoc = coParentSnapshot.docs[0];
      const coParentId = coParentDoc.id;
      
      setDebugInfo(`Found co-parent user ID: ${coParentId} for email: ${coParentEmail}`);

      // Now call the admin function with the correct parameters
      const result = await adminManageCoParent(
        'remove',
        user.uid,
        undefined,
        undefined,
        coParentId
      );

      if (result.success) {
        setSuccess(`${result.message} Please refresh the page.`);
        setTimeout(() => window.location.reload(), 2000);
      } else {
        throw new Error(result.message);
      }
    } catch (error: any) {
      console.error('Error removing co-parent relationship:', error);
      setError(error.message || 'An unknown error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button
        variant="contained" 
        color="primary" 
        onClick={handleOpen}
        sx={{ mb: 2 }}
      >
        Direct Co-Parent Management (Admin)
      </Button>

      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle>Direct Co-Parent Management (Admin)</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="error" sx={{ mb: 2 }}>
            This admin tool allows direct manipulation of co-parent relationships using Cloud Functions. 
            It bypasses normal security rules and should be used with caution.
          </Typography>
          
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

          {debugInfo && (
            <Alert severity="info" sx={{ mb: 2 }}>
              Debug Info: {debugInfo}
            </Alert>
          )}

          {!isAdmin && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              You do not have administrator privileges. This tool can only be used by users who have been granted admin rights.
              Please contact the site administrator if you believe this is an error.
            </Alert>
          )}

          <TextField
            fullWidth
            label="Co-Parent Email"
            value={coParentEmail}
            onChange={(e) => setCoParentEmail(e.target.value)}
            margin="normal"
            disabled={loading || !isAdmin}
            required
            helperText="Required for both adding and removing co-parents"
          />

          <TextField
            select
            fullWidth
            label="Select Child"
            value={selectedChild}
            onChange={(e) => setSelectedChild(e.target.value)}
            margin="normal"
            disabled={loading || !isAdmin}
            required={false}
            SelectProps={{
              native: true
            }}
            helperText="Required only when adding a co-parent (not needed for removal)"
          >
            <option value="">Select a child</option>
            {children.map((child) => (
              <option key={child.id} value={child.id}>
                {child.name}
              </option>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button 
            onClick={handleRemoveCoParent} 
            color="error" 
            disabled={loading || !coParentEmail || !isAdmin}
            startIcon={loading ? <CircularProgress size={20} /> : null}
            variant="outlined"
          >
            Remove Co-Parent
          </Button>
          <Button 
            onClick={handleDirectCoParentSetup} 
            color="primary" 
            disabled={loading || !coParentEmail || !selectedChild || !isAdmin}
            startIcon={loading ? <CircularProgress size={20} /> : null}
            variant="contained"
          >
            Setup Co-Parent
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
} 