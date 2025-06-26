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
    console.log(`[getActivitiesByChild] Getting activities for childId: ${childId}`);
    const activitiesRef = collection(db, COLLECTION_NAME);
    
    // Query for activities where childId is the direct ID
    const qDirect = query(activitiesRef, where("childId", "==", childId));
    const directSnapshot = await getDocs(qDirect);
    console.log(`[getActivitiesByChild] Found ${directSnapshot.docs.length} activities where childId is direct for ${childId}`);
    const directActivities = directSnapshot.docs.map(docToActivity);
    
    // Query for activities where childId is in the 'children' array
    const qMulti = query(activitiesRef, where("children", "array-contains", childId));
    const multiSnapshot = await getDocs(qMulti);
    console.log(`[getActivitiesByChild] Found ${multiSnapshot.docs.length} activities where ${childId} is in children array`);
    const multiActivities = multiSnapshot.docs.map(docToActivity);
    
    const allActivitiesMap = new Map<string, Activity>();
    directActivities.forEach(act => allActivitiesMap.set(act.id, act));
    multiActivities.forEach(act => {
      if (!allActivitiesMap.has(act.id)) {
        allActivitiesMap.set(act.id, act);
      }
    });
    
    const combinedActivities = Array.from(allActivitiesMap.values());
    console.log(`[getActivitiesByChild] Total unique activities for child ${childId}: ${combinedActivities.length}. Activities:`, JSON.stringify(combinedActivities.map(a => ({id: a.id, title: a.title, parentId: a.parentId, childId: a.childId, children: a.children})), null, 2));
    return combinedActivities;
  } catch (error) {
    console.error(`[getActivitiesByChild] Error getting activities by child ${childId}:`, error);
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
    console.log(`[getAllAccessibleActivities] Getting all accessible activities for userId: ${userId}`);
    
    // 1. Get user's own activities (where parentId is userId)
    const userActivities = await getActivities(userId); // getActivities already logs sufficiently
    console.log(`[getAllAccessibleActivities] User's own activities (parentId === ${userId}): ${userActivities.length}`, JSON.stringify(userActivities.map(a=> ({id: a.id, title: a.title})), null, 2));
    
    const userProfile = await getUserProfile(userId);
    if (!userProfile) {
      console.log(`[getAllAccessibleActivities] No user profile found for ${userId}, returning only own activities.`);
      return userActivities;
    }
    console.log(`[getAllAccessibleActivities] User profile for ${userId}:`, JSON.stringify(userProfile, null, 2));

    // General co-parent logic
    if (!userProfile.coParents || userProfile.coParents.length === 0) {
      console.log(`[getAllAccessibleActivities] No coParents found for ${userProfile.email}. Returning only own activities.`);
      return userActivities;
    }
    console.log(`[getAllAccessibleActivities] Processing ${userProfile.coParents.length} coParent entries for ${userProfile.email}.`);

    let allSharedActivities: Activity[] = [];
    for (const coParent of userProfile.coParents) {
      if (coParent.sharedChildren && coParent.sharedChildren.length > 0) {
        console.log(`[getAllAccessibleActivities] CoParent ${coParent.email} shares children:`, coParent.sharedChildren);
        for (const childId of coParent.sharedChildren) {
          console.log(`[getAllAccessibleActivities] Fetching activities for shared child ID: ${childId} (shared via ${coParent.email})`);
          const childActivities = await getActivitiesByChild(childId);
          
          // Mark activities as shared if they're not owned by the current user
          const markedActivities = childActivities.map(activity => {
            if (activity.parentId !== userId) {
              return {
                ...activity,
                isShared: true,
                sharedBy: coParent.email,
                originalParentId: activity.parentId
              };
            }
            return activity;
          });
          
          allSharedActivities = allSharedActivities.concat(markedActivities);
        }
      } else {
        console.log(`[getAllAccessibleActivities] CoParent ${coParent.email} has no shared children listed.`);
      }
    }
    console.log(`[getAllAccessibleActivities] Total activities fetched from all shared children: ${allSharedActivities.length}`);

    const finalActivities = [...userActivities];
    allSharedActivities.forEach(sharedAct => {
      if (!finalActivities.some(act => act.id === sharedAct.id)) {
        finalActivities.push(sharedAct);
      }
    });

    console.log(`[getAllAccessibleActivities] Total accessible activities for ${userProfile.email}: ${finalActivities.length} (Own: ${userActivities.length}, Shared: ${allSharedActivities.length - userActivities.filter(ua => allSharedActivities.some(sa => sa.id === ua.id)).length} unique shared). Returning.`);
    console.log(`[getAllAccessibleActivities] Final list for ${userProfile.email}:`, JSON.stringify(finalActivities.map(a => ({id: a.id, title: a.title, parentId: a.parentId, isShared: a.isShared, sharedBy: a.sharedBy})), null, 2));
    return finalActivities;
  } catch (error) {
    console.error('[getAllAccessibleActivities] Error:', error);
    return [];
  }
}; 