import { 
  db, 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  getDocs, 
  getDoc, 
  query, 
  where, 
  orderBy, 
  limit 
} from '../config/firebase';
import { Activity, CreateActivityData, UpdateActivityData } from '../types/activity';

const COLLECTION_NAME = 'activities';

/**
 * Helper function to convert a Firestore document to an Activity object
 */
const docToActivity = (doc: any): Activity => {
  const data = doc.data();
  return {
    id: doc.id,
    title: data?.title || '',
    description: data?.description || '',
    parentId: data?.parentId || '',
    childId: data?.childId || '',
    children: data?.children || [],
    startTime: data?.startTime || '',
    endTime: data?.endTime || '',
    date: data?.date || '',
    status: data?.status || 'pending',
    colorCode: data?.colorCode || '#1976d2',
    color: data?.color || data?.colorCode || '#1976d2',
    location: data?.location || '',
    notes: data?.notes || '',
    isRecurring: data?.isRecurring || false,
    recurrence: data?.recurrence || null,
    createdAt: data?.createdAt || new Date().toISOString(),
    updatedAt: data?.updatedAt || new Date().toISOString()
  };
};

/**
 * Create a new activity
 */
export const createActivity = async (activityData: CreateActivityData, userId: string): Promise<Activity> => {
  try {
    console.log('Creating activity with data:', JSON.stringify(activityData));
    
    const activity = {
      ...activityData,
      parentId: userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    console.log('Activity after adding parentId and timestamps:', JSON.stringify(activity));

    // Use the imported collection function
    const activitiesRef = collection(db, COLLECTION_NAME);
    console.log('Got collection reference');
    
    const docRef = await addDoc(activitiesRef, activity);
    console.log('Document added with ID:', docRef.id);
    
    const activityDoc = await getDoc(docRef);
    console.log('Retrieved document, exists:', activityDoc.exists());
    
    const result = docToActivity(activityDoc);
    console.log('Converted to activity object:', JSON.stringify(result));
    
    return result;
  } catch (error) {
    console.error('Error in createActivity:', error);
    throw error;
  }
};

/**
 * Get all activities for a user
 */
export const getActivities = async (userId: string): Promise<Activity[]> => {
  try {
    console.log('Getting activities for userId:', userId);
    // Use the imported collection function
    const activitiesRef = collection(db, COLLECTION_NAME);
    const q = query(activitiesRef, where("parentId", "==", userId));
    const querySnapshot = await getDocs(q);
    console.log('Query snapshot received, docs count:', querySnapshot.docs.length);
    const activities = querySnapshot.docs.map(docToActivity);
    console.log('Activities count:', activities.length);
    return activities;
  } catch (error) {
    console.error('Error getting activities:', error);
    return [];
  }
};

/**
 * Get activities by child ID
 */
export const getActivitiesByChild = async (childId: string): Promise<Activity[]> => {
  try {
    // Use the imported collection function
    const activitiesRef = collection(db, COLLECTION_NAME);
    const q = query(activitiesRef, where("childId", "==", childId));
    const querySnapshot = await getDocs(q);
    const activities = querySnapshot.docs.map(docToActivity);
    
    return activities;
  } catch (error) {
    console.error('Error getting activities by child:', error);
    return [];
  }
};

/**
 * Get a activity by ID
 */
export const getActivity = async (id: string): Promise<Activity | null> => {
  try {
    const docRef = doc(db, COLLECTION_NAME, id);
    const document = await getDoc(docRef);
    
    if (document.exists()) {
      return docToActivity(document);
    }
    
    return null;
  } catch (error) {
    console.error('Error getting activity:', error);
    return null;
  }
};

/**
 * Update a activity
 */
export const updateActivity = async (id: string, data: UpdateActivityData): Promise<void> => {
  const docRef = doc(db, COLLECTION_NAME, id);
  await updateDoc(docRef, {
    ...data,
    updatedAt: new Date().toISOString()
  });
};

/**
 * Delete a activity
 */
export const deleteActivity = async (id: string): Promise<void> => {
  const docRef = doc(db, COLLECTION_NAME, id);
  await deleteDoc(docRef);
};

/**
 * Wrapper function for createActivity (simplified API)
 */
export const addActivity = async (activityData: CreateActivityData, userId: string): Promise<Activity> => {
  return createActivity(activityData, userId);
};

/**
 * Wrapper function for getActivity (simplified API)
 */
export const getActivityById = async (id: string): Promise<Activity | null> => {
  return getActivity(id);
};

/**
 * Wrapper function for updateActivity (simplified API)
 */
export const updateActivityById = async (id: string, data: UpdateActivityData): Promise<void> => {
  return updateActivity(id, data);
};

/**
 * Wrapper function for deleteActivity (simplified API)
 */
export const deleteActivityById = async (id: string): Promise<void> => {
  return deleteActivity(id);
}; 