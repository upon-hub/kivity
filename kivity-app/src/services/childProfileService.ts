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
  Timestamp
} from '../config/firebase';
import { Child, CreateChildProfileData, UpdateChildProfileData } from '../types/child';
import { getUserProfile } from './userService';

const CHILD_PROFILES_COLLECTION = 'childProfiles';

/**
 * Helper function to convert a Firestore document to a Child object
 */
const docToChild = (doc: any): Child => {
  const data = doc.data();
  return {
    id: doc.id,
    name: data?.name || '',
    parentId: data?.parentId || '',
    age: data?.age,
    gender: data?.gender,
    school: data?.school || '',
    grade: data?.grade,
    interests: data?.interests || [],
    notes: data?.notes || '',
    colorCode: data?.colorCode || '#1976d2',
    color: data?.color || '#1976d2',
    createdAt: data?.createdAt || new Date().toISOString(),
    updatedAt: data?.updatedAt || new Date().toISOString()
  };
};

/**
 * Create a new child profile
 */
export const createChildProfile = async (childData: CreateChildProfileData, userId: string): Promise<Child> => {
  try {
    console.log('Creating child profile with data:', JSON.stringify(childData));
    
    const childProfile = {
      ...childData,
      parentId: userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    console.log('Profile after adding timestamps:', JSON.stringify(childProfile));

    const childrenRef = collection(db, CHILD_PROFILES_COLLECTION);
    console.log('Got collection reference');
    
    const docRef = await addDoc(childrenRef, childProfile);
    console.log('Document added with ID:', docRef.id);
    
    const childDoc = await getDoc(docRef);
    console.log('Retrieved document, exists:', childDoc.exists());
    
    const result = docToChild(childDoc);
    console.log('Converted to child object:', JSON.stringify(result));
    
    return result;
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
    const q = query(collection(db, CHILD_PROFILES_COLLECTION), where('parentId', '==', parentId));
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => docToChild(doc));
  } catch (error) {
    console.error('Error getting child profiles:', error);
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
    const docRef = doc(db, CHILD_PROFILES_COLLECTION, id);
    await updateDoc(docRef, {
      ...data,
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error updating child profile:', error);
    throw error;
  }
};

/**
 * Delete a child profile
 */
export const deleteChildProfile = async (id: string): Promise<void> => {
  try {
    const docRef = doc(db, CHILD_PROFILES_COLLECTION, id);
    await deleteDoc(docRef);
  } catch (error) {
    console.error('Error deleting child profile:', error);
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
export const deleteChild = async (id: string): Promise<void> => {
  return deleteChildProfile(id);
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
      console.log(`No co-parents found for user ${userProfile.email}, returning only own children`);
      return ownChildren;
    }
    
    console.log(`Found ${userProfile.coParents.length} co-parent relationships:`, 
      userProfile.coParents.map(cp => ({email: cp.email, sharedChildren: cp.sharedChildren?.length || 0})));
    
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
    
    console.log(`Total unique shared children IDs: ${sharedChildrenIds.length}`);
    
    if (sharedChildrenIds.length === 0) {
      console.log('No shared children found, returning only own children');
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
        
        return docToChild(childDoc);
      } catch (error) {
        console.error(`Error fetching shared child ${childId}:`, error);
        return null;
      }
    });
    
    const sharedChildrenResults = await Promise.all(sharedChildrenPromises);
    const sharedChildren = sharedChildrenResults.filter(child => child !== null) as Child[];
    
    console.log(`Successfully retrieved ${sharedChildren.length} shared children`);
    
    // Combine own and shared children
    const allChildren = [...ownChildren];
    
    // Add shared children that aren't already in the list (avoid duplicates)
    sharedChildren.forEach(sharedChild => {
      if (!allChildren.some(child => child.id === sharedChild.id)) {
        allChildren.push(sharedChild);
      }
    });
    
    console.log(`Total accessible children: ${allChildren.length} (${ownChildren.length} own + ${sharedChildren.length} shared)`);
    return allChildren;
  } catch (error) {
    console.error('Error getting all accessible child profiles:', error);
    throw error;
  }
}; 