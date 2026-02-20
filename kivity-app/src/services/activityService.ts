import api from './api';
import { Activity, CreateActivityData, UpdateActivityData } from '../types/activity';
import { logger } from '../utils/logger';

const ENDPOINT = '/activities';

/**
 * Helper to ensure activity dates/times are strings (JSON friendly)
 */
const sanitizeActivity = (activity: any): Activity => {
  return {
    ...activity,
    createdAt: activity.createdAt || new Date().toISOString(),
    updatedAt: activity.updatedAt || new Date().toISOString(),
    // Ensure arrays are initialized
    children: activity.children || [],
    recurrence: activity.recurrence || null,
    isRecurring: !!activity.isRecurring
  };
};

/**
 * Create a new activity
 */
export const createActivity = async (activityData: CreateActivityData, userId: string): Promise<Activity> => {
  try {
    const response = await api.post(ENDPOINT, { ...activityData, parentId: userId });
    return sanitizeActivity(response.data);
  } catch (error: any) {
    logger.error('Error creating activity', error);
    throw error;
  }
};

/**
 * Get all activities for a user
 */
export const getActivities = async (userId: string): Promise<Activity[]> => {
  try {
    const response = await api.get(`${ENDPOINT}?parentId=${userId}`);
    return Array.isArray(response.data) ? response.data.map(sanitizeActivity) : [];
  } catch (error) {
    logger.error('Error getting activities', error);
    return [];
  }
};

/**
 * Get activities by child ID
 */
export const getActivitiesByChild = async (childId: string): Promise<Activity[]> => {
  try {
    const response = await api.get(`${ENDPOINT}/child/${childId}`);
    return Array.isArray(response.data) ? response.data.map(sanitizeActivity) : [];
  } catch (error) {
    logger.error('Error getting activities by child', error);
    return [];
  }
};

/**
 * Get a activity by ID
 */
export const getActivity = async (id: string): Promise<Activity | null> => {
  try {
    const response = await api.get(`${ENDPOINT}/${id}`);
    return sanitizeActivity(response.data);
  } catch (error) {
    logger.error('Error getting activity', error);
    return null;
  }
};

/**
 * Update a activity
 */
export const updateActivity = async (activityId: string, activityData: UpdateActivityData): Promise<Activity> => {
  try {
    const response = await api.put(`${ENDPOINT}/${activityId}`, activityData);
    return sanitizeActivity(response.data);
  } catch (error) {
    logger.error('Error updating activity', error);
    throw error;
  }
};

/**
 * Delete a activity
 */
export const deleteActivity = async (id: string): Promise<void> => {
  try {
    await api.delete(`${ENDPOINT}/${id}`);
  } catch (error) {
    logger.error('Error deleting activity', error);
    throw error;
  }
};

// Wrapper functions to maintain API compatibility
export const addActivity = createActivity;
export const getActivityById = getActivity;
export const updateActivityById = updateActivity;
export const deleteActivityById = deleteActivity;

/**
 * Get all accessible activities (owned + shared)
 * The backend should handle this logic via a complex query or separate endpoint
 */
export const getAllAccessibleActivities = async (userId: string): Promise<Activity[]> => {
  try {
    // Assuming backend endpoint handles 'accessible' logic (owned + shared)
    const response = await api.get(`${ENDPOINT}/accessible`);
    return Array.isArray(response.data) ? response.data.map(sanitizeActivity) : [];
  } catch (error) {
    logger.error('Error getting accessible activities', error);
    return [];
  }
};