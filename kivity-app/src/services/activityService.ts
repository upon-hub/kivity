import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  getDocs,
  getDoc,
  orderBy,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { Activity, CreateActivityData, UpdateActivityData } from '../types/activity';

const COLLECTION_NAME = 'activities';

export const activityService = {
  async createActivity(userId: string, data: CreateActivityData): Promise<Activity> {
    const now = Date.now();
    const activityData = {
      ...data,
      recurrence: data.recurrence || 'none',
      createdBy: userId,
      createdAt: now,
      updatedAt: now,
    };

    const docRef = await addDoc(collection(db, COLLECTION_NAME), activityData);
    return {
      id: docRef.id,
      ...activityData,
    } as Activity;
  },

  async updateActivity(activityId: string, data: UpdateActivityData): Promise<void> {
    const activityRef = doc(db, COLLECTION_NAME, activityId);
    await updateDoc(activityRef, {
      ...data,
      updatedAt: Date.now(),
    });
  },

  async deleteActivity(activityId: string): Promise<void> {
    const activityRef = doc(db, COLLECTION_NAME, activityId);
    await deleteDoc(activityRef);
  },

  async getActivitiesByParent(userId: string): Promise<Activity[]> {
    const activitiesQuery = query(
      collection(db, COLLECTION_NAME),
      where('createdBy', '==', userId),
      orderBy('startTime')
    );

    const querySnapshot = await getDocs(activitiesQuery);
    return querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    } as Activity));
  },

  async getActivitiesByChild(childId: string): Promise<Activity[]> {
    const activitiesQuery = query(
      collection(db, COLLECTION_NAME),
      where('childId', '==', childId),
      orderBy('startTime')
    );

    const querySnapshot = await getDocs(activitiesQuery);
    return querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    } as Activity));
  },

  async getActivity(activityId: string): Promise<Activity | null> {
    const activityRef = doc(db, COLLECTION_NAME, activityId);
    const activityDoc = await getDoc(activityRef);
    
    if (!activityDoc.exists()) {
      return null;
    }

    return {
      id: activityDoc.id,
      ...activityDoc.data(),
    } as Activity;
  },
  
  // Get activities within date range
  async getActivitiesInRange(userId: string, startDate: string, endDate: string): Promise<Activity[]> {
    const activitiesQuery = query(
      collection(db, COLLECTION_NAME),
      where('createdBy', '==', userId),
      where('startTime', '>=', startDate),
      where('startTime', '<=', endDate),
      orderBy('startTime')
    );

    const querySnapshot = await getDocs(activitiesQuery);
    return querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    } as Activity));
  },
};

// Wrapper functions for simpler API
export const getActivities = (userId: string): Promise<Activity[]> => {
  return activityService.getActivitiesByParent(userId);
};

export const getActivitiesByChildId = (childId: string): Promise<Activity[]> => {
  return activityService.getActivitiesByChild(childId);
};

export const getActivity = (activityId: string): Promise<Activity | null> => {
  return activityService.getActivity(activityId);
};

export const addActivity = (
  userId: string,
  data: Omit<Activity, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
): Promise<Activity> => {
  return activityService.createActivity(userId, data as CreateActivityData);
};

export const updateActivity = async (
  activityId: string,
  data: Omit<Activity, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
): Promise<Activity | null> => {
  await activityService.updateActivity(activityId, data as UpdateActivityData);
  return activityService.getActivity(activityId);
};

export const deleteActivity = (activityId: string): Promise<void> => {
  return activityService.deleteActivity(activityId);
};

export const getActivitiesInDateRange = (
  userId: string,
  startDate: string,
  endDate: string
): Promise<Activity[]> => {
  return activityService.getActivitiesInRange(userId, startDate, endDate);
}; 