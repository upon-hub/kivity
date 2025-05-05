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
  limit,
  serverTimestamp
} from '../config/firebase';
import { Activity, CreateActivityData, UpdateActivityData } from '../types/activity';
import { QueryDocumentSnapshot } from 'firebase/firestore';
import { getUserProfile } from '../services/userService';
import { getSharedChildren } from '../services/coParentService';

const COLLECTION_NAME = 'activities';

/**
 * Helper function to convert a Firestore document to an Activity object
 */
const docToActivity = (doc: any): Activity => {
  const data = doc.data();
  console.log('Raw activity data from Firestore:', data);
  
  // Process recurrence data carefully if it exists
  let recurrence = null;
  if (data.isRecurring && data.recurrence) {
    // Preserve original structure, especially endDate
    recurrence = {
      pattern: data.recurrence?.pattern || 'daily',
      days: data.recurrence?.days || [],
      interval: data.recurrence?.interval || 1,
      endDate: data.recurrence?.endDate || '' // Keep endDate exactly as stored
    };
    console.log('Processed recurrence data from Firestore:', recurrence);
  }
  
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
    recurrence: recurrence,
    childName: data?.childName || '',
    createdAt: data?.createdAt || new Date().toISOString(),
    updatedAt: data?.updatedAt || new Date().toISOString()
  };
};

/**
 * Create a new activity
 */
export const createActivity = async (activityData: CreateActivityData, userId: string): Promise<Activity> => {
  console.log('Creating activity with data:', activityData);
  
  try {
    const activityRef = await addDoc(collection(db, 'activities'), {
      ...activityData,
      parentId: userId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    
    console.log('Activity created with ID:', activityRef.id);
    
    // Return a properly shaped Activity object with all required fields
    const newActivity: Activity = {
      id: activityRef.id,
      title: activityData.title,
      description: activityData.description,
      parentId: userId,
      childId: activityData.childId || '',
      childName: '',  // This is added in the Activity type but not in CreateActivityData
      children: Array.isArray(activityData.children) ? activityData.children : [],
      startTime: activityData.startTime || '',
      endTime: activityData.endTime || '',
      date: activityData.date || '',
      status: activityData.status || 'pending',
      colorCode: activityData.color || '#1976d2', // Use color as colorCode
      color: activityData.color || '#1976d2',
      location: activityData.location || '',
      notes: activityData.notes || '',
      isRecurring: activityData.isRecurring || false,
      recurrence: activityData.recurrence || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    return newActivity;
  } catch (error) {
    console.error('Error creating activity:', error);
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
    console.log('Getting activities for childId:', childId);
    // Use the imported collection function
    const activitiesRef = collection(db, COLLECTION_NAME);
    const q = query(activitiesRef, where("childId", "==", childId));
    const querySnapshot = await getDocs(q);
    console.log(`Found ${querySnapshot.docs.length} activities for child ${childId}`);
    const activities = querySnapshot.docs.map(docToActivity);
    
    // Also check activities that have this child in the children array
    const qMulti = query(activitiesRef, where("children", "array-contains", childId));
    const multiSnapshot = await getDocs(qMulti);
    console.log(`Found ${multiSnapshot.docs.length} activities with child ${childId} in children array`);
    
    // Combine the results, avoiding duplicates
    const multiActivities = multiSnapshot.docs.map(docToActivity);
    const allActivities = [...activities];
    
    // Add activities from multiActivities if they don't already exist in allActivities
    for (const activity of multiActivities) {
      if (!allActivities.some(a => a.id === activity.id)) {
        allActivities.push(activity);
      }
    }
    
    console.log(`Total activities for child ${childId}: ${allActivities.length}`);
    return allActivities;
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
export const updateActivity = async (activityId: string, activityData: UpdateActivityData): Promise<Activity> => {
  console.log('Updating activity with ID:', activityId, 'Data:', JSON.stringify(activityData, null, 2));
  
  try {
    // Create a clean copy of the data to update
    let dataToUpdate: any = JSON.parse(JSON.stringify(activityData));
    
    // Handle recurrence data to ensure endDate is properly preserved
    if (dataToUpdate.isRecurring && dataToUpdate.recurrence) {
      console.log('Processing recurrence data for Firestore update:', typeof dataToUpdate.recurrence, dataToUpdate.recurrence);
      
      // Ensure we have a proper recurrence object
      if (typeof dataToUpdate.recurrence === 'string') {
        try {
          dataToUpdate.recurrence = JSON.parse(dataToUpdate.recurrence);
          console.log('Successfully parsed recurrence from string:', dataToUpdate.recurrence);
        } catch (e) {
          console.error('Error parsing recurrence JSON:', e);
          // Create a default recurrence object if parsing fails
          dataToUpdate.recurrence = {
            pattern: 'weekly',
            days: ['monday'],
            interval: 1,
            endDate: ''
          };
        }
      }
      
      // Ensure endDate is explicitly set
      if (!dataToUpdate.recurrence) {
        dataToUpdate.recurrence = { 
          pattern: 'weekly', 
          days: ['monday'], 
          interval: 1, 
          endDate: '' 
        };
      } else {
        // Make sure endDate exists in the recurrence object
        if (!('endDate' in dataToUpdate.recurrence)) {
          console.log('Adding missing endDate field to recurrence object');
          dataToUpdate.recurrence.endDate = '';
        } else if (dataToUpdate.recurrence.endDate === null || dataToUpdate.recurrence.endDate === undefined) {
          console.log('Replacing null/undefined endDate with empty string');
          dataToUpdate.recurrence.endDate = '';
        } else if (typeof dataToUpdate.recurrence.endDate !== 'string') {
          console.warn('Converting non-string endDate to string:', dataToUpdate.recurrence.endDate);
          dataToUpdate.recurrence.endDate = String(dataToUpdate.recurrence.endDate);
        }
      }
      
      console.log('Final recurrence object for Firestore:', dataToUpdate.recurrence);
      console.log('endDate present in recurrence?', 'endDate' in dataToUpdate.recurrence);
      console.log('endDate value:', dataToUpdate.recurrence.endDate);
    }
    
    console.log('Final data structure being sent to Firestore:', JSON.stringify(dataToUpdate, null, 2));
    
    // Update the document in Firestore
    const activityRef = doc(db, 'activities', activityId);
    await updateDoc(activityRef, {
      ...dataToUpdate,
      updatedAt: serverTimestamp()
    });
    
    console.log('Activity updated successfully in Firestore');
    
    // Get the current activity to ensure we return a properly shaped object
    const activityDoc = await getDoc(activityRef);
    if (activityDoc.exists()) {
      return docToActivity(activityDoc);
    }
    
    // Fetch the existing activity first to ensure we have all required fields
    const existingActivity = await getActivity(activityId);
    if (existingActivity) {
      return {
        ...existingActivity,
        ...dataToUpdate,
        updatedAt: new Date().toISOString()
      };
    }
    
    // If the activity doesn't exist (shouldn't happen), return a properly shaped object with defaults
    return {
      id: activityId,
      title: dataToUpdate.title || '',
      description: dataToUpdate.description || '',
      parentId: dataToUpdate.parentId || '',
      childId: dataToUpdate.childId || '',
      childName: dataToUpdate.childName || '',
      startTime: dataToUpdate.startTime || '',
      endTime: dataToUpdate.endTime || '',
      date: dataToUpdate.date || '',
      status: dataToUpdate.status || 'pending',
      colorCode: dataToUpdate.colorCode || '#1976d2',
      color: dataToUpdate.color || dataToUpdate.colorCode || '#1976d2',
      isRecurring: dataToUpdate.isRecurring || false,
      recurrence: dataToUpdate.recurrence || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      children: [],
      location: dataToUpdate.location || '',
      notes: dataToUpdate.notes || ''
    };
  } catch (error) {
    console.error('Error updating activity:', error);
    throw error;
  }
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
export const updateActivityById = async (id: string, data: UpdateActivityData): Promise<Activity> => {
  return updateActivity(id, data);
};

/**
 * Wrapper function for deleteActivity (simplified API)
 */
export const deleteActivityById = async (id: string): Promise<void> => {
  return deleteActivity(id);
};

// Helper to convert Firestore document to Activity
const convertDocToActivity = (doc: QueryDocumentSnapshot): Activity => {
  const data = doc.data();
  console.log('Converting doc to activity:', doc.id, data);
  
  // Process recurrence data more carefully if it exists
  let recurrence = null;
  if (data.isRecurring && data.recurrence) {
    // Preserve original structure, especially endDate
    recurrence = {
      pattern: data.recurrence?.pattern || 'daily',
      days: data.recurrence?.days || [],
      interval: data.recurrence?.interval || 1,
      endDate: data.recurrence?.endDate || '' // Keep endDate exactly as stored
    };
    console.log('Processed recurrence data in convertDocToActivity:', recurrence);
  }
  
  return {
    id: doc.id,
    title: data.title || '',
    description: data.description || '',
    parentId: data.parentId || '',
    childId: data.childId || '',
    childName: data.childName || '',
    children: data.children || [],
    startTime: data.startTime || '',
    endTime: data.endTime || '',
    date: data.date || '',
    status: data.status || 'pending',
    colorCode: data.colorCode || '#1976d2',
    color: data.color || data.colorCode || '#1976d2',
    location: data.location || '',
    notes: data.notes || '',
    isRecurring: !!data.isRecurring,
    recurrence: recurrence,
    createdAt: data.createdAt || new Date().toISOString(),
    updatedAt: data.updatedAt || new Date().toISOString()
  };
};

/**
 * Get all activities accessible by a user (both owned and from co-parent shared children)
 */
export const getAllAccessibleActivities = async (userId: string): Promise<Activity[]> => {
  try {
    console.log('Getting all accessible activities for userId:', userId);
    
    // 1. Get user's own activities
    const userActivities = await getActivities(userId);
    console.log('User own activities:', userActivities.length);
    
    // 2. Get user profile to access co-parent relationships
    const userProfile = await getUserProfile(userId);
    console.log('User profile retrieved, has profile?', !!userProfile);
    
    if (!userProfile) {
      console.log('No user profile found, returning only own activities');
      return userActivities;
    }
    
    console.log('User has coParents array?', !!userProfile.coParents);
    console.log('coParents array length:', userProfile.coParents ? userProfile.coParents.length : 0);
    
    if (!userProfile.coParents || userProfile.coParents.length === 0) {
      // No co-parents, just return own activities
      console.log('No co-parents found, returning only own activities');
      return userActivities;
    }
    
    // Log co-parent details
    console.log('Co-parent details:');
    userProfile.coParents.forEach((cp: any, index: number) => {
      console.log(`Co-parent ${index + 1}:`, {
        email: cp.email,
        name: cp.name,
        hasSharedChildren: !!cp.sharedChildren,
        sharedChildrenCount: cp.sharedChildren ? cp.sharedChildren.length : 0,
        sharedChildren: cp.sharedChildren || []
      });
    });
    
    // 3. Process each co-parent to get shared children
    const sharedChildActivities: Activity[] = [];
    
    for (const coParent of userProfile.coParents as Array<{
      userId: string;
      email: string;
      name: string;
      sharedChildren: string[];
      since: string;
    }>) {
      // Get IDs of children shared with this co-parent
      const sharedChildIds = coParent.sharedChildren || [];
      console.log(`Processing co-parent ${coParent.email} with ${sharedChildIds.length} shared children`);
      console.log('Shared child IDs:', sharedChildIds);
      
      if (sharedChildIds.length > 0) {
        // For each shared child, get their activities
        for (const childId of sharedChildIds) {
          console.log(`Fetching activities for shared child ID: ${childId}`);
          const childActivities = await getActivitiesByChild(childId);
          console.log(`Found ${childActivities.length} activities for shared child ${childId}`);
          
          if (childActivities.length > 0) {
            console.log('First activity details:', {
              id: childActivities[0].id,
              title: childActivities[0].title,
              childId: childActivities[0].childId,
              children: childActivities[0].children
            });
          }
          
          // Add to collection of shared activities
          sharedChildActivities.push(...childActivities);
        }
      }
    }
    
    console.log(`Total shared child activities found: ${sharedChildActivities.length}`);
    
    // 4. Combine all activities (removing duplicates by ID)
    const allActivities = [...userActivities];
    
    // Add shared activities, avoiding duplicates
    for (const activity of sharedChildActivities) {
      if (!allActivities.some(act => act.id === activity.id)) {
        allActivities.push(activity);
      }
    }
    
    console.log('Total accessible activities:', allActivities.length, '(own:', userActivities.length, '+ shared:', sharedChildActivities.length, ')');
    return allActivities;
  } catch (error) {
    console.error('Error getting all accessible activities:', error);
    return [];
  }
}; 