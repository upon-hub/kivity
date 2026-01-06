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
import { QueryDocumentSnapshot } from 'firebase/firestore';
import { getUserProfile } from '../services/userService';
import { getSharedChildren } from '../services/coParentService';
import { logger } from '../utils/logger';

const COLLECTION_NAME = 'activities';

/**
 * Helper function to convert a Firestore document to an Activity object
 */
const docToActivity = (doc: any): Activity => {
  const data = doc.data();
  logger.debug('Raw activity data from Firestore', { docId: doc.id, data });

  // Sanitize and validate data from Firestore
  const title = typeof data?.title === 'string' ? data.title.trim() : '';
  const description = typeof data?.description === 'string' ? data.description.trim() : '';
  const parentId = typeof data?.parentId === 'string' ? data.parentId.trim() : '';
  const childId = typeof data?.childId === 'string' ? data.childId.trim() : '';
  const startTime = typeof data?.startTime === 'string' ? data.startTime.trim() : '';
  const endTime = typeof data?.endTime === 'string' ? data.endTime.trim() : '';
  const date = typeof data?.date === 'string' ? data.date.trim() : '';
  const location = typeof data?.location === 'string' ? data.location.trim() : '';
  const notes = typeof data?.notes === 'string' ? data.notes.trim() : '';
  const childName = typeof data?.childName === 'string' ? data.childName.trim() : '';

  // Sanitize children array
  const children = Array.isArray(data?.children)
    ? data.children.filter((id: any) => typeof id === 'string' && id.trim() !== '')
    : [];

  // Sanitize status
  const validStatuses = ['pending', 'completed', 'cancelled'];
  const status = validStatuses.includes(data?.status) ? data.status : 'pending';

  // Sanitize color codes
  const colorCode = typeof data?.colorCode === 'string' && data.colorCode.match(/^#[0-9A-Fa-f]{6}$/)
    ? data.colorCode : '#1976d2';
  const color = typeof data?.color === 'string' && data.color.match(/^#[0-9A-Fa-f]{6}$/)
    ? data.color : colorCode;

  // Process recurrence data carefully if it exists
  let recurrence = null;
  if (data?.isRecurring && data?.recurrence && typeof data.recurrence === 'object') {
    const validPatterns = ['daily', 'weekly', 'monthly'];
    if (validPatterns.includes(data.recurrence.pattern)) {
      recurrence = {
        pattern: data.recurrence.pattern,
        days: Array.isArray(data.recurrence.days)
          ? data.recurrence.days.filter((day: any) => typeof day === 'string')
          : [],
        interval: typeof data.recurrence.interval === 'number' && data.recurrence.interval > 0
          ? data.recurrence.interval : 1,
        endDate: typeof data.recurrence.endDate === 'string' ? data.recurrence.endDate.trim() : ''
      };
    }
    logger.debug('Processed recurrence data from Firestore', { recurrence });
  }

  return {
    id: doc.id || '',
    title,
    description,
    parentId,
    childId,
    children,
    startTime,
    endTime,
    date,
    status,
    colorCode,
    color,
    location,
    notes,
    isRecurring: Boolean(data?.isRecurring),
    recurrence,
    childName,
    createdAt: typeof data?.createdAt === 'string' ? data.createdAt : new Date().toISOString(),
    updatedAt: typeof data?.updatedAt === 'string' ? data.updatedAt : new Date().toISOString()
  };
};

// Sanitize and validate activity data
const sanitizeActivityData = (activityData: CreateActivityData, userId: string): CreateActivityData => {
  // Sanitize title
  const title = typeof activityData.title === 'string' ? activityData.title.trim() : '';
  if (!title) {
    throw new Error('Activity title is required');
  }

  // Sanitize and validate date
  const date = typeof activityData.date === 'string' ? activityData.date.trim() : '';
  if (!date) {
    throw new Error('Activity date is required');
  }

  // Validate date format (YYYY-MM-DD)
  if (!date.match(/^\d{4}-\d{2}-\d{2}$/)) {
    throw new Error('Invalid date format. Expected YYYY-MM-DD');
  }

  // Sanitize and validate time
  const startTime = typeof activityData.startTime === 'string' ? activityData.startTime.trim() : '';
  if (!startTime) {
    throw new Error('Activity start time is required');
  }

  const endTime = typeof activityData.endTime === 'string' ? activityData.endTime.trim() : startTime;

  // Validate time format (HH:MM)
  const timePattern = /^\d{2}:\d{2}$/;
  if (!timePattern.test(startTime)) {
    throw new Error('Invalid start time format. Expected HH:MM');
  }
  if (endTime && !timePattern.test(endTime)) {
    throw new Error('Invalid end time format. Expected HH:MM');
  }

  // Sanitize children array
  const children = Array.isArray(activityData.children)
    ? activityData.children.filter((id: any) => typeof id === 'string' && id.trim() !== '')
    : [];

  if (children.length === 0) {
    throw new Error('At least one child must be assigned to the activity');
  }

  // Sanitize other fields
  const description = typeof activityData.description === 'string' ? activityData.description.trim() : '';
  const location = typeof activityData.location === 'string' ? activityData.location.trim() : '';
  const notes = typeof activityData.notes === 'string' ? activityData.notes.trim() : '';
  const color = typeof activityData.color === 'string' && activityData.color.match(/^#[0-9A-Fa-f]{6}$/)
    ? activityData.color : '#1976d2';

  // Sanitize recurrence if present
  let recurrence = null;
  if (activityData.isRecurring && activityData.recurrence) {
    const rec = activityData.recurrence;
    const validPatterns = ['daily', 'weekly', 'monthly'];
    if (validPatterns.includes(rec.pattern)) {
      recurrence = {
        pattern: rec.pattern,
        days: Array.isArray(rec.days) ? rec.days.filter((day: any) => typeof day === 'string') : [],
        interval: typeof rec.interval === 'number' && rec.interval > 0 ? rec.interval : 1,
        endDate: typeof rec.endDate === 'string' ? rec.endDate.trim() : ''
      };
    }
  }

  return {
    ...activityData,
    title,
    description,
    location,
    notes,
    date,
    startTime,
    endTime,
    children,
    childId: children[0], // Primary child
    color,
    parentId: userId,
    status: 'pending',
    isRecurring: Boolean(activityData.isRecurring),
    recurrence,
    isCompleted: false
  };
};

/**
 * Create a new activity
 */
export const createActivity = async (activityData: CreateActivityData, userId: string): Promise<Activity> => {
  logger.debug('Creating activity', { activityData, userId });

  try {
    // Validate user ID
    if (!userId || typeof userId !== 'string') {
      throw new Error('Valid user ID is required');
    }

    // Sanitize and validate activity data
    const sanitizedData = sanitizeActivityData(activityData, userId);

    // Clean and prepare data for Firestore
    const now = new Date().toISOString();

    const dataToSave = {
      title: sanitizedData.title,
      description: sanitizedData.description,
      parentId: sanitizedData.parentId,
      childId: sanitizedData.childId,
      children: sanitizedData.children,
      startTime: sanitizedData.startTime,
      endTime: sanitizedData.endTime,
      date: sanitizedData.date,
      status: sanitizedData.status,
      colorCode: sanitizedData.color,
      color: sanitizedData.color,
      location: sanitizedData.location,
      notes: sanitizedData.notes,
      isRecurring: sanitizedData.isRecurring,
      recurrence: sanitizedData.recurrence,
      isCompleted: sanitizedData.isCompleted,
      createdAt: now,
      updatedAt: now
    };

    logger.debug('Saving activity to Firestore', { dataToSave });

    const activityRef = await addDoc(collection(db, 'activities'), dataToSave);

    logger.debug('Activity created successfully', { activityId: activityRef.id });
    
    // Return a properly shaped Activity object with all required fields
    const newActivity: Activity = {
      id: activityRef.id,
      title: dataToSave.title,
      description: dataToSave.description,
      parentId: dataToSave.parentId,
      childId: dataToSave.childId,
      childName: '',  // This will be populated when fetching
      children: dataToSave.children || [],
      startTime: dataToSave.startTime,
      endTime: dataToSave.endTime,
      date: dataToSave.date,
      status: dataToSave.status,
      colorCode: dataToSave.colorCode,
      color: dataToSave.color,
      location: dataToSave.location,
      notes: dataToSave.notes,
      isRecurring: dataToSave.isRecurring,
      recurrence: dataToSave.recurrence,
      createdAt: dataToSave.createdAt,
      updatedAt: dataToSave.updatedAt
    };

    return newActivity;
  } catch (error: any) {
    logger.error('Error creating activity', error);

    // Provide more detailed error information
    if (error?.code) {
      logger.error('Firebase error details', error, { code: error.code, message: error.message });
      
      if (error.code === 'permission-denied') {
        throw new Error('Permission denied: You do not have access to create activities. Please check your login status.');
      } else if (error.code === 'unauthenticated') {
        throw new Error('Authentication required: Please log in to create activities.');
      } else if (error.code === 'invalid-argument') {
        throw new Error('Invalid data: Please check that all required fields are filled correctly.');
      }
    }
    
    // Re-throw the original error if we can't provide a better message
    throw new Error(`Failed to create activity: ${error.message || 'Unknown error'}`);
  }
};

/**
 * Get all activities for a user
 */
export const getActivities = async (userId: string): Promise<Activity[]> => {
  try {
    logger.debug('Getting activities for user', { userId });
    // Use the imported collection function
    const activitiesRef = collection(db, COLLECTION_NAME);
    const q = query(activitiesRef, where("parentId", "==", userId));
    const querySnapshot = await getDocs(q);
    logger.debug('Query snapshot received', { docsCount: querySnapshot.docs.length, userId });
    const activities = querySnapshot.docs.map(docToActivity);
    logger.debug('Activities fetched', { count: activities.length, userId });
    return activities;
  } catch (error) {
    logger.error('Error getting activities', error, { userId });
    return [];
  }
};

/**
 * Get activities by child ID
 */
export const getActivitiesByChild = async (childId: string): Promise<Activity[]> => {
  try {
    logger.debug('Getting activities for child', { childId });
    const activitiesRef = collection(db, COLLECTION_NAME);

    // Query for activities where childId is the direct ID
    const qDirect = query(activitiesRef, where("childId", "==", childId));
    const directSnapshot = await getDocs(qDirect);
    logger.debug('Found direct activities for child', { childId, count: directSnapshot.docs.length });
    const directActivities = directSnapshot.docs.map(docToActivity);

    // Query for activities where childId is in the 'children' array
    const qMulti = query(activitiesRef, where("children", "array-contains", childId));
    const multiSnapshot = await getDocs(qMulti);
    logger.debug('Found multi-child activities', { childId, count: multiSnapshot.docs.length });
    const multiActivities = multiSnapshot.docs.map(docToActivity);

    const allActivitiesMap = new Map<string, Activity>();
    directActivities.forEach(act => allActivitiesMap.set(act.id, act));
    multiActivities.forEach(act => {
      if (!allActivitiesMap.has(act.id)) {
        allActivitiesMap.set(act.id, act);
      }
    });

    const combinedActivities = Array.from(allActivitiesMap.values());
    logger.debug('Total unique activities for child', {
      childId,
      totalCount: combinedActivities.length,
      activities: combinedActivities.map(a => ({ id: a.id, title: a.title, parentId: a.parentId }))
    });
    return combinedActivities;
  } catch (error) {
    logger.error('Error getting activities by child', error, { childId });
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
    logger.error('Error getting activity', error, { activityId: id });
    return null;
  }
};

/**
 * Update a activity
 */
export const updateActivity = async (activityId: string, activityData: UpdateActivityData): Promise<Activity> => {
  logger.debug('Updating activity', { activityId, activityData });

  try {
    // Create a clean copy of the data to update
    let dataToUpdate: any = JSON.parse(JSON.stringify(activityData));

    // Handle recurrence data to ensure endDate is properly preserved
    if (dataToUpdate.isRecurring && dataToUpdate.recurrence) {
      logger.debug('Processing recurrence data for Firestore update', {
        type: typeof dataToUpdate.recurrence,
        recurrence: dataToUpdate.recurrence
      });

      // Ensure we have a proper recurrence object
      if (typeof dataToUpdate.recurrence === 'string') {
        try {
          dataToUpdate.recurrence = JSON.parse(dataToUpdate.recurrence);
          logger.debug('Successfully parsed recurrence from string', { recurrence: dataToUpdate.recurrence });
        } catch (e) {
          logger.error('Error parsing recurrence JSON', e);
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
          logger.debug('Adding missing endDate field to recurrence object');
          dataToUpdate.recurrence.endDate = '';
        } else if (dataToUpdate.recurrence.endDate === null || dataToUpdate.recurrence.endDate === undefined) {
          logger.debug('Replacing null/undefined endDate with empty string');
          dataToUpdate.recurrence.endDate = '';
        } else if (typeof dataToUpdate.recurrence.endDate !== 'string') {
          logger.warn('Converting non-string endDate to string', { endDate: dataToUpdate.recurrence.endDate });
          dataToUpdate.recurrence.endDate = String(dataToUpdate.recurrence.endDate);
        }
      }

      logger.debug('Final recurrence object for Firestore', {
        recurrence: dataToUpdate.recurrence,
        hasEndDate: 'endDate' in dataToUpdate.recurrence,
        endDateValue: dataToUpdate.recurrence.endDate
      });
    }

    logger.debug('Final data structure being sent to Firestore', { dataToUpdate });
    
    // Update the document in Firestore
    const activityRef = doc(db, 'activities', activityId);
    await updateDoc(activityRef, {
      ...dataToUpdate,
      updatedAt: new Date().toISOString()
    });

    logger.debug('Activity updated successfully in Firestore', { activityId });
    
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
    logger.error('Error updating activity', error, { activityId });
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
  logger.debug('Converting doc to activity', { docId: doc.id, data });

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
    logger.debug('Processed recurrence data in convertDocToActivity', { recurrence });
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
    logger.debug('Getting all accessible activities for user', { userId });

    // 1. Get user's own activities (where parentId is userId)
    const userActivities = await getActivities(userId); // getActivities already logs sufficiently
    logger.debug('User\'s own activities fetched', {
      userId,
      count: userActivities.length,
      activities: userActivities.map(a => ({ id: a.id, title: a.title }))
    });

    const userProfile = await getUserProfile(userId);
    if (!userProfile) {
      logger.debug('No user profile found, returning only own activities', { userId });
      return userActivities;
    }
    logger.debug('User profile fetched', { userId, userProfile });

    // General co-parent logic
    if (!userProfile.coParents || userProfile.coParents.length === 0) {
      logger.debug('No coParents found, returning only own activities', { email: userProfile.email });
      return userActivities;
    }
    logger.debug('Processing coParent entries', { email: userProfile.email, coParentCount: userProfile.coParents.length });

    let allSharedActivities: Activity[] = [];
    for (const coParent of userProfile.coParents) {
      if (coParent.sharedChildren && coParent.sharedChildren.length > 0) {
        logger.debug('CoParent shares children', { coParentEmail: coParent.email, sharedChildren: coParent.sharedChildren });
        for (const childId of coParent.sharedChildren) {
          logger.debug('Fetching activities for shared child', { childId, sharedVia: coParent.email });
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
        logger.debug('CoParent has no shared children listed', { coParentEmail: coParent.email });
      }
    }
    logger.debug('Total activities fetched from all shared children', { count: allSharedActivities.length });

    const finalActivities = [...userActivities];
    allSharedActivities.forEach(sharedAct => {
      if (!finalActivities.some(act => act.id === sharedAct.id)) {
        finalActivities.push(sharedAct);
      }
    });

    const uniqueSharedCount = allSharedActivities.length - userActivities.filter(ua => allSharedActivities.some(sa => sa.id === ua.id)).length;
    logger.debug('Total accessible activities', {
      email: userProfile.email,
      totalCount: finalActivities.length,
      ownCount: userActivities.length,
      uniqueSharedCount
    });
    logger.debug('Final accessible activities list', {
      email: userProfile.email,
      activities: finalActivities.map(a => ({ id: a.id, title: a.title, parentId: a.parentId, isShared: a.isShared, sharedBy: a.sharedBy }))
    });
    return finalActivities;
  } catch (error) {
    logger.error('Error getting all accessible activities', error, { userId });
    return [];
  }
}; 