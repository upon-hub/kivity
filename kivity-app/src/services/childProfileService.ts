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
  Timestamp,
  writeBatch
} from '../config/firebase';
import { Child, CreateChildProfileData, UpdateChildProfileData } from '../types/child';
import { getUserProfile } from './userService';
import { updateSharedChildren } from './coParentService';

const CHILD_PROFILES_COLLECTION = 'childProfiles';
const ACTIVITIES_COLLECTION = 'activities';

/**
 * Helper function to convert a Firestore document to a Child object
 */
const docToChild = (doc: any): Child => {
  const data = doc.data();

  // Sanitize data from Firestore
  const name = typeof data?.name === 'string' ? data.name.trim() : '';
  const parentId = typeof data?.parentId === 'string' ? data.parentId.trim() : '';
  const school = typeof data?.school === 'string' ? data.school.trim() : '';
  const notes = typeof data?.notes === 'string' ? data.notes.trim() : '';
  const gender = ['male', 'female', 'other'].includes(data?.gender) ? data.gender : 'other';

  // Validate age
  let age: number | undefined;
  if (data?.age !== undefined && data?.age !== null) {
    const ageNum = Number(data.age);
    if (!isNaN(ageNum) && ageNum > 0 && ageNum <= 150) {
      age = Math.floor(ageNum);
    }
  }

  // Validate color codes
  const colorCode = typeof data?.colorCode === 'string' && data.colorCode.match(/^#[0-9A-Fa-f]{6}$/)
    ? data.colorCode : '#1976d2';
  const color = typeof data?.color === 'string' && data.color.match(/^#[0-9A-Fa-f]{6}$/)
    ? data.color : colorCode;

  // Sanitize interests array
  const interests = Array.isArray(data?.interests)
    ? data.interests.filter((interest: any) => typeof interest === 'string' && interest.trim() !== '')
    : [];

  return {
    id: doc.id || '',
    name,
    parentId,
    age,
    gender,
    school,
    grade: data?.grade || '',
    interests,
    notes,
    colorCode,
    color,
    createdAt: typeof data?.createdAt === 'string' ? data.createdAt : new Date().toISOString(),
    updatedAt: typeof data?.updatedAt === 'string' ? data.updatedAt : new Date().toISOString()
  };
};

/**
 * Create a new child profile
 */
export const createChildProfile = async (childData: CreateChildProfileData, userId: string): Promise<Child> => {
  try {
    console.log('Creating child profile with data:', JSON.stringify(childData));
    console.log('Using user ID:', userId);
    
    // Validate and sanitize required fields
    if (!userId || typeof userId !== 'string') {
      throw new Error('Cannot create child: Valid user ID is required');
    }

    if (!childData.name || typeof childData.name !== 'string') {
      throw new Error('Cannot create child: Child name is required');
    }

    // Sanitize and validate all fields
    const sanitizedName = childData.name.trim();
    if (!sanitizedName) {
      throw new Error('Cannot create child: Child name cannot be empty');
    }

    if (sanitizedName.length > 100) {
      throw new Error('Cannot create child: Name cannot exceed 100 characters');
    }

    // Sanitize other fields
    const cleanedChildData = {
      ...childData,
      name: sanitizedName,
      school: typeof childData.school === 'string' ? childData.school.trim() : '',
      notes: typeof childData.notes === 'string' ? childData.notes.trim() : '',
      gender: ['male', 'female', 'other'].includes(childData.gender as string) ? childData.gender : 'other',
      colorCode: typeof childData.colorCode === 'string' && childData.colorCode.match(/^#[0-9A-Fa-f]{6}$/) ? childData.colorCode : '#1976d2'
    };

    // Validate and clean up age field
    if (childData.age !== undefined) {
      const age = Number(childData.age);
      if (isNaN(age) || age <= 0 || age > 150) {
        delete cleanedChildData.age; // Remove invalid ages
      } else {
        cleanedChildData.age = Math.floor(age); // Ensure it's an integer
      }
    }

    // Validate grade if provided
    if (childData.grade !== undefined && childData.grade !== null && childData.grade !== '') {
      const gradeStr = String(childData.grade).trim();
      if (gradeStr.length > 20) {
        throw new Error('Cannot create child: Grade field too long');
      }
      cleanedChildData.grade = gradeStr;
    }
    
    const childProfile = {
      ...cleanedChildData,
      parentId: userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    console.log('Profile after adding timestamps:', JSON.stringify(childProfile));

    try {
      // Get collection reference with logging
      console.log('Getting collection reference for:', CHILD_PROFILES_COLLECTION);
      const childrenRef = collection(db, CHILD_PROFILES_COLLECTION);
      console.log('Got collection reference');
      
      // Try addDoc with error handling
      console.log('Adding document to Firestore...');
      const docRef = await addDoc(childrenRef, childProfile);
      console.log('Document added with ID:', docRef.id);
      
      // Try to read back the document
      console.log('Fetching newly created document...');
      const childDoc = await getDoc(docRef);
      console.log('Retrieved document, exists:', childDoc.exists());
      
      if (!childDoc.exists()) {
        throw new Error('Document was created but could not be retrieved');
      }
      
      const result = docToChild(childDoc);
      console.log('Converted to child object:', JSON.stringify(result));
      
      // START: Logic to update co-parents when a child is created
      if (result && result.id && result.parentId) {
        const parentId = result.parentId; // This is the `userId` passed to createChildProfile
        const newChildId = result.id;

        try {
          const parentProfile = await getUserProfile(parentId);
          if (parentProfile && parentProfile.coParents && parentProfile.coParents.length > 0) {
            console.log(`New child ${newChildId} for parent ${parentId}. Updating co-parent shared lists.`);
            for (const coParent of parentProfile.coParents) {
              if (coParent.userId) { 
                const currentSharedChildren = coParent.sharedChildren || [];
                if (!currentSharedChildren.includes(newChildId)) {
                  const newSharedChildrenList = [...currentSharedChildren, newChildId];
                  await updateSharedChildren(parentId, coParent.userId, newSharedChildrenList);
                  console.log(`Updated shared children for ${parentId} and ${coParent.userId} to include ${newChildId}`);
                }
              }
            }
          }
        } catch (error) {
          console.error(`Failed to update co-parents' shared children list for new child ${newChildId}:`, error);
        }
      }
      // END: Logic to update co-parents
      
      return result;
    } catch (firestoreError) {
      console.error('Firestore operation failed:', firestoreError);
      // Re-throw with more context
      if (firestoreError instanceof Error) {
        if (firestoreError.message.includes('permission') || 
            firestoreError.message.includes('unauthorized') ||
            firestoreError.message.includes('permission_denied')) {
          throw new Error(`Permission denied: Make sure you're logged in and have proper access rights. Details: ${firestoreError.message}`);
        } else {
          throw new Error(`Firestore error: ${firestoreError.message}`);
        }
      }
      throw firestoreError;
    }
  } catch (error) {
    console.error('Error in createChildProfile:', error);
    throw error;
  }
};

/**
 * Get all child profiles for a user
 */
export const getChildProfiles = async (parentId: string): Promise<Child[]> => {
  try {
    console.log(`[FETCH] Attempting to fetch child profiles for parentId: ${parentId}`);
    
    // First test if we can access the collection directly
    try {
      console.log('[FETCH] Testing direct collection access...');
      const testRef = collection(db, CHILD_PROFILES_COLLECTION);
      console.log('[FETCH] Collection reference created successfully');
    } catch (collErr) {
      console.error('[FETCH] Failed to create collection reference:', collErr);
      throw new Error(`Database access error: ${collErr instanceof Error ? collErr.message : 'Collection access denied'}`);
    }
    
    // Create the query
    try {
      console.log('[FETCH] Creating query for child profiles');
      const q = query(collection(db, CHILD_PROFILES_COLLECTION), where('parentId', '==', parentId));
      console.log('[FETCH] Query created successfully');
      
      // Execute the query
      console.log('[FETCH] Executing query...');
      const querySnapshot = await getDocs(q);
      console.log(`[FETCH] Query execution successful, found ${querySnapshot.docs.length} child profiles`);
      
      // Convert docs to children
      const results = querySnapshot.docs.map(doc => {
        console.log(`[FETCH] Processing child: ${doc.id}`);
        return docToChild(doc);
      });
      
      console.log(`[FETCH] Successfully returned ${results.length} child profiles`);
      return results;
    } catch (queryErr) {
      console.error('[FETCH] Error executing query:', queryErr);
      if (queryErr instanceof Error && 
          (queryErr.message.includes('permission') || 
           queryErr.message.includes('unauthorized') || 
           queryErr.message.includes('permission-denied'))) {
        console.error('[FETCH] Permission error detected');
      }
      throw queryErr;
    }
  } catch (error) {
    console.error('[FETCH] Error getting child profiles:', error);
    if (error instanceof Error) {
      console.error('[FETCH] Error details:', {
        message: error.message,
        name: error.name,
        stack: error.stack
      });
    }
    return [];
  }
};

/**
 * Get a child profile by ID
 */
export const getChildProfile = async (id: string): Promise<Child | null> => {
  try {
    const docRef = doc(db, CHILD_PROFILES_COLLECTION, id);
    const document = await getDoc(docRef);
    
    if (document.exists()) {
      return docToChild(document);
    }
    
    return null;
  } catch (error) {
    console.error('Error getting child profile:', error);
    return null;
  }
};

/**
 * Update a child profile
 */
export const updateChildProfile = async (id: string, data: UpdateChildProfileData): Promise<void> => {
  try {
    // Clean up age field - remove if 0 or undefined
    const cleanedData = { ...data };
    if (!cleanedData.age || cleanedData.age <= 0) {
      delete cleanedData.age;
    }
    
    const docRef = doc(db, CHILD_PROFILES_COLLECTION, id);
    await updateDoc(docRef, {
      ...cleanedData,
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error updating child profile:', error);
    throw error;
  }
};

/**
 * Check if a child has any associated activities
 */
export const checkChildHasActivities = async (childId: string): Promise<{ hasActivities: boolean; activityCount: number; activities: any[] }> => {
  try {
    console.log(`[CHECK] Checking activities for child ${childId}`);
    
    // Find activities where this child is the primary childId
    const activitiesRefPrimary = collection(db, ACTIVITIES_COLLECTION);
    const queryPrimary = query(activitiesRefPrimary, where("childId", "==", childId));
    const primarySnap = await getDocs(queryPrimary);
    
    // Find activities where this child is in the children array
    const activitiesRefMulti = collection(db, ACTIVITIES_COLLECTION);
    const queryMulti = query(activitiesRefMulti, where("children", "array-contains", childId));
    const multiSnap = await getDocs(queryMulti);
    
    // Combine results and remove duplicates
    const allActivityIds = new Set();
    const activities: any[] = [];
    
    primarySnap.forEach(doc => {
      if (!allActivityIds.has(doc.id)) {
        allActivityIds.add(doc.id);
        activities.push({ id: doc.id, ...doc.data() });
      }
    });
    
    multiSnap.forEach(doc => {
      if (!allActivityIds.has(doc.id)) {
        allActivityIds.add(doc.id);
        activities.push({ id: doc.id, ...doc.data() });
      }
    });
    
    console.log(`[CHECK] Found ${activities.length} activities for child ${childId}`);
    
    return {
      hasActivities: activities.length > 0,
      activityCount: activities.length,
      activities
    };
  } catch (error) {
    console.error('[CHECK] Error checking child activities:', error);
    throw error;
  }
};

/**
 * Delete a child profile and clean up related activities
 */
export const deleteChildProfile = async (id: string, userId: string): Promise<void> => {
  try {
    console.log(`[DELETE] Starting to delete child profile with ID: ${id} for user: ${userId}`);
    
    // First, get the child profile to verify ownership
    const childRef = doc(db, CHILD_PROFILES_COLLECTION, id);
    console.log(`[DELETE] Fetching child document: ${CHILD_PROFILES_COLLECTION}/${id}`);
    
    const childDoc = await getDoc(childRef);
    console.log(`[DELETE] Child document exists: ${childDoc.exists()}`);
    
    if (!childDoc.exists()) {
      console.error(`[DELETE] Child profile not found with ID: ${id}`);
      throw new Error('Child profile not found');
    }
    
    const childData = childDoc.data();
    console.log(`[DELETE] Child data retrieved:`, {
      childId: id,
      childParentId: childData.parentId,
      requestingUserId: userId,
      isOwner: childData.parentId === userId
    });
    
    // Verify that the current user is the parent of the child
    if (childData.parentId !== userId) {
      console.error(`[DELETE] Permission denied. User ${userId} is not the parent of child ${id} (parent is ${childData.parentId})`);
      throw new Error('You do not have permission to delete this child profile');
    }
    
    // START: Logic to update co-parents before deleting the child
    const childIdToDelete = id;
    const parentOfDeletedChild = childData.parentId;

    if (parentOfDeletedChild) {
      try {
        const parentProfile = await getUserProfile(parentOfDeletedChild);
        if (parentProfile && parentProfile.coParents && parentProfile.coParents.length > 0) {
          console.log(`Child ${childIdToDelete} (owned by ${parentOfDeletedChild}) is being deleted. Updating co-parent shared lists.`);
          for (const coParent of parentProfile.coParents) {
            if (coParent.userId && coParent.sharedChildren && coParent.sharedChildren.includes(childIdToDelete)) {
              const newSharedChildrenList = coParent.sharedChildren.filter((cid: string) => cid !== childIdToDelete);
              await updateSharedChildren(parentOfDeletedChild, coParent.userId, newSharedChildrenList);
              console.log(`Updated shared children for ${parentOfDeletedChild} and ${coParent.userId}, removing ${childIdToDelete}`);
            }
          }
        }
      } catch (error) {
        console.error(`Failed to update co-parents' shared children list while deleting child ${childIdToDelete}:`, error);
      }
    }
    // END: Logic to update co-parents
    
    // 1. Find all activities that reference this child
    console.log(`[DELETE] Finding activities for child ${id}`);
    
    // First, find activities where this child is the primary childId
    const activitiesRefPrimary = collection(db, ACTIVITIES_COLLECTION);
    const queryPrimary = query(activitiesRefPrimary, where("childId", "==", id));
    const primarySnap = await getDocs(queryPrimary);
    console.log(`[DELETE] Found ${primarySnap.size} activities with primary childId = ${id}`);
    
    // Then, find activities where this child is in the children array
    const activitiesRefMulti = collection(db, ACTIVITIES_COLLECTION);
    const queryMulti = query(activitiesRefMulti, where("children", "array-contains", id));
    const multiSnap = await getDocs(queryMulti);
    console.log(`[DELETE] Found ${multiSnap.size} activities with child in children array`);
    
    // 2. Use a batch to update/delete activities and the child profile
    const batch = writeBatch(db);
    
    // For each activity with this child as primary childId, update it to remove the child reference
    primarySnap.forEach(activityDoc => {
      const activityData = activityDoc.data();
      console.log(`[DELETE] Processing activity ${activityDoc.id} - was using childId=${id}`);
      const activityRef = doc(db, ACTIVITIES_COLLECTION, activityDoc.id);
      
      // If it's a multi-child activity (has children array with other children)
      if (activityData.children && Array.isArray(activityData.children) && activityData.children.length > 0) {
        console.log(`[DELETE] Activity ${activityDoc.id} has ${activityData.children.length} children, removing reference to ${id}`);
        // Remove this child from the children array and set a new primary childId if available
        const updatedChildren = activityData.children.filter((cid: string) => cid !== id);
        const updates: any = { 
          children: updatedChildren,
          childId: updatedChildren.length > 0 ? updatedChildren[0] : '',
          updatedAt: new Date().toISOString() 
        };
        batch.update(activityRef, updates);
      } else {
        // This was a single-child activity, delete it completely to avoid orphaned activities
        console.log(`[DELETE] Activity ${activityDoc.id} had only this child, deleting activity completely`);
        batch.delete(activityRef);
      }
    });
    
    // For activities with this child in the children array, update to remove this child
    multiSnap.forEach(activityDoc => {
      const activityData = activityDoc.data();
      // Skip if we already processed this in the primary query
      if (activityData.childId === id) {
        return;
      }
      
      console.log(`[DELETE] Processing multi-child activity ${activityDoc.id}`);
      const activityRef = doc(db, ACTIVITIES_COLLECTION, activityDoc.id);
      
      // Remove this child from the children array
      const updatedChildren = activityData.children.filter((cid: string) => cid !== id);
      batch.update(activityRef, { 
        children: updatedChildren,
        updatedAt: new Date().toISOString() 
      });
    });
    
    // Finally, delete the child profile
    console.log(`[DELETE] Adding child profile ${id} to deletion batch`);
    batch.delete(childRef);
    
    // Commit all the changes atomically
    console.log(`[DELETE] Committing batch with ${primarySnap.size + multiSnap.size + 1} operations`);
    await batch.commit();
    
    console.log(`[DELETE] Successfully deleted child profile with ID: ${id} and updated related activities`);
  } catch (error) {
    console.error('[DELETE] Error deleting child profile:', error);
    // Add more detailed error information
    if (error instanceof Error) {
      console.error('[DELETE] Error details:', {
        message: error.message,
        name: error.name,
        stack: error.stack
      });
    }
    throw error;
  }
};

/**
 * Wrapper function for createChildProfile (simplified API)
 */
export const addChild = async (childData: CreateChildProfileData, userId: string): Promise<Child> => {
  return createChildProfile(childData, userId);
};

/**
 * Wrapper function for getChildProfile (simplified API)
 */
export const getChild = async (id: string): Promise<Child | null> => {
  return getChildProfile(id);
};

/**
 * Wrapper function for updateChildProfile (simplified API)
 */
export const updateChild = async (id: string, data: UpdateChildProfileData): Promise<void> => {
  return updateChildProfile(id, data);
};

/**
 * Wrapper function for deleteChildProfile (simplified API)
 */
export const deleteChild = async (id: string, userId: string): Promise<void> => {
  return deleteChildProfile(id, userId);
};

/**
 * Gets all child profiles a user has access to (both own and shared by co-parents)
 */
export const getAllAccessibleChildProfiles = async (userId: string): Promise<Child[]> => {
  try {
    console.log(`Getting all accessible child profiles for user: ${userId}`);
    
    // Get user's own children
    const ownChildren = await getChildProfiles(userId);
    console.log(`Found ${ownChildren.length} owned children for user ${userId}`);
    
    // Get user profile to check for coParents
    const userProfile = await getUserProfile(userId);
    
    if (!userProfile) {
      console.warn(`User profile not found for userId: ${userId}, returning only own children`);
      return ownChildren;
    }
    
    console.log(`User profile found: ${userProfile.email}`);
    // Check if user has coParents
    if (!userProfile.coParents || !Array.isArray(userProfile.coParents) || userProfile.coParents.length === 0) {
      console.log(`[getAllAccessibleChildProfiles] No co-parents found for user ${userProfile.email}, returning only own children:`, ownChildren.map(c => c.id));
      return ownChildren;
    }
    
    console.log(`[getAllAccessibleChildProfiles] User ${userProfile.email} has ${userProfile.coParents.length} co-parent entries.`);
    userProfile.coParents.forEach((cp, index) => {
      console.log(`[getAllAccessibleChildProfiles] Co-parent entry ${index}:`, {
        userId: cp.userId,
        email: cp.email,
        name: cp.name,
        sharedChildrenCount: cp.sharedChildren?.length || 0,
        sharedChildrenIds: cp.sharedChildren || []
      });
    });
    
    // Collect all shared children IDs from all co-parents
    const sharedChildrenIds: string[] = [];
    
    userProfile.coParents.forEach(coParent => {
      if (coParent.sharedChildren && Array.isArray(coParent.sharedChildren)) {
        console.log(`Co-parent ${coParent.email} shares ${coParent.sharedChildren.length} children`);
        coParent.sharedChildren.forEach((childId: string) => {
          if (childId && !sharedChildrenIds.includes(childId)) {
            sharedChildrenIds.push(childId);
          }
        });
      } else {
        console.warn(`Co-parent ${coParent.email} has no shared children or invalid format`);
      }
    });
    
    console.log(`[getAllAccessibleChildProfiles] Total unique shared children IDs collected: ${sharedChildrenIds.length}`, sharedChildrenIds);
    
    if (sharedChildrenIds.length === 0) {
      console.log('[getAllAccessibleChildProfiles] No shared children IDs found after processing coParents, returning only own children:', ownChildren.map(c => c.id));
      return ownChildren;
    }
    
    // Fetch details for each shared child
    const sharedChildrenPromises = sharedChildrenIds.map(async (childId) => {
      try {
        const childRef = doc(db, CHILD_PROFILES_COLLECTION, childId);
        const childDoc = await getDoc(childRef);
        
        if (!childDoc.exists()) {
          console.warn(`Shared child with ID ${childId} not found in database`);
          return null;
        }
        
        const childData = childDoc.data();
        if (!childData || !childData.name || childData.name === 'Child') {
          console.warn(`Shared child with ID ${childId} is invalid or deleted`);
          return null;
        }
        
        return docToChild(childDoc);
      } catch (error) {
        console.error(`Error fetching shared child ${childId}:`, error);
        return null;
      }
    });
    
    const sharedChildrenResults = await Promise.all(sharedChildrenPromises);
    const sharedChildren = sharedChildrenResults.filter(child => child !== null) as Child[];
    
    console.log(`[getAllAccessibleChildProfiles] Successfully retrieved ${sharedChildren.length} shared child documents:`, sharedChildren.map(c => c.id));
    
    // Combine own and shared children
    const allChildren = [...ownChildren];
    
    // Add shared children that aren't already in the list (avoid duplicates)
    sharedChildren.forEach(sharedChild => {
      if (!allChildren.some(child => child.id === sharedChild.id)) {
        allChildren.push(sharedChild);
      }
    });
    
    console.log(`[getAllAccessibleChildProfiles] Total accessible children for ${userProfile.email}: ${allChildren.length}`, allChildren.map(c => ({id: c.id, name: c.name})));
    return allChildren;
  } catch (error) {
    console.error('Error getting all accessible child profiles:', error);
    throw error;
  }
}; 