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
  writeBatch
} from '../config/firebase';
import { getUserProfile } from './userService';
import { getChildProfile, getChildProfiles } from './childProfileService';
import { generateInviteToken } from '../utils/tokenUtils';
import { CoParentInvitation, CoParentInvitationFormData, CoParentEntry, CoParent } from '../types/coParent';
import { UserProfile } from '../types/user';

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
    // Check if there's already a pending invitation for this child and recipient
    const existingInvitations = await getDocs(
      query(
        collection(db, INVITATIONS_COLLECTION),
        where('childId', '==', formData.childId),
        where('recipientEmail', '==', formData.recipientEmail),
        where('status', '==', 'pending')
      )
    );

    if (!existingInvitations.empty) {
      throw new Error('An invitation for this child and recipient already exists');
    }

    const now = new Date();
    const invitation: Omit<CoParentInvitation, 'id'> = {
      senderId,
      senderEmail,
      senderName,
      recipientEmail: formData.recipientEmail,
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
    console.error('Error creating co-parent invitation:', error);
    throw error;
  }
};

/**
 * Get all pending invitations sent by a user
 */
export const getSentInvitations = async (userId: string): Promise<CoParentInvitation[]> => {
  try {
    const q = query(
      collection(db, INVITATIONS_COLLECTION),
      where('senderId', '==', userId)
    );
    const querySnapshot = await getDocs(q);
    
    // 过滤掉已移除的邀请
    const invitations = querySnapshot.docs.map(docToInvitation);
    
    // 处理重复邀请 - 按childId和recipientEmail分组，只保留最新的一个
    const groupedInvitations: { [key: string]: CoParentInvitation } = {};
    
    invitations.forEach(inv => {
      const key = `${inv.childId}-${inv.recipientEmail}`;
      
      // 如果是新的键或者是同一组中更新的邀请，则替换
      if (!groupedInvitations[key] || 
          (new Date(inv.updatedAt) > new Date(groupedInvitations[key].updatedAt))) {
        groupedInvitations[key] = inv;
      }
    });
    
    // 过滤掉状态为removed的邀请
    return Object.values(groupedInvitations).filter(inv => inv.status !== 'removed');
  } catch (error) {
    console.error('Error getting sent invitations:', error);
    throw error;
  }
};

/**
 * Get all invitations received by a user's email
 */
export const getReceivedInvitations = async (userEmail: string): Promise<CoParentInvitation[]> => {
  try {
    const q = query(
      collection(db, INVITATIONS_COLLECTION),
      where('recipientEmail', '==', userEmail)
    );
    const querySnapshot = await getDocs(q);
    
    // 获取所有邀请
    const invitations = querySnapshot.docs.map(docToInvitation);
    
    // 处理重复邀请 - 按childId和senderId分组，只保留最新的一个
    const groupedInvitations: { [key: string]: CoParentInvitation } = {};
    
    invitations.forEach(inv => {
      const key = `${inv.childId}-${inv.senderId}`;
      
      // 如果是新的键或者是同一组中更新的邀请，则替换
      if (!groupedInvitations[key] || 
          (new Date(inv.updatedAt) > new Date(groupedInvitations[key].updatedAt))) {
        groupedInvitations[key] = inv;
      }
    });
    
    // 过滤掉状态为removed的邀请
    return Object.values(groupedInvitations).filter(inv => inv.status !== 'removed');
  } catch (error) {
    console.error('Error getting received invitations:', error);
    throw error;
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
    console.log(`Updating invitation ${invitationId} status to ${status}`);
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
      console.log('Invitation accepted, robustly establishing/updating co-parent relationship');
      
      const recipientProfile = await getUserProfile(invitation.recipientEmail);
      const senderProfile = await getUserProfile(invitation.senderId); // Original Parent

      if (!recipientProfile || !senderProfile) {
        throw new Error(`User profiles not found. Sender: ${!!senderProfile}, Recipient: ${!!recipientProfile}`);
      }
      if (!recipientProfile.id) {
        throw new Error('Recipient profile has no ID. Ensure user is properly authenticated.');
      }

      console.log('Attempting to establish relationship between:', {
        senderId: invitation.senderId,
        senderEmail: invitation.senderEmail,
        recipientId: recipientProfile.id,
        recipientEmail: recipientProfile.email,
      });

      // Get ALL children owned by the original parent (sender)
      const senderChildren = await getChildProfiles(invitation.senderId);
      const senderChildIds = senderChildren.map(child => child.id).filter((id): id is string => !!id);
      console.log(`Original parent (${invitation.senderId}) has ${senderChildIds.length} children to share.`);

      if (senderChildIds.length === 0) {
          console.warn(`Original parent ${invitation.senderId} has no children profiles. Co-parent relationship established, but no children shared yet.`);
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
      
      console.log('Co-parent relationship successfully established/updated for both users.');
    }
  } catch (error) {
    console.error('Error updating invitation status:', error);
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
    console.log(`Updating coParents for user ${targetUserId}. Adding/Updating entry for ${coParentEntryToAdd.email}`);
    
    const targetUserDoc = await getDoc(targetUserRef);
    if (!targetUserDoc.exists()) {
      throw new Error(`User profile document does not exist for ID: ${targetUserId}`);
    }
    
    const targetUserData = targetUserDoc.data();
    let currentCoParents: CoParentEntry[] = (targetUserData?.coParents || []) as CoParentEntry[];

    // Find index of existing entry for this specific co-parent (if any)
    const existingIndex = currentCoParents.findIndex((cp: CoParentEntry) => cp.userId === coParentEntryToAdd.userId);

    if (existingIndex !== -1) {
      console.log(`Found existing entry for ${coParentEntryToAdd.email} in user ${targetUserId}'s profile. Removing it.`);
      // Remove the old entry
      currentCoParents.splice(existingIndex, 1);
      // Update the document with the removed entry first (to avoid issues with arrayUnion later if the entry is identical)
      // Note: This is a workaround for potential firestore limitations. A transaction might be better.
      await updateDoc(targetUserRef, { coParents: currentCoParents }); 
    }
    
    // Add the new/updated entry
    currentCoParents.push(coParentEntryToAdd);
    
    console.log(`Adding/Updating entry for ${coParentEntryToAdd.email} in user ${targetUserId}'s profile.`);
    // Update with the final array
    await updateDoc(targetUserRef, { coParents: currentCoParents });

    console.log(`Successfully updated coParents array for user ${targetUserId}.`);

  } catch (error) {
     console.error(`Error updating coParents for user ${targetUserId}:`, error);
     // Log the entry that failed to add for debugging
     console.error('Failed entry details:', coParentEntryToAdd);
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
    console.error('Error canceling invitation:', error);
    throw error;
  }
};

/**
 * Get all co-parents for a user
 */
export const getCoParents = async (userId: string): Promise<CoParent[]> => {
  try {
    console.log('Getting co-parents for user:', userId);
    const userProfile = await getUserProfile(userId);
    console.log('User profile retrieved:', userProfile ? 'yes' : 'no');
    
    if (!userProfile) {
      console.log('No user profile found for user:', userId);
      return [];
    }
    
    console.log('User has coParents array?', !!userProfile.coParents);
    console.log('coParents array:', userProfile.coParents || []);
    
    return userProfile.coParents || [];
  } catch (error) {
    console.error('Error getting co-parents:', error);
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
    console.error('Error getting shared children:', error);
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
    console.error('Error updating shared children:', error);
    throw error;
  }
};

/**
 * Remove a co-parent relationship
 * This function updates the current user's document and attempts to update invitations
 */
export const removeCoParent = async (userId: string, coParentUserId: string): Promise<boolean> => {
  console.log(`Removing co-parent relationship for current user ${userId} with co-parent ${coParentUserId}`);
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
      console.warn(`Co-parent entry for ${coParentUserId} not found in user ${userId}'s profile`);
      return true; // Already removed, so consider this successful
    }

    // Store the email for invitations update
    const coParentEmail = coParentEntry.email;

    // Remove the co-parent entry from the user's profile
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      coParents: arrayRemove(coParentEntry)
    });

    console.log(`Successfully removed co-parent ${coParentUserId} from user ${userId}'s profile`);
    
    // Try to remove from the other party as well (this may fail due to security rules, but we try)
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
          console.log(`Successfully removed user ${userId} from co-parent ${coParentUserId}'s profile`);
        }
      }
    } catch (error) {
      console.warn('Could not update co-parent document. This is expected due to security rules.');
      // Continue execution even if this fails
    }
    
    // Update invitations' status to removed
    try {
      if (coParentEmail) {
        console.log(`Updating invitation statuses between ${userId} and ${coParentEmail}`);
        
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
        
        console.log(`Found ${invitationsToUpdate.length} invitations to update`);
        
        // Update all invitations to 'removed' status
        for (const invitation of invitationsToUpdate) {
          const invitationRef = doc(db, INVITATIONS_COLLECTION, invitation.id);
          await updateDoc(invitationRef, {
            status: 'removed',
            updatedAt: new Date().toISOString()
          });
          console.log(`Updated invitation ${invitation.id} status to 'removed'`);
        }
      }
    } catch (error) {
      console.warn('Could not update invitations:', error);
      // Continue execution even if this fails
    }
    
    return true;
  } catch (error) {
    console.error(`Error removing co-parent:`, error);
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
    console.log(`Admin managing co-parent: ${action} for user ${userId}`, {
      action,
      userId,
      coParentEmail,
      childId,
      coParentId
    });
    
    // Always use cloud functions in production
    if (process.env.NODE_ENV !== 'development' || functions) {
      console.log('Using cloud function for adminManageCoParent');
      try {
        const manageCoParentRelationship = httpsCallable(functions, 'manageCoParentRelationship');
        
        const result = await manageCoParentRelationship({
          action,
          userId,
          coParentEmail,
          childId,
          coParentId
        });
        
        console.log('Admin co-parent management result:', result.data);
        return result.data as { success: boolean; message: string };
      } catch (error) {
        console.error('Error calling cloud function:', error);
        // If cloud function fails, don't fall back to local implementation in production
        if (process.env.NODE_ENV !== 'development') {
          throw error;
        }
        // Only fall back in development mode
        console.warn('Falling back to local implementation due to error');
      }
    }
    
    // Local fallback implementation for development without cloud functions
    console.log('Using local fallback implementation for adminManageCoParent');
    return await localAdminManageCoParent(action, userId, coParentEmail, childId, coParentId);
  } catch (error) {
    console.error('Error in admin co-parent management:', error);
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
    console.log('Local admin manage co-parent function called:', {
      action,
      userId,
      coParentEmail: coParentEmailArg,
      childId,
      coParentId
    });
    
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
        console.warn('Could not update co-parent document - continuing anyway:', err);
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
        console.warn('Failed to create invitation record - continuing anyway:', err);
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
        console.warn('Could not update co-parent document - continuing anyway:', err);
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
        console.warn('Could not update invitations - continuing anyway:', err);
      }
      
      return { success: true, message: 'Co-parent relationship removed successfully' };
    } else {
      throw new Error(`Invalid action: ${action}. Must be "add" or "remove"`);
    }
  } catch (error) {
    console.error('Error in local admin co-parent management:', error);
    const message = error instanceof Error ? error.message : 'Unknown error occurred';
    return { success: false, message };
  }
} 