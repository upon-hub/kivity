import { db, collection, getDocs, query, where } from '../config/firebase';
import { Activity } from '../types/activity';
import { getActivities } from './activityService';

/**
 * Helper function to convert a document to an Activity object
 */
const docToActivity = (doc: any): Activity => {
  const data = doc.data();
  return {
    id: doc.id,
    title: data?.title || '',
    description: data?.description || '',
    parentId: data?.parentId || '',
    childId: data?.childId || '',
    startTime: data?.startTime || '',
    endTime: data?.endTime || '',
    date: data?.date || '',
    status: data?.status || 'pending',
    colorCode: data?.colorCode || '#1976d2',
    createdAt: data?.createdAt || new Date().toISOString(),
    updatedAt: data?.updatedAt || new Date().toISOString()
  };
};

/**
 * Get all activities for a user in a date range
 * @param userId the ID of the user
 * @param startDate the start date in YYYY-MM-DD format
 * @param endDate the end date in YYYY-MM-DD format
 * @returns a promise that resolves to an array of activities
 */
export const getActivitiesByDateRange = async (
  userId: string,
  startDate: string,
  endDate: string
): Promise<Activity[]> => {
  try {
    console.log(`Getting activities for user ${userId} from ${startDate} to ${endDate}`);
    // Get all activities and filter them by date range
    const allActivities = await getActivities(userId);
    return allActivities.filter(activity => {
      return activity.date >= startDate && activity.date <= endDate;
    });
  } catch (error) {
    console.error('Error getting activities by date range:', error);
    return [];
  }
};

/**
 * Get all activities for a date
 * @param userId the ID of the user
 * @param date the date in YYYY-MM-DD format
 * @returns a promise that resolves to an array of activities
 */
export const getActivitiesByDate = async (
  userId: string,
  date: string
): Promise<Activity[]> => {
  try {
    console.log(`Getting activities for user ${userId} on ${date}`);
    // Get all activities for the user
    const activitiesRef = collection(db, 'activities');
    const q = query(activitiesRef, 
      where("parentId", "==", userId),
      where("date", "==", date)
    );
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(docToActivity);
  } catch (error) {
    console.error('Error getting activities by date:', error);
    return [];
  }
};

/**
 * Get all activities for the current week
 * @param userId the ID of the user
 * @returns a promise that resolves to an array of activities
 */
export const getActivitiesForCurrentWeek = async (userId: string): Promise<Activity[]> => {
  const today = new Date();
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay());
  
  const endOfWeek = new Date(today);
  endOfWeek.setDate(today.getDate() + (6 - today.getDay()));
  
  const startDate = startOfWeek.toISOString().split('T')[0];
  const endDate = endOfWeek.toISOString().split('T')[0];
  
  return getActivitiesByDateRange(userId, startDate, endDate);
};

/**
 * Get all activities for the current month
 * @param userId the ID of the user
 * @returns a promise that resolves to an array of activities
 */
export const getActivitiesForCurrentMonth = async (userId: string): Promise<Activity[]> => {
  const today = new Date();
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  
  const startDate = startOfMonth.toISOString().split('T')[0];
  const endDate = endOfMonth.toISOString().split('T')[0];
  
  return getActivitiesByDateRange(userId, startDate, endDate);
}; 