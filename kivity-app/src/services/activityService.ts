import { supabase } from '../config/supabase';
import { Activity, CreateActivityData, UpdateActivityData } from '../types/activity';
import { logger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

const TABLE_NAME = 'Activity';

/**
 * Actual Activity DB columns (from migration.sql + fix-activity-schema.sql):
 * id, parentId, childId, title, date, startTime, endTime, location,
 * isRecurring, recurrence, isShared, status, description, colorCode,
 * notes, isCompleted, children, createdAt, updatedAt
 *
 * NOT in DB (frontend-only or moved): color, childName, sharedBy, originalParentId
 */
const toDbPayload = (data: CreateActivityData | UpdateActivityData): Record<string, unknown> => {
  const payload: Record<string, unknown> = {};

  // Map color → colorCode (CreateActivityData uses 'color', DB column is 'colorCode')
  const colorCode = (data as CreateActivityData).color ?? (data as UpdateActivityData).colorCode;

  const fields: Array<keyof (CreateActivityData & UpdateActivityData)> = [
    'title', 'description', 'childId', 'children',
    'startTime', 'endTime', 'date', 'status',
    'location', 'notes', 'isRecurring', 'recurrence',
    'isCompleted', 'isShared', 'parentId', 'isOnline'
  ];

  for (const field of fields) {
    const value = (data as Record<string, unknown>)[field];
    if (value !== undefined) {
      payload[field] = value;
    }
  }

  if (colorCode !== undefined) {
    payload['colorCode'] = colorCode;
  }

  return payload;
};

/**
 * Map Supabase record → Activity (normalise missing/null fields)
 */
const sanitizeActivity = (activity: Record<string, unknown>): Activity => {
  return {
    ...(activity as unknown as Activity),
    createdAt: (activity.createdAt as string) || new Date().toISOString(),
    updatedAt: (activity.updatedAt as string) || new Date().toISOString(),
    children: Array.isArray(activity.children) ? (activity.children as string[]) : [],
    recurrence: (activity.recurrence as Activity['recurrence']) ?? null,
    isRecurring: !!(activity.isRecurring),
    isOnline: !!(activity.isOnline),
    // Expose colorCode as color for backward-compat with UI
    color: (activity.colorCode as string) || (activity.color as string) || '#2196f3',
  };
};

/**
 * Create a new activity
 */
export const createActivity = async (activityData: CreateActivityData, userId: string): Promise<Activity> => {
  if (activityData.endTime && activityData.startTime && activityData.endTime <= activityData.startTime) {
    throw new Error('End time must be after start time');
  }

  const payload = {
    id: uuidv4(),
    ...toDbPayload(activityData),
    parentId: userId,
  };

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert([payload])
    .select()
    .single();

  if (error) throw new Error(`Failed to create activity: ${error.message}`);
  return sanitizeActivity(data as Record<string, unknown>);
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
    return Array.isArray(data) ? (data as Record<string, unknown>[]).map(sanitizeActivity) : [];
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
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select('*')
      .eq('childId', childId);

    if (error) throw error;
    return Array.isArray(data) ? (data as Record<string, unknown>[]).map(sanitizeActivity) : [];
  } catch (error) {
    logger.error('Error getting activities by child', error);
    return [];
  }
};

/**
 * Get an activity by ID
 */
export const getActivity = async (id: string): Promise<Activity | null> => {
  try {
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data ? sanitizeActivity(data as Record<string, unknown>) : null;
  } catch (error) {
    logger.error('Error getting activity', error);
    return null;
  }
};

/**
 * Update an activity
 */
export const updateActivity = async (activityId: string, activityData: UpdateActivityData): Promise<Activity> => {
  if (activityData.endTime && activityData.startTime && activityData.endTime <= activityData.startTime) {
    throw new Error('End time must be after start time');
  }

  const payload = toDbPayload(activityData);

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .update(payload)
    .eq('id', activityId)
    .select()
    .single();

  if (error) throw new Error(`Failed to update activity: ${error.message}`);
  return sanitizeActivity(data as Record<string, unknown>);
};

/**
 * Delete an activity
 */
export const deleteActivity = async (id: string): Promise<void> => {
  const { error } = await supabase
    .from(TABLE_NAME)
    .delete()
    .eq('id', id);

  if (error) throw new Error(`Failed to delete activity: ${error.message}`);
};

// Aliases for backward compat
export const addActivity = createActivity;
export const getActivityById = getActivity;
export const updateActivityById = updateActivity;
export const deleteActivityById = deleteActivity;

/**
 * Get all accessible activities (owned + shared) — RLS handles filtering
 */
export const getAllAccessibleActivities = async (userId: string): Promise<Activity[]> => {
  try {
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select('*');

    if (error) throw error;
    return Array.isArray(data) ? (data as Record<string, unknown>[]).map(sanitizeActivity) : [];
  } catch (error) {
    logger.error('Error getting accessible activities', error);
    return [];
  }
};
