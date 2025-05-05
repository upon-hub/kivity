import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Typography,
  Paper,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
  Chip
} from '@mui/material';
import { BuildRounded, Engineering } from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { getUserProfile } from '../../services/userService';
import { getChildProfiles } from '../../services/childProfileService';
import {
  doc,
  updateDoc,
  collection,
  getDocs,
  query,
  where,
  serverTimestamp,
  getDoc,
  arrayRemove,
  arrayUnion
} from 'firebase/firestore';
import { db } from '../../config/firebase';
import { Child } from '../../types/child';
import { getSentInvitations, getReceivedInvitations } from '../../services/coParentService';
import { CoParentEntry } from '../../types/coParent';

type CoParentRepairType = 'all' | 'specific';

const CoParentRepairTool = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [children, setChildren] = useState<Child[]>([]);
  const [repairType, setRepairType] = useState<CoParentRepairType>('all');
  const [hasCoParents, setHasCoParents] = useState(false);
  const [hasCoParentInvitations, setHasCoParentInvitations] = useState(false);
  const [logMessages, setLogMessages] = useState<any[]>([]);

  const addLog = (message: string, type: 'info' | 'warning' | 'error' | 'success' = 'info') => {
    console.log(`[RepairTool] ${type.toUpperCase()}: ${message}`);
    setLogMessages(prev => [...prev, { message, type, timestamp: new Date() }]);
  };

  // Fetch user's children and check for co-parent relationships
  const fetchData = async () => {
    if (!user) return;
    try {
      // Get children
      const childProfiles = await getChildProfiles(user.uid);
      if (childProfiles) {
        setChildren(childProfiles);
      }

      // Check for co-parent relationships in user profile
      const userProfile = await getUserProfile(user.uid);
      if (userProfile && userProfile.coParents && userProfile.coParents.length > 0) {
        setHasCoParents(true);
        console.log(`Found ${userProfile.coParents.length} co-parent relationships`);
      } else {
        setHasCoParents(false);
      }

      // Check for accepted invitations - either sent or received
      const sentInvitations = await getSentInvitations(user.uid);
      const receivedInvitations = await getReceivedInvitations(user.email || '');
      
      const acceptedInvitations = [
        ...sentInvitations.filter(inv => inv.status === 'accepted'),
        ...receivedInvitations.filter(inv => inv.status === 'accepted')
      ];
      
      if (acceptedInvitations.length > 0) {
        setHasCoParentInvitations(true);
        console.log(`Found ${acceptedInvitations.length} accepted co-parent invitations`);
      } else {
        setHasCoParentInvitations(false);
      }

    } catch (error: any) {
      console.error('Error fetching data:', error);
    }
  };

  useEffect(() => {
    if (open) {
      fetchData();
    }
  }, [open, user]);

  const handleOpen = () => {
    setOpen(true);
    setError(null);
    setSuccess(null);
  };

  const handleClose = () => {
    setOpen(false);
  };

  const handleRepairAllCoParentRelationships = async () => {
    if (!user) return;
    
    setLoading(true);
    setError(null);
    setSuccess(null);
    
    try {
      // 1. Get current user profile
      const userProfile = await getUserProfile(user.uid);
      if (!userProfile) {
        throw new Error('User profile not found');
      }
      
      // 2. Get all children
      const childProfiles = await getChildProfiles(user.uid);
      if (!childProfiles || childProfiles.length === 0) {
        throw new Error('No children found');
      }
      
      const allChildIds = childProfiles.map(child => child.id!);
      console.log('Found children:', allChildIds);
      
      // 3. Get all co-parent relationships
      // 3a. First check user profile for existing co-parents
      let coParents = userProfile.coParents || [];
      
      // 3b. Then check for accepted invitations
      const sentInvitations = await getSentInvitations(user.uid);
      const receivedInvitations = await getReceivedInvitations(user.email || '');
      
      const acceptedInvitations = [
        ...sentInvitations.filter(inv => inv.status === 'accepted'),
        ...receivedInvitations.filter(inv => inv.status === 'accepted')
      ];
      
      // Add more detailed logging for accepted invitations
      console.log(`\nFound ${acceptedInvitations.length} accepted invitations:`);
      acceptedInvitations.forEach((invitation, index) => {
        console.log(`[Invitation ${index + 1}]`);
        console.log(`  Sender: ${invitation.senderEmail} (${invitation.senderId})`);
        console.log(`  Recipient: ${invitation.recipientEmail}`);
        console.log(`  Child: ${invitation.childName} (${invitation.childId})`);
        console.log(`  Status: ${invitation.status}`);
        console.log(`  Updated At: ${invitation.updatedAt}`);
      });
      
      // Add a special step to ensure user accounts exist for all participants
      console.log('\n[Step 2a] Verifying user accounts exist...');
      
      // For each invitation recipient, verify they have an account
      for (const invitation of acceptedInvitations) {
        let recipientId;
        
        // Check if it's an invitation sent by the current user
        if (invitation.senderId === user.uid) {
          // Look up recipient's user account by email
          const recipientQuery = query(collection(db, 'users'), where('email', '==', invitation.recipientEmail));
          const recipientSnapshot = await getDocs(recipientQuery);
          
          if (recipientSnapshot.empty) {
            console.warn(`No user account found for recipient email: ${invitation.recipientEmail}`);
            continue;
          }
          
          recipientId = recipientSnapshot.docs[0].id;
          console.log(`Confirmed user account exists for recipient: ${invitation.recipientEmail} (${recipientId})`);
        } 
        // Check if it's an invitation received by the current user
        else {
          // The sender is the other person in the relationship
          recipientId = invitation.senderId;
          console.log(`Confirmed sender exists: ${invitation.senderEmail} (${recipientId})`);
        }
        
        // Verify the child profile still exists
        const childRef = doc(db, 'childProfiles', invitation.childId);
        const childDoc = await getDoc(childRef);
        if (!childDoc.exists()) {
          console.warn(`Child profile no longer exists: ${invitation.childName} (${invitation.childId})`);
          continue;
        }
        console.log(`Confirmed child profile exists: ${invitation.childName} (${invitation.childId})`);
      }
      
      // Enhance the co-parent array processing
      console.log('\n[Step 2b] Checking current co-parent entries...');
      if (!userProfile.coParents || !Array.isArray(userProfile.coParents)) {
        console.log('User has no coParents array, will initialize one');
        await updateDoc(doc(db, 'users', user.uid), { coParents: [] });
        userProfile.coParents = [];
      } else {
        console.log(`User has ${userProfile.coParents.length} co-parent entries:`);
        userProfile.coParents.forEach((cp: any, index: number) => {
          console.log(`[Co-Parent ${index + 1}]`);
          console.log(`  Email: ${cp.email}`);
          console.log(`  User ID: ${cp.userId || 'missing'}`);
          console.log(`  Shared Children: ${cp.sharedChildren?.length || 0} children`);
          console.log(`  Since: ${cp.since || 'unknown'}`);
        });
      }
      
      // Add a specific step to create/update co-parent entries from invitations
      console.log('\n[Step 3] Creating missing co-parent relationships from accepted invitations...');
      
      // Track repairs made
      let relationshipsRepaired = 0;
      
      // For each accepted invitation...
      for (const invitation of acceptedInvitations) {
        try {
          // Determine the other person in the relationship
          let otherPersonId: string | undefined;
          let otherPersonEmail: string | undefined;
          let direction: 'user_to_coparent' | 'coparent_to_user' | undefined;
          
          if (invitation.senderId === user.uid) {
            // Current user sent invitation
            direction = 'user_to_coparent';
            otherPersonEmail = invitation.recipientEmail;
            // Find recipient's user ID from email
            const recipientQuery = query(collection(db, 'users'), where('email', '==', invitation.recipientEmail));
            const recipientSnapshot = await getDocs(recipientQuery);
            if (!recipientSnapshot.empty) {
                otherPersonId = recipientSnapshot.docs[0].id;
            } else {
                addLog(`Could not find user ID for recipient email ${invitation.recipientEmail}. Skipping invitation.`, 'warning');
                continue; // Skip this invitation if recipient ID not found
            }
          } else {
            // Current user received invitation
            direction = 'coparent_to_user';
            otherPersonId = invitation.senderId;
            otherPersonEmail = invitation.senderEmail;
          }
          
          if (!otherPersonId || !otherPersonEmail) {
             addLog(`Could not determine the other person for invitation ID ${invitation.id}. Skipping.`, 'warning');
             continue; // Skip if other person cannot be determined
          }
          
          addLog(`Processing ${direction} invitation with ${otherPersonEmail} (${otherPersonId})`);
          
          // Get profiles
          const userProfile = await getUserProfile(user.uid);
          const otherProfile = await getUserProfile(otherPersonId);
          
          if (!userProfile || !otherProfile) {
            addLog(`Could not fetch profiles for relationship between ${user.uid} and ${otherPersonId}. Skipping.`, 'error');
            continue; // Skip if profiles cannot be fetched
          }

          // --- Sync Logic --- 
          const now = new Date().toISOString();
          
          // Assume we want to share ALL children of the ORIGINAL parent
          let originalParentId: string;
          let originalParentChildrenIds: string[];

          if (direction === 'user_to_coparent') { // Current user is the original parent
            originalParentId = user.uid;
            const childrenData = await getChildProfiles(originalParentId);
            originalParentChildrenIds = childrenData.map(c => c.id).filter((id): id is string => !!id);
          } else { // Other person is the original parent
            originalParentId = otherPersonId;
            const childrenData = await getChildProfiles(originalParentId);
            originalParentChildrenIds = childrenData.map(c => c.id).filter((id): id is string => !!id);
          }

          addLog(`Original parent (${originalParentId}) has ${originalParentChildrenIds.length} children to share.`);

          // 1. Update entry in current user's profile
          const userRef = doc(db, 'users', user.uid);
          let currentUserCoParents: CoParentEntry[] = (userProfile.coParents || []) as CoParentEntry[];
          const existingUserEntryIndex = currentUserCoParents.findIndex(cp => cp.userId === otherPersonId);
          const entryForUser: CoParentEntry = {
            userId: otherPersonId,
            email: otherPersonEmail,
            name: `${otherProfile.firstName || ''} ${otherProfile.lastName || ''}`.trim() || otherPersonEmail,
            sharedChildren: originalParentChildrenIds, 
            since: existingUserEntryIndex !== -1 ? currentUserCoParents[existingUserEntryIndex].since : now,
          };
          if (existingUserEntryIndex !== -1) {
             currentUserCoParents.splice(existingUserEntryIndex, 1); // Remove old
          }
          currentUserCoParents.push(entryForUser); // Add new/updated
          await updateDoc(userRef, { coParents: currentUserCoParents });
          addLog(`Updated co-parent entry in current user (${user.uid}) profile for ${otherPersonEmail}`);

          // 2. Update entry in other person's profile
          const otherRef = doc(db, 'users', otherPersonId);
          let otherUserCoParents: CoParentEntry[] = (otherProfile.coParents || []) as CoParentEntry[];
          const existingOtherEntryIndex = otherUserCoParents.findIndex(cp => cp.userId === user.uid);
          const entryForOther: CoParentEntry = {
            userId: user.uid,
            email: userProfile.email,
            name: `${userProfile.firstName || ''} ${userProfile.lastName || ''}`.trim() || userProfile.email,
            sharedChildren: originalParentChildrenIds, 
            since: existingOtherEntryIndex !== -1 ? otherUserCoParents[existingOtherEntryIndex].since : now,
          };
          if (existingOtherEntryIndex !== -1) {
             otherUserCoParents.splice(existingOtherEntryIndex, 1); // Remove old
          }
           otherUserCoParents.push(entryForOther); // Add new/updated
          await updateDoc(otherRef, { coParents: otherUserCoParents });
          addLog(`Updated co-parent entry in other user (${otherPersonId}) profile for ${userProfile.email}`);

          // --- Update Invitation Status (optional but good practice) ---
          // Find relevant accepted invitations and mark them (or just log)

          relationshipsRepaired++;
          addLog(`Successfully repaired co-parent relationship with ${otherPersonEmail}`);
        } catch (error) {
          addLog(`Error repairing relationship for invitation: ${error}`, 'error'); // Use addLog for errors too
        }
      }
      
      addLog(`Repair completed: ${relationshipsRepaired} relationships fixed`);
      
      if (relationshipsRepaired > 0) {
        setSuccess(`Successfully repaired ${relationshipsRepaired} co-parent relationships. Please refresh the page to see changes.`);
        setTimeout(() => window.location.reload(), 3000);
      } else {
        setError('No co-parent relationships were repaired. Please try again.');
      }
    } catch (error: any) {
      console.error('Error repairing co-parent relationships:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <>
      <Button
        variant="outlined"
        color="warning"
        startIcon={<BuildRounded />}
        onClick={handleOpen}
        sx={{ my: 1 }}
      >
        Repair Co-Parent Access
      </Button>
      
      <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
        <DialogTitle>Co-Parent Access Repair Tool</DialogTitle>
        <DialogContent>
          <Typography paragraph color="error" sx={{ fontWeight: 'bold' }}>
            This tool fixes access issues with co-parent relationships. Use it if co-parents cannot access shared children.
          </Typography>
          
          <Typography paragraph sx={{ mt: 2 }}>
            Missing or insufficient permissions error can occur when co-parent relationships are not set up correctly. 
            Firebase security rules require both users in a co-parent relationship to list each other in their user profiles.
          </Typography>
          
          <Typography paragraph variant="body2" color="text.secondary">
            This tool attempts to repair all co-parent relationships automatically. It will:
            <br />1. Find all your accepted co-parent invitations
            <br />2. Update your profile with correct co-parent entries
            <br />3. Update the other parent's profile (if permissions allow)
            <br />
            <br />If you're still having issues after using this tool, both parents may need to run the repair.
          </Typography>
          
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
          
          {!hasCoParents && !hasCoParentInvitations && (
            <Alert severity="info" sx={{ my: 2 }}>
              No co-parents found to repair
            </Alert>
          )}
          
          {children.length > 0 && (
            <Paper sx={{ p: 2, mt: 2 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>
                Your children that will be shared:
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {children.map((child) => (
                  <Chip 
                    key={child.id} 
                    label={child.name}
                    color="primary"
                  />
                ))}
              </Box>
            </Paper>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="primary"
            onClick={handleRepairAllCoParentRelationships}
            disabled={loading || children.length === 0}
          >
            {loading ? <CircularProgress size={24} /> : 'Repair All Co-Parent Relationships'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default CoParentRepairTool; 