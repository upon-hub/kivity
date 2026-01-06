import React, { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  Divider,
  Grid,
  Paper,
  TextField,
  Typography,
  Alert,
  List,
  ListItem,
  ListItemText
} from '@mui/material';
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  arrayUnion,
  arrayRemove
} from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { getUserProfile } from '../../services/userService';
import { CoParentInvitation, CoParentEntry } from '../../types/coParent';

/**
 * A specialized tool for diagnosing and fixing co-parent relationship issues
 */
const CoParentDiagnostics: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [results, setResults] = useState<any[]>([]);
  const [coParentEmail, setCoParentEmail] = useState('');
  const [diagnosisComplete, setDiagnosisComplete] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [coParentProfile, setCoParentProfile] = useState<any>(null);

  // Reset state
  const resetState = () => {
    setError(null);
    setSuccess(null);
    setResults([]);
    setDiagnosisComplete(false);
    setUserProfile(null);
    setCoParentProfile(null);
  };

  // Log message to results
  const addLog = (message: string, type: 'info' | 'warning' | 'error' | 'success' = 'info') => {
    setResults(prev => [...prev, { message, type, timestamp: new Date() }]);
  };

  // Run diagnostics on a specific co-parent relationship
  const runDiagnostics = async () => {
    if (!user) return;
    if (!coParentEmail) {
      setError('Please enter a co-parent email address');
      return;
    }

    resetState();
    setLoading(true);

    try {
      addLog(`Starting diagnostics for co-parent relationship with: ${coParentEmail}`, 'info');

      // Step 1: Get current user profile
      addLog('Step 1: Loading user profiles...', 'info');
      const currentUserProfile = await getUserProfile(user.uid);
      
      if (!currentUserProfile) {
        addLog('Current user profile not found', 'error');
        throw new Error('User profile not found');
      }
      
      setUserProfile(currentUserProfile);
      addLog(`Found current user profile: ${currentUserProfile.email}`, 'success');

      // Step 2: Find co-parent user by email
      const coParentQuery = query(
        collection(db, 'users'),
        where('email', '==', coParentEmail)
      );
      const coParentSnapshot = await getDocs(coParentQuery);

      if (coParentSnapshot.empty) {
        addLog(`No user found with email ${coParentEmail}`, 'error');
        throw new Error(`No user found with email ${coParentEmail}`);
      }

      const coParentDoc = coParentSnapshot.docs[0];
      const coParentId = coParentDoc.id;
      const coParentData = coParentDoc.data();
      
      // Get full co-parent profile
      const coParentProfile = await getUserProfile(coParentId);
      if (!coParentProfile) {
        addLog(`Co-parent profile not found for ID: ${coParentId}`, 'error');
        throw new Error('Co-parent profile not found');
      }
      
      setCoParentProfile(coParentProfile);
      addLog(`Found co-parent profile: ${coParentProfile.email}`, 'success');

      // Step 3: Check if co-parent exists in user's profile
      addLog('Step 3: Checking co-parent entries in both profiles...', 'info');
      
      // Check current user's coParents array
      let userHasCoParent = false;
      let userCoParentEntry = null;
      
      if (currentUserProfile.coParents && Array.isArray(currentUserProfile.coParents)) {
        userCoParentEntry = currentUserProfile.coParents.find((cp: any) => cp.userId === coParentId);
        userHasCoParent = !!userCoParentEntry;
        
        if (userHasCoParent) {
          addLog(`Current user has co-parent entry for ${coParentEmail}`, 'success');
          addLog(`Shared children: ${userCoParentEntry.sharedChildren?.length || 0}`, 'info');
        } else {
          addLog(`Current user does not have a co-parent entry for ${coParentEmail}`, 'warning');
        }
      } else {
        addLog('Current user has no coParents array', 'warning');
      }
      
      // Check co-parent's coParents array
      let coParentHasUser = false;
      let coParentUserEntry = null;
      
      if (coParentProfile.coParents && Array.isArray(coParentProfile.coParents)) {
        coParentUserEntry = coParentProfile.coParents.find((cp: any) => cp.userId === user.uid);
        coParentHasUser = !!coParentUserEntry;
        
        if (coParentHasUser) {
          addLog(`Co-parent has user entry for ${currentUserProfile.email}`, 'success');
          addLog(`Shared children: ${coParentUserEntry.sharedChildren?.length || 0}`, 'info');
        } else {
          addLog(`Co-parent does not have a user entry for ${currentUserProfile.email}`, 'warning');
        }
      } else {
        addLog('Co-parent has no coParents array', 'warning');
      }
      
      // Step 4: Check for accepted invitations between users
      addLog('Step 4: Checking for accepted invitations...', 'info');
      
      // Check for invitations where current user is sender
      const sentInvitationsQuery = query(
        collection(db, 'coParentInvitations'),
        where('senderId', '==', user.uid),
        where('recipientEmail', '==', coParentEmail),
        where('status', '==', 'accepted')
      );
      const sentInvitationsSnapshot = await getDocs(sentInvitationsQuery);
      
      const sentInvitations = sentInvitationsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data() as any
      })) as CoParentInvitation[];
      
      // Check for invitations where current user is recipient
      const receivedInvitationsQuery = query(
        collection(db, 'coParentInvitations'),
        where('recipientEmail', '==', currentUserProfile.email),
        where('senderId', '==', coParentId),
        where('status', '==', 'accepted')
      );
      const receivedInvitationsSnapshot = await getDocs(receivedInvitationsQuery);
      
      const receivedInvitations = receivedInvitationsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data() as any
      })) as CoParentInvitation[];
      
      // Combine and filter invitations
      const allInvitations: CoParentInvitation[] = [
        ...sentInvitations,
        ...receivedInvitations
      ].filter(inv => 
        (inv.senderId === user.uid && inv.recipientEmail === coParentEmail) ||
        (inv.recipientEmail === currentUserProfile.email && inv.senderId === coParentId)
      );

      const acceptedInvitations = allInvitations.filter(inv => inv.status === 'accepted');

      addLog(`Found ${allInvitations.length} total invitations between users`, 'info');
      addLog(`Found ${acceptedInvitations.length} accepted invitations`, 'info');

      if (acceptedInvitations.length > 0) {
        addLog('Accepted invitation details:', 'info');
        acceptedInvitations.forEach((invitation, index) => {
          // Ensure invitation has the correct type before accessing childId
          addLog(`Invitation ${index + 1}: Child ID ${invitation.childId}, Status: ${invitation.status}`, 'info');
        });
      } else {
        addLog('No accepted invitations found between these users', 'warning');
      }
      
      // Collect all unique child IDs from *accepted* invitations
      const acceptedChildIds = Array.from(new Set(acceptedInvitations.map(inv => inv.childId)));
      addLog(`Unique child IDs from accepted invitations: ${acceptedChildIds.join(', ') || 'None'}`, 'info');

      // Overall diagnosis
      addLog('Diagnosis summary:', 'info');
      
      if (!userHasCoParent && !coParentHasUser) {
        if (acceptedInvitations.length > 0) {
          addLog('ISSUE: Invitations are accepted but no co-parent relationship exists in either profile', 'error');
        } else {
          addLog('No co-parent relationship exists and no accepted invitations found', 'warning');
        }
      } else if (userHasCoParent && !coParentHasUser) {
        addLog('ISSUE: One-sided relationship - current user has co-parent entry but co-parent does not have user entry', 'error');
      } else if (!userHasCoParent && coParentHasUser) {
        addLog('ISSUE: One-sided relationship - co-parent has user entry but current user does not have co-parent entry', 'error');
      } else {
        // Both have entries, check if shared children match
        const userSharedChildren = userCoParentEntry?.sharedChildren || [];
        const coParentSharedChildren = coParentUserEntry?.sharedChildren || [];
        
        const mismatchedChildren = userSharedChildren.filter((childId: string) => 
          !coParentSharedChildren.includes(childId));
        
        if (mismatchedChildren.length > 0) {
          addLog(`ISSUE: Mismatched shared children between user and co-parent profiles`, 'error');
        } else {
          addLog('Co-parent relationship appears to be correctly set up in both profiles', 'success');
        }
      }
      
      setDiagnosisComplete(true);
      setSuccess('Diagnostics completed successfully');
      
    } catch (error: any) {
      console.error('Error running diagnostics:', error);
      setError(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Fix the co-parent relationship based on diagnostic results
  const fixRelationship = async () => {
    if (!user || !userProfile || !coParentProfile) return;
    
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      addLog('Starting to fix co-parent relationship...', 'info');
      
      // Get all accepted invitations again to ensure we have the most current data
      const sentInvitationsQuery = query(
        collection(db, 'coParentInvitations'),
        where('senderId', '==', user.uid),
        where('recipientEmail', '==', coParentEmail),
        where('status', '==', 'accepted')
      );
      const sentInvitationsSnapshot = await getDocs(sentInvitationsQuery);
      
      const sentInvitations = sentInvitationsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data() as any
      })) as CoParentInvitation[];
      
      const receivedInvitationsQuery = query(
        collection(db, 'coParentInvitations'),
        where('recipientEmail', '==', userProfile.email),
        where('senderId', '==', coParentProfile.id),
        where('status', '==', 'accepted')
      );
      const receivedInvitationsSnapshot = await getDocs(receivedInvitationsQuery);
      
      const receivedInvitations = receivedInvitationsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data() as any
      })) as CoParentInvitation[];
      
      const allInvitations: CoParentInvitation[] = [...sentInvitations, ...receivedInvitations];
      const acceptedInvitationsInFix = allInvitations.filter(inv => inv.status === 'accepted');
      
      if (acceptedInvitationsInFix.length === 0) {
        addLog('No accepted invitations found to base the relationship on', 'error');
        throw new Error('No accepted invitations found');
      }
      
      // Collect all unique child IDs from *accepted* invitations found during the fix process
      const acceptedChildIds = Array.from(new Set(acceptedInvitationsInFix.map((inv: CoParentInvitation) => inv.childId)));
      addLog(`Unique child IDs from accepted invitations: ${acceptedChildIds.join(', ') || 'None'}`, 'info');
      
      // Get existing co-parent entries or create new ones
      const existingUserCoParentEntry = userProfile.coParents?.find((cp: any) => cp.userId === coParentProfile.id);
      const existingCoParentUserEntry = coParentProfile.coParents?.find((cp: any) => cp.userId === user.uid);
      
      // Create updated entries
      const now = new Date().toISOString();
      
      // Entry for current user's profile
      const updatedUserCoParentEntry = {
        userId: coParentProfile.id,
        email: coParentProfile.email,
        name: `${coParentProfile.firstName || ''} ${coParentProfile.lastName || ''}`.trim() || coParentProfile.email,
        sharedChildren: acceptedChildIds,
        since: existingUserCoParentEntry?.since || now
      };
      
      // Entry for co-parent's profile
      const updatedCoParentUserEntry = {
        userId: user.uid,
        email: userProfile.email,
        name: `${userProfile.firstName || ''} ${userProfile.lastName || ''}`.trim() || userProfile.email,
        sharedChildren: acceptedChildIds,
        since: existingCoParentUserEntry?.since || now
      };
      
      // Update current user's profile
      const userRef = doc(db, 'users', user.uid);
      
      // Remove existing entry if it exists
      if (existingUserCoParentEntry) {
        addLog('Removing outdated co-parent entry from user profile', 'info');
        await updateDoc(userRef, {
          coParents: arrayRemove(existingUserCoParentEntry)
        });
      }
      
      // Add updated entry
      addLog('Adding updated co-parent entry to user profile', 'info');
      await updateDoc(userRef, {
        coParents: arrayUnion(updatedUserCoParentEntry)
      });
      
      // Update co-parent's profile
      const coParentRef = doc(db, 'users', coParentProfile.id);
      
      // Remove existing entry if it exists
      if (existingCoParentUserEntry) {
        addLog('Removing outdated user entry from co-parent profile', 'info');
        await updateDoc(coParentRef, {
          coParents: arrayRemove(existingCoParentUserEntry)
        });
      }
      
      // Add updated entry
      addLog('Adding updated user entry to co-parent profile', 'info');
      await updateDoc(coParentRef, {
        coParents: arrayUnion(updatedCoParentUserEntry)
      });
      
      addLog('Co-parent relationship fixed successfully!', 'success');
      setSuccess('Co-parent relationship fixed successfully! Please refresh the page to see the changes.');
      
    } catch (error: any) {
      console.error('Error fixing relationship:', error);
      setError(`Error: ${error.message}`);
      addLog(`Failed to fix relationship: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>
        Co-Parent Relationship Diagnostics
      </Typography>
      
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="body1" paragraph>
          This tool helps diagnose and fix issues with co-parent relationships.
          Enter the email address of the co-parent to check the status of your relationship.
        </Typography>
        
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={8}>
            <TextField
              fullWidth
              label="Co-Parent Email"
              value={coParentEmail}
              onChange={(e) => setCoParentEmail(e.target.value)}
              disabled={loading}
              variant="outlined"
            />
          </Grid>
          <Grid item xs={12} sm={4}>
            <Button 
              fullWidth
              variant="contained" 
              color="primary"
              onClick={runDiagnostics}
              disabled={loading || !coParentEmail}
            >
              {loading ? <CircularProgress size={24} /> : 'Run Diagnostics'}
            </Button>
          </Grid>
        </Grid>
      </Paper>
      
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
      
      {results.length > 0 && (
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Diagnostic Results
          </Typography>
          
          <List>
            {results.map((log, index) => (
              <ListItem key={index}>
                <ListItemText 
                  primary={log.message}
                  sx={{ 
                    color: log.type === 'error' ? 'error.main' : 
                           log.type === 'warning' ? 'warning.main' : 
                           log.type === 'success' ? 'success.main' : 'text.primary' 
                  }}
                />
              </ListItem>
            ))}
          </List>
        </Paper>
      )}
      
      {diagnosisComplete && (
        <Box textAlign="center" mt={3}>
          <Button 
            variant="contained" 
            color="secondary"
            onClick={fixRelationship}
            disabled={loading}
            size="large"
          >
            {loading ? <CircularProgress size={24} /> : 'Fix Relationship'}
          </Button>
          <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
            This will repair the co-parent relationship based on the diagnostic results
          </Typography>
        </Box>
      )}
    </Container>
  );
};

export default CoParentDiagnostics; 