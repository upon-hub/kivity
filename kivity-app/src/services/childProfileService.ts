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
  where
} from '../config/firebase';
import { Child, CreateChildProfileData, UpdateChildProfileData } from '../types/child';

const COLLECTION_NAME = 'childProfiles';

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
    imageUrl: data?.imageUrl || '',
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

    const childrenRef = collection(db, COLLECTION_NAME);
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
export const getChildProfiles = async (userId: string): Promise<Child[]> => {
  if (!userId) {
    console.error('getChildProfiles: Missing userId parameter');
    return [];
  }
  
  try {
    console.log('getChildProfiles: Fetching profiles for userId:', userId);
    const childrenRef = collection(db, COLLECTION_NAME);
    
    console.log('getChildProfiles: Creating query with parentId:', userId);
    const q = query(childrenRef, where("parentId", "==", userId));
    
    console.log('getChildProfiles: Executing query...');
    const querySnapshot = await getDocs(q);
    
    console.log('getChildProfiles: Query complete. Document count:', querySnapshot.docs.length);
    
    // If no documents, log this info
    if (querySnapshot.docs.length === 0) {
      console.log('getChildProfiles: No child profiles found for user:', userId);
    }
    
    const children = querySnapshot.docs.map(doc => {
      try {
        return docToChild(doc);
      } catch (docError) {
        console.error('getChildProfiles: Error processing document:', doc.id, docError);
        return null;
      }
    }).filter(child => child !== null) as Child[];
    
    console.log('getChildProfiles: Processed children data, valid profiles:', children.length);
    
    // Log the actual profile data for debugging
    children.forEach((child, index) => {
      console.log(`getChildProfiles: Child ${index + 1}:`, 
        JSON.stringify({
          id: child.id,
          name: child.name,
          parentId: child.parentId
        })
      );
    });
    
    return children;
  } catch (error) {
    console.error('getChildProfiles: Error fetching child profiles:', error);
    return [];
  }
};

/**
 * Get a child profile by ID
 */
export const getChildProfile = async (id: string): Promise<Child | null> => {
  try {
    const docRef = doc(db, COLLECTION_NAME, id);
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
    const docRef = doc(db, COLLECTION_NAME, id);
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
    const docRef = doc(db, COLLECTION_NAME, id);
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