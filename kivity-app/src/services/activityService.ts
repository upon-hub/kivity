import { supabase } from '../config/supabase';
import { Activity, CreateActivityData, UpdateActivityData } from '../types/activity';
import { logger } from '../utils/logger';

const TABLE_NAME = 'Activity';

/**
 * Helper to ensure activity dates/times are strings (JSON friendly)
 * Also maps Supabase snake_case to frontend camelCase if needed, but Prisma uses exact casing 
 * so our columns in Supabase are "id", "title", "parentId", etc.
 */
const sanitizeActivity = (activity: any): Activity => {
  return {
    ...activity,
    createdAt: activity.createdAt || new Date().toISOString(),
    updatedAt: activity.updatedAt || new Date().toISOString(),
    // Ensure arrays are initialized (if we stored as children string[] in Prisma)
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
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .insert([{ ...activityData, parentId: userId }])
      .select()
      .single();

    if (error) throw error;
    return sanitizeActivity(data);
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
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select('*')
      .eq('parentId', userId);

    if (error) throw error;
    return Array.isArray(data) ? data.map(sanitizeActivity) : [];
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
    // Note: If childId is stored in a column `childId`, we query it directly.
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select('*')
      .eq('childId', childId);

    if (error) throw error;
    return Array.isArray(data) ? data.map(sanitizeActivity) : [];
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
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data ? sanitizeActivity(data) : null;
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
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .update(activityData)
      .eq('id', activityId)
      .select()
      .single();

    if (error) throw error;
    return sanitizeActivity(data);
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
    const { error } = await supabase
      .from(TABLE_NAME)
      .delete()
      .eq('id', id);

    if (error) throw error;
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
 */
export const getAllAccessibleActivities = async (userId: string): Promise<Activity[]> => {
  try {
    // Relying on Row-Level Security! 
    // Just select all from Activity, and the database will automatically filter 
    // down to ONLY the activities the authenticated user is allowed to see.
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select('*');

    if (error) throw error;
    return Array.isArray(data) ? data.map(sanitizeActivity) : [];
  } catch (error) {
    logger.error('Error getting accessible activities', error);
    return [];
  }
};