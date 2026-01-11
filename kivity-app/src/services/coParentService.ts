import {
  db,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  collection,
  query,
  where,
  serverTimestamp,
  Timestamp,
  arrayUnion,
  arrayRemove,
  functions,
  httpsCallable,
  writeBatch,
  onSnapshot
} from '../config/firebase';
import { getUserProfile } from './userService';
import { getChildProfile, getChildProfiles } from './childProfileService';
import { generateInviteToken } from '../utils/tokenUtils';
import { CoParentInvitation, CoParentInvitationFormData, CoParentEntry, CoParent } from '../types/coParent';
import { UserProfile } from '../types/user';
import { logger } from '../utils/logger';

const INVITATIONS_COLLECTION = 'coParentInvitations';

/**
 * Helper function to convert Firestore document to CoParentInvitation
 */
const docToInvitation = (doc: any): CoParentInvitation => {
  const data = doc.data();
  return {
    id: doc.id,
    senderId: data.senderId,
    senderEmail: data.senderEmail,
    senderName: data.senderName,
    recipientEmail: data.recipientEmail,
    childId: data.childId,
    childName: data.childName,
    status: data.status,
    createdAt: data.createdAt instanceof Timestamp ? 
      data.createdAt.toDate() : new Date(data.createdAt),
    updatedAt: data.updatedAt instanceof Timestamp ? 
      data.updatedAt.toDate() : new Date(data.updatedAt)
  };
};

/**
 * Create a new co-parent invitation
 */
export const createInvitation = async (
  formData: CoParentInvitationFormData,
  senderName: string,
  senderEmail: string,
  senderId: string,
  childName: string
): Promise<string> => {
  try {
    // Normalize recipient email for consistent matching
    const normalizedRecipientEmail = formData.recipientEmail.toLowerCase().trim();
    
    // Check if there's already a pending invitation for this child and recipient
    const existingInvitations = await getDocs(
      query(
        collection(db, INVITATIONS_COLLECTION),
        where('childId', '==', formData.childId),
        where('recipientEmail', '==', normalizedRecipientEmail),
        where('status', '==', 'pending')
      )
    );

    if (!existingInvitations.empty) {
      throw new Error('An invitation for this child and recipient already exists');
    }

    const now = new Date();
    // Normalize emails to lowercase for consistent matching
    const normalizedRecipientEmail = formData.recipientEmail.toLowerCase().trim();
    const normalizedSenderEmail = senderEmail.toLowerCase().trim();
    
    const invitation: Omit<CoParentInvitation, 'id'> = {
      senderId,
      senderEmail: normalizedSenderEmail,
      senderName,
      recipientEmail: normalizedRecipientEmail,
      childId: formData.childId,
      childName,
      status: 'pending',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    };

    const docRef = await addDoc(collection(db, INVITATIONS_COLLECTION), {
      ...invitation,
      createdAt: Timestamp.fromDate(now),
      updatedAt: Timestamp.fromDate(now)
    });

    return docRef.id;
  } catch (error) {
    logger.error('Error creating co-parent invitation', error);
    throw error;
  }
};

/**
 * Get all pending invitations sent by a user
 * Simplified version without complex deduplication
 */
export const getSentInvitations = async (userId: string): Promise<CoParentInvitation[]> => {
  try {
    logger.debug('Getting sent invitations for user', { userId });

    const q = query(
      collection(db, INVITATIONS_COLLECTION),
      where('senderId', '==', userId)
    );
    const querySnapshot = await getDocs(q);

    logger.debug('Sent invitations query result', {
      userId,
      count: querySnapshot.docs.length
    });

    // Convert to invitation objects
    const invitations = querySnapshot.docs.map(docToInvitation);

    // Simple filtering: only exclude 'removed' status
    // Sort by date descending (newest first)
    return invitations
      .filter(inv => inv.status !== 'removed')
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  } catch (error) {
    logger.error('Error getting sent invitations', error, { userId });
    throw new Error(`Failed to load sent invitations: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

/**
 * Get all invitations received by a user's email
 * Simplified version without complex deduplication
 */
export const getReceivedInvitations = async (userEmail: string): Promise<CoParentInvitation[]> => {
  try {
    logger.debug('Getting received invitations for email', { userEmail });

    const q = query(
      collection(db, INVITATIONS_COLLECTION),
      where('recipientEmail', '==', userEmail)
    );
    const querySnapshot = await getDocs(q);

    logger.debug('Received invitations query result', {
      userEmail,
      count: querySnapshot.docs.length
    });

    // Convert to invitation objects
    const invitations = querySnapshot.docs.map(docToInvitation);

    // Simple filtering: only exclude 'removed' status
    // Show pending invitations first, then others sorted by date
    return invitations
      .filter(inv => inv.status !== 'removed')
      .sort((a, b) => {
        // Pending invitations first
        if (a.status === 'pending' && b.status !== 'pending') return -1;
        if (a.status !== 'pending' && b.status === 'pending') return 1;
        // Then by date descending
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

  } catch (error) {
    logger.error('Error getting received invitations', error, { userEmail });
    throw new Error(`Failed to load received invitations: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

/**
 * Subscribe to real-time updates for sent invitations
 * Returns an unsubscribe function to stop listening
 */
export const subscribeToSentInvitations = (
  userId: string,
  onUpdate: (invitations: CoParentInvitation[]) => void,
  onError?: (error: Error) => void
): (() => void) => {
  try {
    logger.debug('Setting up real-time listener for sent invitations', { userId });

    const q = query(
      collection(db, INVITATIONS_COLLECTION),
      where('senderId', '==', userId)
    );

    // Use onSnapshot for real-time updates
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const invitations = snapshot.docs
          .map(docToInvitation)
          .filter(inv => inv.status !== 'removed')
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

        logger.debug('Sent invitations updated via real-time listener', {
          userId,
          count: invitations.length
        });

        onUpdate(invitations);
      },
      (error) => {
        logger.error('Error in sent invitations listener', error, { userId });
        if (onError) {
          onError(error as Error);
        }
      }
    );

    return unsubscribe;
  } catch (error) {
    logger.error('Error setting up sent invitations listener', error, { userId });
    if (onError) {
      onError(error as Error);
    }
    return () => {}; // Return empty unsubscribe function
  }
};

/**
 * Subscribe to real-time updates for received invitations
 * Returns an unsubscribe function to stop listening
 */
export const subscribeToReceivedInvitations = (
  userEmail: string,
  onUpdate: (invitations: CoParentInvitation[]) => void,
  onError?: (error: Error) => void
): (() => void) => {
  try {
    logger.debug('Setting up real-time listener for received invitations', { userEmail });

    const q = query(
      collection(db, INVITATIONS_COLLECTION),
      where('recipientEmail', '==', userEmail)
    );

    // Use onSnapshot for real-time updates
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const invitations = snapshot.docs
          .map(docToInvitation)
          .filter(inv => inv.status !== 'removed')
          .sort((a, b) => {
            // Pending invitations first
            if (a.status === 'pending' && b.status !== 'pending') return -1;
            if (a.status !== 'pending' && b.status === 'pending') return 1;
            // Then by date descending
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          });

        logger.debug('Received invitations updated via real-time listener', {
          userEmail,
          count: invitations.length,
          pendingCount: invitations.filter(inv => inv.status === 'pending').length
        });

        onUpdate(invitations);
      },
      (error) => {
        logger.error('Error in received invitations listener', error, { userEmail });
        if (onError) {
          onError(error as Error);
        }
      }
    );

    return unsubscribe;
  } catch (error) {
    logger.error('Error setting up received invitations listener', error, { userEmail });
    if (onError) {
      onError(error as Error);
    }
    return () => {}; // Return empty unsubscribe function
  }
};

/**
 * Update invitation status
 */
export const updateInvitationStatus = async (
  invitationId: string,
  status: 'accepted' | 'rejected'
): Promise<void> => {
  try {
    logger.debug(`Updating invitation status`, { invitationId, status });
    const invitationRef = doc(db, INVITATIONS_COLLECTION, invitationId);
    const invitationDoc = await getDoc(invitationRef);
    
    if (!invitationDoc.exists()) {
      throw new Error('Invitation not found');
    }

    const invitation = docToInvitation(invitationDoc);
    const now = new Date();

    await updateDoc(invitationRef, {
      status,
      updatedAt: Timestamp.fromDate(now)
    });

    if (status === 'accepted') {
      logger.debug('Invitation accepted, establishing co-parent relationship');
      
      const recipientProfile = await getUserProfile(invitation.recipientEmail);
      const senderProfile = await getUserProfile(invitation.senderId); // Original Parent

      if (!recipientProfile || !senderProfile) {
        throw new Error(`User profiles not found. Sender: ${!!senderProfile}, Recipient: ${!!recipientProfile}`);
      }
      if (!recipientProfile.id) {
        throw new Error('Recipient profile has no ID. Ensure user is properly authenticated.');
      }

      logger.debug('Establishing relationship between users', {
        senderId: invitation.senderId,
        senderEmail: invitation.senderEmail,
        recipientId: recipientProfile.id,
        recipientEmail: recipientProfile.email
      });

      // Get ALL children owned by the original parent (sender)
      const senderChildren = await getChildProfiles(invitation.senderId);
      const senderChildIds = senderChildren.map(child => child.id).filter((id): id is string => !!id);
      logger.debug('Original parent children count', { senderId: invitation.senderId, childCount: senderChildIds.length });

      if (senderChildIds.length === 0) {
          logger.warn(`Original parent has no children profiles. Co-parent relationship established, but no children shared yet.`, { senderId: invitation.senderId });
          // Proceed to create the relationship entry, but sharedChildren will be empty.
          // The relationship can be updated later if children are added.
      }

      // --- Define the entries to be added/updated ---
      const recipientEntryForSender: CoParentEntry = { // Entry for co-parent in original parent's list
        userId: recipientProfile.id,
        email: recipientProfile.email,
        name: `${recipientProfile.firstName || ''} ${recipientProfile.lastName || ''}`.trim() || 'Unknown User',
        sharedChildren: senderChildIds, // Share all sender's children
        since: now.toISOString()
      };

      const senderEntryForRecipient: CoParentEntry = { // Entry for original parent in co-parent's list
        userId: invitation.senderId,
        email: invitation.senderEmail,
        name: invitation.senderName,
        sharedChildren: senderChildIds, // Share all sender's children
        since: now.toISOString()
      };

      // --- Update Sender's (Original Parent) Profile ---
      await updateCoParentInProfile(invitation.senderId, recipientEntryForSender);
      
      // --- Update Recipient's (Co-Parent) Profile ---
      await updateCoParentInProfile(recipientProfile.id, senderEntryForRecipient);

      logger.debug('Co-parent relationship successfully established for both users');
    }
  } catch (error) {
    logger.error('Error updating invitation status', error, { invitationId });
    throw error;
  }
};

/**
 * Accept a received invitation
 */
export const acceptInvitation = async (invitationId: string, recipientUserId: string): Promise<void> => {
  try {
    logger.debug('Accepting invitation', { invitationId, recipientUserId });
    return await updateInvitationStatus(invitationId, 'accepted');
  } catch (error) {
    logger.error('Error accepting invitation', error, { invitationId, recipientUserId });
    throw error;
  }
};

/**
 * Decline a received invitation
 */
export const declineInvitation = async (invitationId: string): Promise<void> => {
  try {
    logger.debug('Declining invitation', { invitationId });
    return await updateInvitationStatus(invitationId, 'rejected');
  } catch (error) {
    logger.error('Error declining invitation', error, { invitationId });
    throw error;
  }
};

/**
 * Helper function to add or update a co-parent entry in a user's profile.
 * Ensures atomicity by removing the old entry before adding the new one if it exists.
 */
const updateCoParentInProfile = async (targetUserId: string, coParentEntryToAdd: CoParentEntry): Promise<void> => {
  const targetUserRef = doc(db, 'users', targetUserId);
  try {
    logger.debug('Updating coParents for user', { targetUserId, coParentEmail: coParentEntryToAdd.email });
    
    const targetUserDoc = await getDoc(targetUserRef);
    if (!targetUserDoc.exists()) {
      throw new Error(`User profile document does not exist for ID: ${targetUserId}`);
    }
    
    const targetUserData = targetUserDoc.data();
    let currentCoParents: CoParentEntry[] = (targetUserData?.coParents || []) as CoParentEntry[];

    // Find index of existing entry for this specific co-parent (if any)
    const existingIndex = currentCoParents.findIndex((cp: CoParentEntry) => cp.userId === coParentEntryToAdd.userId);

    if (existingIndex !== -1) {
      logger.debug('Found existing entry, removing it', { coParentEmail: coParentEntryToAdd.email, targetUserId });
      // Remove the old entry
      currentCoParents.splice(existingIndex, 1);
      // Update the document with the removed entry first (to avoid issues with arrayUnion later if the entry is identical)
      // Note: This is a workaround for potential firestore limitations. A transaction might be better.
      await updateDoc(targetUserRef, { coParents: currentCoParents }); 
    }
    
    // Add the new/updated entry
    currentCoParents.push(coParentEntryToAdd);
    
    logger.debug('Adding/Updating coParent entry', { coParentEmail: coParentEntryToAdd.email, targetUserId });
    // Update with the final array
    await updateDoc(targetUserRef, { coParents: currentCoParents });

    logger.debug('Successfully updated coParents array', { targetUserId });

  } catch (error) {
     logger.error('Error updating coParents for user', error, { targetUserId, coParentEntry: coParentEntryToAdd });
     throw error; // Re-throw the error to be caught by the caller
  }
};

/**
 * Cancel a sent invitation (by the inviter)
 */
export const cancelInvitation = async (invitationId: string): Promise<void> => {
  try {
    const invitationRef = doc(db, INVITATIONS_COLLECTION, invitationId);
    await deleteDoc(invitationRef);
  } catch (error) {
    logger.error('Error canceling invitation', error, { invitationId });
    throw error;
  }
};

/**
 * User-friendly wrapper for canceling a sent invitation
 */
export const cancelSentInvitation = async (invitationId: string): Promise<void> => {
  try {
    logger.debug('Canceling sent invitation', { invitationId });
    return await cancelInvitation(invitationId);
  } catch (error) {
    logger.error('Error canceling sent invitation', error, { invitationId });
    throw error;
  }
};

/**
 * Get all co-parents for a user
 */
export const getCoParents = async (userId: string): Promise<CoParent[]> => {
  try {
    logger.debug('Getting co-parents for user', { userId });
    const userProfile = await getUserProfile(userId);
    logger.debug('User profile retrieved', { userId, hasProfile: !!userProfile });

    if (!userProfile) {
      logger.debug('No user profile found', { userId });
      return [];
    }

    logger.debug('User coParents array', { userId, hasCoParents: !!userProfile.coParents, coParents: userProfile.coParents || [] });

    return userProfile.coParents || [];
  } catch (error) {
    logger.error('Error getting co-parents', error, { userId });
    return [];
  }
};

/**
 * Get shared children between co-parents
 */
export const getSharedChildren = async (userId: string, coParentUserId: string): Promise<string[]> => {
  try {
    const userProfile = await getUserProfile(userId);
    if (!userProfile) {
      return [];
    }

    const userCoParents = userProfile.coParents || [];
    const coParentEntry = userCoParents.find((cp: CoParentEntry) => cp.userId === coParentUserId);
    
    if (!coParentEntry) {
      return [];
    }
    
    return coParentEntry.sharedChildren || [];
  } catch (error) {
    logger.error('Error getting shared children', error, { userId, coParentUserId });
    return [];
  }
};

/**
 * Update shared children between co-parents
 */
export const updateSharedChildren = async (
  userId: string, 
  coParentUserId: string, 
  childrenIds: string[]
): Promise<boolean> => {
  try {
    const [userProfile, coParentProfile] = await Promise.all([
      getUserProfile(userId),
      getUserProfile(coParentUserId)
    ]);

    if (!userProfile || !coParentProfile) {
      throw new Error('User profiles not found');
    }

    const userCoParents = userProfile.coParents || [];
    const coParentEntry = userCoParents.find((cp: CoParentEntry) => cp.userId === coParentUserId);

    if (!coParentEntry) {
      throw new Error('Co-parent relationship not found');
    }

    const updatedCoParentEntry = {
      ...coParentEntry,
      sharedChildren: childrenIds
    };

    // Update user's profile
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      coParents: arrayRemove(coParentEntry)
    });
    await updateDoc(userRef, {
      coParents: arrayUnion(updatedCoParentEntry)
    });

    // Update co-parent's profile
    const coParentCoParents = coParentProfile.coParents || [];
    const userEntry = coParentCoParents.find((cp: CoParentEntry) => cp.userId === userId);

    if (userEntry) {
      const updatedUserEntry = {
        ...userEntry,
        sharedChildren: childrenIds
      };

      const coParentRef = doc(db, 'users', coParentUserId);
      await updateDoc(coParentRef, {
        coParents: arrayRemove(userEntry)
      });
      await updateDoc(coParentRef, {
        coParents: arrayUnion(updatedUserEntry)
      });
    }

    return true;
  } catch (error) {
    logger.error('Error updating shared children', error, { userId, coParentUserId });
    throw error;
  }
};

/**
 * Remove a co-parent relationship
 * This function updates the current user's document and attempts to update invitations
 * IMPORTANT: This function now ensures both sides are properly cleaned up to prevent orphaned children access
 */
export const removeCoParent = async (userId: string, coParentUserId: string): Promise<boolean> => {
  logger.debug('Removing co-parent relationship', { userId, coParentUserId });
  try {
    // Get the current user's profile
    const userProfile = await getUserProfile(userId);
    if (!userProfile) {
      throw new Error('User profile not found');
    }

    // Get the current co-parents array
    const userCoParents = userProfile.coParents || [];

    // Find the co-parent entry to remove
    const coParentEntry = userCoParents.find((cp: CoParentEntry) => cp.userId === coParentUserId);
    if (!coParentEntry) {
      logger.warn('Co-parent entry not found in user profile', { userId, coParentUserId });
      return true; // Already removed, so consider this successful
    }

    // Store the email for invitations update
    const coParentEmail = coParentEntry.email;

    // Remove the co-parent entry from the user's profile
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      coParents: arrayRemove(coParentEntry)
    });

    logger.debug('Successfully removed co-parent from user profile', { userId, coParentUserId });
    
    // CRITICAL: Always try to remove from the other party as well to prevent orphaned children access
    // This ensures both sides are properly cleaned up
    try {
      // Get the co-parent profile
      const coParentProfile = await getUserProfile(coParentUserId);
      if (coParentProfile && coParentProfile.coParents) {
        // Find the entry for this user
        const userEntry = coParentProfile.coParents.find((cp: CoParentEntry) => cp.userId === userId);
        if (userEntry) {
          // Remove this user from the co-parent's profile
          const coParentRef = doc(db, 'users', coParentUserId);
          await updateDoc(coParentRef, {
            coParents: arrayRemove(userEntry)
          });
          logger.debug('Successfully removed user from co-parent profile', { userId, coParentUserId });
        }
      }
    } catch (error) {
      logger.warn('Could not update co-parent document directly, attempting admin cleanup', { userId, coParentUserId });

      // If direct update fails, try using admin cloud function to force cleanup
      try {
        const adminResult = await adminManageCoParent('remove', coParentUserId, undefined, undefined, userId);
        if (adminResult.success) {
          logger.debug('Successfully cleaned up co-parent relationship via admin function', { userId, coParentUserId });
        } else {
          logger.error('Admin cleanup failed', new Error(adminResult.message), { userId, coParentUserId });
        }
      } catch (adminError) {
        logger.error('Admin cleanup also failed', adminError, { userId, coParentUserId });
        // Continue execution even if this fails
      }
    }
    
    // Update invitations' status to removed
    try {
      if (coParentEmail) {
        logger.debug('Updating invitation statuses', { userId, coParentEmail });

        // Get invitations where current user is the sender
        const sentQuery = query(
          collection(db, INVITATIONS_COLLECTION),
          where('senderId', '==', userId),
          where('recipientEmail', '==', coParentEmail)
        );

        const sentSnapshots = await getDocs(sentQuery);

        // Get invitations where current user is the recipient
        const receivedQuery = query(
          collection(db, INVITATIONS_COLLECTION),
          where('recipientEmail', '==', userProfile.email),
          where('senderId', '==', coParentUserId)
        );

        const receivedSnapshots = await getDocs(receivedQuery);

        // Combine all invitations to update
        const invitationsToUpdate: { id: string }[] = [];

        sentSnapshots.forEach(doc => {
          invitationsToUpdate.push({ id: doc.id });
        });

        receivedSnapshots.forEach(doc => {
          invitationsToUpdate.push({ id: doc.id });
        });

        logger.debug('Found invitations to update', { count: invitationsToUpdate.length, userId, coParentEmail });

        // Update all invitations to 'removed' status
        for (const invitation of invitationsToUpdate) {
          const invitationRef = doc(db, INVITATIONS_COLLECTION, invitation.id);
          await updateDoc(invitationRef, {
            status: 'removed',
            updatedAt: new Date().toISOString()
          });
          logger.debug('Updated invitation status to removed', { invitationId: invitation.id });
        }
      }
    } catch (error) {
      logger.warn('Could not update invitations', { userId, error });
      // Continue execution even if this fails
    }

    return true;
  } catch (error) {
    logger.error('Error removing co-parent', error, { userId, coParentUserId });
    throw error;
  }
};

/**
 * Admin function to manage co-parent relationships with admin privileges to bypass security rules.
 * This should only be called from the admin panel.
 * @param action The action to perform (add or remove)
 * @param userId The user ID whose document will be updated
 * @param coParentEmail The email of the co-parent (required for add)
 * @param childId The child ID to share (required for add)
 * @param coParentId The co-parent user ID (required for remove)
 * @returns Promise with the result
 */
export const adminManageCoParent = async (
  action: 'add' | 'remove',
  userId: string,
  coParentEmail?: string,
  childId?: string,
  coParentId?: string
): Promise<{ success: boolean; message: string }> => {
  try {
    logger.debug('Admin managing co-parent', { action, userId, coParentEmail, childId, coParentId });

    // Always use cloud functions in production
    if (process.env.NODE_ENV !== 'development' || functions) {
      logger.debug('Using cloud function for adminManageCoParent');
      try {
        const manageCoParentRelationship = httpsCallable(functions, 'manageCoParentRelationship');

        const result = await manageCoParentRelationship({
          action,
          userId,
          coParentEmail,
          childId,
          coParentId
        });

        logger.debug('Admin co-parent management result', { result: result.data });
        return result.data as { success: boolean; message: string };
      } catch (error) {
        logger.error('Error calling cloud function', error, { action, userId });
        // If cloud function fails, don't fall back to local implementation in production
        if (process.env.NODE_ENV !== 'development') {
          throw error;
        }
        // Only fall back in development mode
        logger.warn('Falling back to local implementation due to error');
      }
    }

    // Local fallback implementation for development without cloud functions
    logger.debug('Using local fallback implementation for adminManageCoParent');
    return await localAdminManageCoParent(action, userId, coParentEmail, childId, coParentId);
  } catch (error) {
    logger.error('Error in admin co-parent management', error, { action, userId });
    const message = error instanceof Error ? error.message : 'Unknown error occurred';
    return { success: false, message: `Admin co-parent management failed: ${message}` };
  }
};

/**
 * Local implementation of admin co-parent management for development without cloud functions
 * This implements similar functionality to the cloud function directly in the client
 */
async function localAdminManageCoParent(
  action: 'add' | 'remove',
  userId: string,
  coParentEmailArg?: string,
  childId?: string,
  coParentId?: string
): Promise<{ success: boolean; message: string }> {
  try {
    logger.debug('Local admin manage co-parent function called', { action, userId, coParentEmail: coParentEmailArg, childId, coParentId });
    
    // Verify parameters
    if (action === 'add' && (!coParentEmailArg || !childId)) {
      throw new Error('coParentEmail and childId are required for adding a co-parent');
    }
    
    if (action === 'remove' && !coParentId && !coParentEmailArg) {
      throw new Error('Either coParentId or coParentEmail is required for removing a co-parent');
    }
    
    // Get user data
    const userDoc = await getDoc(doc(db, 'users', userId));
    if (!userDoc.exists()) {
      throw new Error('User not found');
    }
    const userData = userDoc.data();
    
    if (action === 'add' && coParentEmailArg) {
      // Find co-parent by email
      const coParentQuery = query(
        collection(db, 'users'),
        where('email', '==', coParentEmailArg)
      );
      const coParentSnapshot = await getDocs(coParentQuery);
      
      if (coParentSnapshot.empty) {
        throw new Error('Co-parent user not found');
      }
      
      const coParentDoc = coParentSnapshot.docs[0];
      const coParentUserId = coParentDoc.id;
      const coParentData = coParentDoc.data();
      
      // Get child data
      const childDoc = await getDoc(doc(db, 'children', childId!));
      if (!childDoc.exists()) {
        throw new Error('Child not found');
      }
      const childData = childDoc.data();
      
      // Create entries
      const now = new Date().toISOString();
      
      const coParentEntry = {
        userId: coParentUserId,
        email: coParentEmailArg,
        name: `${coParentData.firstName || ''} ${coParentData.lastName || ''}`.trim() || 'Co-parent',
        sharedChildren: [childId],
        since: now
      };
      
      const userEntry = {
        userId: userId,
        email: userData.email,
        name: `${userData.firstName || ''} ${userData.lastName || ''}`.trim() || 'Parent',
        sharedChildren: [childId],
        since: now
      };
      
      // Update user's co-parents list
      const userRef = doc(db, 'users', userId);
      let userCoParents = userData.coParents || [];
      const existingUserIndex = userCoParents.findIndex((cp: CoParentEntry) => cp.userId === coParentUserId);
      
      if (existingUserIndex !== -1) {
        userCoParents.splice(existingUserIndex, 1);
      }
      
      userCoParents.push(coParentEntry);
      await updateDoc(userRef, { coParents: userCoParents });
      
      // Update co-parent's co-parents list
      try {
        const coParentRef = doc(db, 'users', coParentUserId);
        const coParentProfileDoc = await getDoc(coParentRef);
        
        if (coParentProfileDoc.exists()) {
          const coParentProfile = coParentProfileDoc.data();
          let coParentCoParents = coParentProfile.coParents || [];
          const existingCoParentIndex = coParentCoParents.findIndex((cp: CoParentEntry) => cp.userId === userId);
          
          if (existingCoParentIndex !== -1) {
            coParentCoParents.splice(existingCoParentIndex, 1);
          }
          
          coParentCoParents.push(userEntry);
          await updateDoc(coParentRef, { coParents: coParentCoParents });
        }
      } catch (err) {
        logger.warn('Could not update co-parent document, continuing anyway', { userId, coParentUserId, error: err });
      }

      // Create a record in coParentInvitations
      try {
        await addDoc(collection(db, 'coParentInvitations'), {
          senderId: userId,
          senderEmail: userData.email,
          senderName: `${userData.firstName || ''} ${userData.lastName || ''}`.trim(),
          recipientEmail: coParentEmailArg,
          childId: childId,
          childName: childData.name,
          status: 'accepted',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      } catch (err) {
        logger.warn('Failed to create invitation record, continuing anyway', { userId, childId, error: err });
      }
      
      return { success: true, message: 'Co-parent relationship added successfully' };
    } else if (action === 'remove') {
      // If coParentId is not provided but coParentEmail is, find coParentId
      let actualCoParentId = coParentId;
      
      if (!actualCoParentId && coParentEmailArg) {
        const coParentQuery = query(
          collection(db, 'users'),
          where('email', '==', coParentEmailArg)
        );
        const coParentSnapshot = await getDocs(coParentQuery);
        
        if (coParentSnapshot.empty) {
          throw new Error('Co-parent user not found');
        }
        
        actualCoParentId = coParentSnapshot.docs[0].id;
      }
      
      if (!actualCoParentId) {
        throw new Error('Could not determine co-parent ID for removal');
      }
      
      // First, remove from the main user
      let userCoParents = userData.coParents || [];
      const coParentEntry = userCoParents.find((cp: CoParentEntry) => cp.userId === actualCoParentId);
      
      if (!coParentEntry) {
        return { success: true, message: 'Co-parent was already removed from your profile' };
      }
      
      // Get the email for invitations update
      const coParentEmail = coParentEntry.email;
      
      userCoParents = userCoParents.filter((cp: CoParentEntry) => cp.userId !== actualCoParentId);
      await updateDoc(doc(db, 'users', userId), { coParents: userCoParents });
      
      // Then, try to remove from the co-parent's profile
      try {
        const coParentRef = doc(db, 'users', actualCoParentId);
        const coParentDoc = await getDoc(coParentRef);
        
        if (coParentDoc.exists()) {
          const coParentData = coParentDoc.data();
          const coParentCoParents = coParentData.coParents || [];
          const userEntry = coParentCoParents.find((cp: CoParentEntry) => cp.userId === userId);
          
          if (userEntry) {
            const updatedCoParents = coParentCoParents.filter((cp: CoParentEntry) => cp.userId !== userId);
            await updateDoc(coParentRef, { coParents: updatedCoParents });
          }
        }
      } catch (err) {
        logger.warn('Could not update co-parent document, continuing anyway', { userId, actualCoParentId, error: err });
      }

      // Update any related invitations
      try {
        const invitationsQuery = query(
          collection(db, 'coParentInvitations'),
          where('senderId', '==', userId),
          where('recipientEmail', '==', coParentEmail)
        );

        const invitationsSnapshot = await getDocs(invitationsQuery);

        if (!invitationsSnapshot.empty) {
          const batch = writeBatch(db);

          invitationsSnapshot.docs.forEach(doc => {
            batch.update(doc.ref, {
              status: 'removed',
              updatedAt: serverTimestamp()
            });
          });

          await batch.commit();
        }
      } catch (err) {
        logger.warn('Could not update invitations, continuing anyway', { userId, coParentEmail, error: err });
      }

      return { success: true, message: 'Co-parent relationship removed successfully' };
    } else {
      throw new Error(`Invalid action: ${action}. Must be "add" or "remove"`);
    }
  } catch (error) {
    logger.error('Error in local admin co-parent management', error, { action, userId });
    const message = error instanceof Error ? error.message : 'Unknown error occurred';
    return { success: false, message };
  }
}

/**
 * Function to fix co-parent relationships by ensuring all children are properly shared
 */
export const handleFixCoParentRelationship = async (userId: string): Promise<void> => {
  try {
    logger.debug('Starting co-parent relationship fix for user', { userId });

    // Special handling for onfunday@gmail.com and whm1919@hotmail.com relationship
    const userProfile = await getUserProfile(userId);
    if (!userProfile) {
      logger.error('User profile not found', new Error('User profile not found'), { userId });
      throw new Error('User profile not found');
    }

    // If this is one of our special users, use the repair by email function
    if (userProfile.email === 'onfunday@gmail.com' || userProfile.email === 'whm1919@hotmail.com') {
      logger.debug('Special handling for onfunday/whm relationship', { email: userProfile.email });
      const otherEmail = userProfile.email === 'onfunday@gmail.com' ? 'whm1919@hotmail.com' : 'onfunday@gmail.com';
      return await repairCoParentRelationshipByEmail(userProfile.email, otherEmail);
    }

    // Get user's children
    const userChildren = await getChildProfiles(userId);
    logger.debug('User children retrieved', { userId, childCount: userChildren?.length || 0 });

    // Check if there are any co-parents
    if (!userProfile.coParents || userProfile.coParents.length === 0) {
      logger.warn('No co-parent relationships found', { userId });
      throw new Error('No co-parent relationships found. Please add a co-parent first.');
    }

    const userChildIds = userChildren?.map(child => child.id).filter((id): id is string => !!id) || [];
    logger.debug('User child IDs extracted', { userId, childIds: userChildIds });
    
    // For each co-parent, update the shared children
    for (const coParent of userProfile.coParents) {
      try {
        // Skip if no userId
        if (!coParent.userId) {
          logger.warn('Co-parent has no userId, skipping', { coParentEmail: coParent.email });
          continue;
        }

        logger.debug('Processing co-parent', { coParentName: coParent.name, coParentUserId: coParent.userId });

        // Get co-parent's profile
        const coParentProfile = await getUserProfile(coParent.userId);
        if (!coParentProfile) {
          logger.warn('Co-parent profile not found', { coParentUserId: coParent.userId });
          continue;
        }

        // Get co-parent's children
        const coParentChildren = await getChildProfiles(coParent.userId);
        const coParentChildIds = coParentChildren?.map(child => child.id).filter((id): id is string => !!id) || [];

        logger.debug('Co-parent children retrieved', {
          coParentName: coParent.name,
          childCount: coParentChildIds.length,
          childIds: coParentChildIds
        });

        // Combine both user's and co-parent's children
        const childIdsSet = new Set([...userChildIds, ...coParentChildIds]);
        const allChildIds = Array.from(childIdsSet);

        logger.debug('Combined child IDs for sharing', {
          userEmail: userProfile.email,
          coParentEmail: coParent.email,
          allChildIds
        });
        
        // Batch updates for atomic operation
        const batch = writeBatch(db);
        
        // Update user's coParent entry
        const userCoParents = userProfile.coParents || [];
        const existingCoParentEntry = userCoParents.find((cp: CoParentEntry) => cp.userId === coParent.userId);
        
        if (existingCoParentEntry) {
          // Update existing entry
          try {
            const updatedEntry = {
              ...existingCoParentEntry,
              sharedChildren: allChildIds
            };

            const userRef = doc(db, 'users', userId);
            batch.update(userRef, {
              coParents: arrayRemove(existingCoParentEntry)
            });
            batch.update(userRef, {
              coParents: arrayUnion(updatedEntry)
            });

            logger.debug('Updated user entry for co-parent', { userId, coParentName: coParent.name });
          } catch (updateError) {
            logger.error('Error updating user co-parent entry', updateError, { userId, coParentName: coParent.name });
          }
        }
        
        // Update co-parent's user entry
        const coParentCoParents = coParentProfile.coParents || [];
        const userEntryInCoParent = coParentCoParents.find((cp: CoParentEntry) => cp.userId === userId);
        
        if (userEntryInCoParent) {
          // Update existing entry
          try {
            const updatedEntry = {
              ...userEntryInCoParent,
              sharedChildren: allChildIds
            };

            const coParentRef = doc(db, 'users', coParent.userId);
            batch.update(coParentRef, {
              coParents: arrayRemove(userEntryInCoParent)
            });
            batch.update(coParentRef, {
              coParents: arrayUnion(updatedEntry)
            });

            logger.debug('Updated co-parent entry for user', { coParentUserId: coParent.userId, userId });
          } catch (updateError) {
            logger.error('Error updating co-parent user entry', updateError, { coParentUserId: coParent.userId, userId });
          }
        } else {
          // Co-parent doesn't have user as a co-parent, create a new entry
          try {
            logger.debug('Co-parent does not have user as co-parent, creating new entry', {
              coParentName: coParent.name,
              userId
            });

            const newEntry: CoParentEntry = {
              userId: userId,
              email: userProfile.email || '',
              name: `${userProfile.firstName || ''} ${userProfile.lastName || ''}`.trim() || userProfile.displayName || 'Unknown User',
              sharedChildren: allChildIds,
              since: new Date().toISOString()
            };

            const coParentRef = doc(db, 'users', coParent.userId);
            batch.update(coParentRef, {
              coParents: arrayUnion(newEntry)
            });

            logger.debug('Created new co-parent entry for user in co-parent profile', { coParentUserId: coParent.userId, userId });
          } catch (createError) {
            logger.error('Error creating new co-parent entry', createError, { coParentUserId: coParent.userId, userId });
          }
        }
        
        // Commit the batch updates
        try {
          await batch.commit();
          logger.debug('Successfully updated co-parent relationship', { coParentName: coParent.name, userId });
        } catch (batchError) {
          logger.error('Error committing batch updates', batchError, { coParentName: coParent.name, userId });

          // If batch fails, try individual updates
          logger.debug('Batch update failed, attempting individual updates', { coParentName: coParent.name, userId });
          await updateIndividualCoParentRelationship(userId, userProfile, coParent.userId, allChildIds);
        }
      } catch (coParentError) {
        logger.error('Error processing co-parent', coParentError, { coParentName: coParent.name, userId });
        continue; // Continue with next co-parent
      }
    }

    logger.debug('Co-parent relationship fix completed successfully', { userId });
  } catch (error) {
    logger.error('Error fixing co-parent relationships', error, { userId });
    throw error;
  }
};

// Helper function to update co-parent relationship individually
async function updateIndividualCoParentRelationship(
  userId: string,
  userProfile: any,
  coParentId: string,
  sharedChildIds: string[]
): Promise<void> {
  try {
    // Update user profile first
    const userCoParents = userProfile.coParents || [];
    const existingCoParentEntry = userCoParents.find((cp: CoParentEntry) => cp.userId === coParentId);

    if (existingCoParentEntry) {
      const updatedEntry = {
        ...existingCoParentEntry,
        sharedChildren: sharedChildIds
      };

      const userRef = doc(db, 'users', userId);

      // First remove the old entry
      await updateDoc(userRef, {
        coParents: arrayRemove(existingCoParentEntry)
      });

      // Then add the new entry
      await updateDoc(userRef, {
        coParents: arrayUnion(updatedEntry)
      });

      logger.debug('Updated user entry for co-parent in individual update', { userId, coParentId });
    }
    
    // Now try to update co-parent profile
    try {
      const coParentProfile = await getUserProfile(coParentId);
      if (coParentProfile) {
        const coParentCoParents = coParentProfile.coParents || [];
        const userEntryInCoParent = coParentCoParents.find((cp: CoParentEntry) => cp.userId === userId);

        if (userEntryInCoParent) {
          const updatedEntry = {
            ...userEntryInCoParent,
            sharedChildren: sharedChildIds
          };

          const coParentRef = doc(db, 'users', coParentId);

          // First remove the old entry
          await updateDoc(coParentRef, {
            coParents: arrayRemove(userEntryInCoParent)
          });

          // Then add the new entry
          await updateDoc(coParentRef, {
            coParents: arrayUnion(updatedEntry)
          });

          logger.debug('Updated co-parent entry for user in individual update', { userId, coParentId });
        } else {
          // Create new entry
          const newEntry: CoParentEntry = {
            userId: userId,
            email: userProfile.email || '',
            name: `${userProfile.firstName || ''} ${userProfile.lastName || ''}`.trim() || userProfile.displayName || 'Unknown User',
            sharedChildren: sharedChildIds,
            since: new Date().toISOString()
          };

          const coParentRef = doc(db, 'users', coParentId);
          await updateDoc(coParentRef, {
            coParents: arrayUnion(newEntry)
          });

          logger.debug('Created new co-parent entry for user in co-parent profile in individual update', { userId, coParentId });
        }
      }
    } catch (coParentUpdateError) {
      logger.error('Error updating co-parent profile', coParentUpdateError, { userId, coParentId });
      // Continue even if co-parent update fails
    }
  } catch (error) {
    logger.error('Error in individual co-parent relationship update', error, { userId, coParentId });
  }
}

/**
 * Special function to repair relationship between specific users by email
 */
export const repairCoParentRelationshipByEmail = async (email1: string, email2: string): Promise<void> => {
  logger.debug('Starting repair for co-parent relationship', { email1, email2 });

  try {
    // 1. Find both users by email
    const usersRef = collection(db, 'users');

    // Find the first user
    const user1Query = query(usersRef, where('email', '==', email1));
    const user1Snapshot = await getDocs(user1Query);

    if (user1Snapshot.empty) {
      logger.error('User not found by email', new Error(`User with email ${email1} not found`), { email: email1 });
      throw new Error(`User with email ${email1} not found`);
    }

    // Find the second user
    const user2Query = query(usersRef, where('email', '==', email2));
    const user2Snapshot = await getDocs(user2Query);

    if (user2Snapshot.empty) {
      logger.error('User not found by email', new Error(`User with email ${email2} not found`), { email: email2 });
      throw new Error(`User with email ${email2} not found`);
    }

    // Get user IDs and data
    const user1Doc = user1Snapshot.docs[0];
    const user1Id = user1Doc.id;
    const user1Data = user1Doc.data();

    const user2Doc = user2Snapshot.docs[0];
    const user2Id = user2Doc.id;
    const user2Data = user2Doc.data();

    logger.debug('Found both users', {
      user1Id,
      user1Email: email1,
      user2Id,
      user2Email: email2
    });
    
    // 2. Get children from both users
    const childrenRef = collection(db, 'childProfiles');

    // Get children from user 1
    const user1ChildrenQuery = query(childrenRef, where('parentId', '==', user1Id));
    const user1ChildrenSnapshot = await getDocs(user1ChildrenQuery);
    const user1ChildIds = user1ChildrenSnapshot.docs.map(doc => doc.id);
    const user1Children = user1ChildrenSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data() as any
    }));

    // Get children from user 2
    const user2ChildrenQuery = query(childrenRef, where('parentId', '==', user2Id));
    const user2ChildrenSnapshot = await getDocs(user2ChildrenQuery);
    const user2ChildIds = user2ChildrenSnapshot.docs.map(doc => doc.id);
    const user2Children = user2ChildrenSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data() as any
    }));

    logger.debug('Children found for both users', {
      user1ChildIds,
      user2ChildIds,
      user1Count: user1ChildIds.length,
      user2Count: user2ChildIds.length
    });

    // 3. Combine all child IDs
    const allChildIds = [...new Set([...user1ChildIds, ...user2ChildIds])];
    logger.debug('Combined child IDs for sharing', { allChildIds, totalCount: allChildIds.length });
    
    // 4. Create/update co-parent entries
    const timestamp = new Date().toISOString();
    
    // Create entry for user2 in user1's profile
    const user2Entry = {
      userId: user2Id,
      email: email2,
      name: user2Data.displayName || `${user2Data.firstName || ''} ${user2Data.lastName || ''}`.trim() || 'Co-Parent',
      sharedChildren: allChildIds,
      since: timestamp
    };
    
    // Create entry for user1 in user2's profile
    const user1Entry = {
      userId: user1Id,
      email: email1,
      name: user1Data.displayName || `${user1Data.firstName || ''} ${user1Data.lastName || ''}`.trim() || 'Co-Parent',
      sharedChildren: allChildIds,
      since: timestamp
    };
    
    // 5. Use batch update for atomicity
    const batch = writeBatch(db);
    
    // Update user1's profile
    const user1Ref = doc(db, 'users', user1Id);
    
    // Handle existing co-parents array
    if (!user1Data.coParents || !Array.isArray(user1Data.coParents)) {
      logger.debug('Creating new coParents array for user1', { user1Id });
      batch.update(user1Ref, { coParents: [user2Entry] });
    } else {
      logger.debug('Updating existing coParents array for user1', { user1Id });
      // First remove any existing entries for user2
      const filteredCoParents = user1Data.coParents.filter((cp: any) => cp.userId !== user2Id);
      // Then add the new/updated entry
      batch.update(user1Ref, { coParents: [...filteredCoParents, user2Entry] });
    }

    // Update user2's profile
    const user2Ref = doc(db, 'users', user2Id);

    // Handle existing co-parents array
    if (!user2Data.coParents || !Array.isArray(user2Data.coParents)) {
      logger.debug('Creating new coParents array for user2', { user2Id });
      batch.update(user2Ref, { coParents: [user1Entry] });
    } else {
      logger.debug('Updating existing coParents array for user2', { user2Id });
      // First remove any existing entries for user1
      const filteredCoParents = user2Data.coParents.filter((cp: any) => cp.userId !== user1Id);
      // Then add the new/updated entry
      batch.update(user2Ref, { coParents: [...filteredCoParents, user1Entry] });
    }
    
    // 6. Update invitation status if any exist
    const invitationsRef = collection(db, 'coParentInvitations');
    
    // Look for invitations in both directions
    const sentInvitationQuery = query(
      invitationsRef,
      where('senderEmail', '==', email1),
      where('recipientEmail', '==', email2)
    );
    
    const receivedInvitationQuery = query(
      invitationsRef,
      where('senderEmail', '==', email2),
      where('recipientEmail', '==', email1)
    );
    
    const [sentSnapshot, receivedSnapshot] = await Promise.all([
      getDocs(sentInvitationQuery),
      getDocs(receivedInvitationQuery)
    ]);

    logger.debug('Found invitations', {
      sentCount: sentSnapshot.size,
      receivedCount: receivedSnapshot.size
    });

    // Update invitation status to accepted
    if (!sentSnapshot.empty) {
      sentSnapshot.docs.forEach(doc => {
        batch.update(doc.ref, {
          status: 'accepted',
          updatedAt: serverTimestamp()
        });
      });
      logger.debug('Updated sent invitations to accepted status', { count: sentSnapshot.size });
    }

    if (!receivedSnapshot.empty) {
      receivedSnapshot.docs.forEach(doc => {
        batch.update(doc.ref, {
          status: 'accepted',
          updatedAt: serverTimestamp()
        });
      });
      logger.debug('Updated received invitations to accepted status', { count: receivedSnapshot.size });
    }

    // 7. If no invitations found, create one
    if (sentSnapshot.empty && receivedSnapshot.empty) {
      logger.debug('No existing invitations found, creating new record');
      
      // Get a child name to use for the invitation
      let childName = 'Child';
      if (allChildIds.length > 0) {
        const childId = allChildIds[0];
        const foundChild = [...user1Children, ...user2Children].find(child => child.id === childId);
        if (foundChild && (foundChild as any).name) {
          childName = (foundChild as any).name;
        }
      }
      
      // Create a new invitation document
      const newInvitationRef = doc(collection(db, 'coParentInvitations'));
      batch.set(newInvitationRef, {
        senderId: user1Id,
        senderEmail: email1,
        senderName: user1Data.displayName || `${user1Data.firstName || ''} ${user1Data.lastName || ''}`.trim() || 'User',
        recipientEmail: email2,
        childId: allChildIds.length > 0 ? allChildIds[0] : '',
        childName: childName,
        status: 'accepted',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      logger.debug('Created new invitation record for record-keeping', { user1Id, user2Id });
    }

    // 8. Commit all changes
    logger.debug('Committing all changes for relationship repair', { email1, email2 });
    await batch.commit();

    logger.debug('Co-parent relationship repaired successfully', { email1, email2 });
    return;
  } catch (error) {
    logger.error('Error repairing co-parent relationship by email', error, { email1, email2 });
    throw error;
  }
};

/**
 * Send a co-parent invitation
 * This validates premium status and creates an invitation
 */
export const sendCoParentInvitation = async (
  formData: CoParentInvitationFormData,
  senderName: string,
  senderEmail: string,
  senderId: string,
  childName: string
): Promise<string> => {
  try {
    // Get the sender's user profile to check premium status
    const senderProfile = await getUserProfile(senderId);

    // Verify the user is premium before allowing invitations
    if (!senderProfile?.isPremium) {
      throw new Error('This is a premium feature. Please upgrade your account to send co-parent invitations.');
    }

    logger.debug('Premium status verified, creating invitation', { senderId, recipientEmail: formData.recipientEmail });

    // Create the invitation using the existing createInvitation function
    return await createInvitation(formData, senderName, senderEmail, senderId, childName);
  } catch (error) {
    logger.error('Error sending co-parent invitation', error, { senderId, recipientEmail: formData.recipientEmail });
    throw error;
  }
};

/**
 * Clean up orphaned children access for a user
 * This function removes children from a user's access that they should no longer see
 * after co-parent relationships have been removed
 */
export const cleanupOrphanedChildrenAccess = async (userEmail: string): Promise<void> => {
  logger.debug('Starting cleanup of orphaned children access', { userEmail });

  try {
    // Find the user by email
    const usersRef = collection(db, 'users');
    const userQuery = query(usersRef, where('email', '==', userEmail));
    const userSnapshot = await getDocs(userQuery);

    if (userSnapshot.empty) {
      throw new Error(`User with email ${userEmail} not found`);
    }

    const userDoc = userSnapshot.docs[0];
    const userId = userDoc.id;
    const userData = userDoc.data();

    logger.debug('Found user for cleanup', { userEmail, userId });

    // Get current co-parents array
    const currentCoParents = userData.coParents || [];
    logger.debug('User co-parent entries count', { userEmail, coParentCount: currentCoParents.length });

    if (currentCoParents.length === 0) {
      logger.debug('User has no co-parent entries, nothing to clean up', { userEmail });
      return;
    }
    
    // Check each co-parent relationship to ensure it's still valid from the other side
    const validCoParents: CoParentEntry[] = [];
    const batch = writeBatch(db);

    for (const coParentEntry of currentCoParents) {
      try {
        logger.debug('Checking co-parent relationship', {
          coParentUserId: coParentEntry.userId,
          coParentEmail: coParentEntry.email
        });

        // Get the co-parent's profile
        const coParentProfile = await getUserProfile(coParentEntry.userId);

        if (!coParentProfile) {
          logger.debug('Co-parent profile not found, marking as invalid', { coParentEmail: coParentEntry.email });
          continue;
        }

        // Check if this user is still in the co-parent's coParents array
        const coParentCoParents = coParentProfile.coParents || [];
        const mutualEntry = coParentCoParents.find((cp: CoParentEntry) => cp.userId === userId);

        if (mutualEntry) {
          logger.debug('Mutual relationship confirmed, keeping entry', { coParentEmail: coParentEntry.email });
          validCoParents.push(coParentEntry);
        } else {
          logger.debug('No mutual relationship found, removing from access', { coParentEmail: coParentEntry.email });
          // This co-parent relationship is not mutual, so it should be removed
        }
      } catch (error) {
        logger.error('Error checking co-parent', error, { coParentEmail: coParentEntry.email });
        // If there's an error checking, assume it's invalid for safety
      }
    }

    // Update the user's co-parents array to only include valid relationships
    if (validCoParents.length !== currentCoParents.length) {
      logger.debug('Updating user co-parents array', {
        userEmail,
        previousCount: currentCoParents.length,
        newCount: validCoParents.length
      });

      const userRef = doc(db, 'users', userId);
      batch.update(userRef, { coParents: validCoParents });

      await batch.commit();
      logger.debug('Successfully cleaned up orphaned children access', { userEmail });
    } else {
      logger.debug('All co-parent relationships are valid, no cleanup needed', { userEmail });
    }

  } catch (error) {
    logger.error('Error cleaning up orphaned children access', error, { userEmail });
    throw error;
  }
}; 