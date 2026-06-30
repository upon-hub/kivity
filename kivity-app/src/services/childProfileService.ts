import { supabase } from '../config/supabase';
import { Child, CreateChildProfileData, UpdateChildProfileData } from '../types/child';
import { getUserProfile } from './userService';
import { updateSharedChildren } from './coParentService';
import { logger } from '../utils/logger';

const TABLE_NAME = 'ChildProfile';
const ACTIVITIES_TABLE = 'Activity';

/**
 * Helper function to convert a Supabase record to a Child object
 */
const docToChild = (data: any): Child => {

  // Sanitize data from Supabase
  const name = typeof data?.name === 'string' ? data.name.trim() : '';
  const parentId = typeof data?.parentId === 'string' ? data.parentId.trim() : '';
  const school = typeof data?.school === 'string' ? data.school.trim() : '';
  const notes = typeof data?.notes === 'string' ? data.notes.trim() : '';
  const gender = ['male', 'female', 'other'].includes(data?.gender) ? data.gender : 'other';

  // Validate age
  let age: number | undefined;
  if (data?.age !== undefined && data?.age !== null) {
    const ageNum = Number(data.age);
    if (!isNaN(ageNum) && ageNum > 0 && ageNum <= 150) {
      age = Math.floor(ageNum);
    }
  }

  // Validate color codes
  const colorCode = typeof data?.colorCode === 'string' && data.colorCode.match(/^#[0-9A-Fa-f]{6}$/)
    ? data.colorCode : '#1976d2';
  const color = typeof data?.color === 'string' && data.color.match(/^#[0-9A-Fa-f]{6}$/)
    ? data.color : colorCode;

  // Sanitize interests array
  const interests = Array.isArray(data?.interests)
    ? data.interests.filter((interest: any) => typeof interest === 'string' && interest.trim() !== '')
    : [];

  return {
    id: data.id || '',
    name,
    parentId,
    age,
    gender,
    school,
    grade: data?.grade || '',
    interests,
    notes,
    colorCode,
    color,
    createdAt: typeof data?.createdAt === 'string' ? data.createdAt : new Date().toISOString(),
    updatedAt: typeof data?.updatedAt === 'string' ? data.updatedAt : new Date().toISOString()
  };
};

/**
 * Create a new child profile
 */
export const createChildProfile = async (childData: CreateChildProfileData, userId: string): Promise<Child> => {
  try {
    // Validate and sanitize required fields
    if (!userId || typeof userId !== 'string') {
      throw new Error('Cannot create child: Valid user ID is required');
    }

    if (!childData.name || typeof childData.name !== 'string') {
      throw new Error('Cannot create child: Child name is required');
    }

    // Sanitize and validate all fields
    const sanitizedName = childData.name.trim();
    if (!sanitizedName) {
      throw new Error('Cannot create child: Child name cannot be empty');
    }

    if (sanitizedName.length > 100) {
      throw new Error('Cannot create child: Name cannot exceed 100 characters');
    }

    // Sanitize other fields
    const cleanedChildData = {
      ...childData,
      name: sanitizedName,
      school: typeof childData.school === 'string' ? childData.school.trim() : '',
      notes: typeof childData.notes === 'string' ? childData.notes.trim() : '',
      gender: ['male', 'female', 'other'].includes(childData.gender as string) ? childData.gender : 'other',
      colorCode: typeof childData.colorCode === 'string' && childData.colorCode.match(/^#[0-9A-Fa-f]{6}$/) ? childData.colorCode : '#1976d2'
    };

    // Validate and clean up age field
    if (childData.age !== undefined) {
      const age = Number(childData.age);
      if (isNaN(age) || age <= 0 || age > 150) {
        delete cleanedChildData.age; // Remove invalid ages
      } else {
        cleanedChildData.age = Math.floor(age); // Ensure it's an integer
      }
    }

    // Validate grade if provided
    if (childData.grade !== undefined && childData.grade !== null && childData.grade !== '') {
      const gradeStr = String(childData.grade).trim();
      if (gradeStr.length > 20) {
        throw new Error('Cannot create child: Grade field too long');
      }
      cleanedChildData.grade = gradeStr;
    }

    // Build insert using ONLY columns that exist in the ChildProfile table:
    // id, parentId, name, age, school, colorCode, interests, createdAt, updatedAt
    // gender, grade, notes, color are NOT columns — omit them entirely.
    // NOTE: Prisma's @default(uuid()) is app-layer only — the DB column has no SQL DEFAULT.
    // Supabase JS does not auto-generate IDs, so we must provide one explicitly.
    const childProfile: Record<string, any> = {
      id: crypto.randomUUID(),
      parentId: userId,
      name: sanitizedName,
      school: typeof cleanedChildData.school === 'string' ? cleanedChildData.school || null : null,
      colorCode: cleanedChildData.colorCode || '#1976d2',
      interests: Array.isArray(cleanedChildData.interests) ? cleanedChildData.interests : [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Only include age when it is a valid positive integer
    const rawAge = cleanedChildData.age;
    if (rawAge !== undefined && rawAge !== null) {
      const ageNum = Math.floor(Number(rawAge));
      if (!isNaN(ageNum) && ageNum > 0 && ageNum <= 150) {
        childProfile.age = ageNum;
      }
    }

    try {
      // Safety net: ensure User row exists before inserting ChildProfile (FK guard).
      // Covers users whose profile creation failed silently (bad upsert syntax pre-fix,
      // race conditions, or account migration gaps).
      const { data: authData } = await supabase.auth.getUser();
      if (authData?.user && authData.user.id === userId) {
        const { error: userUpsertError } = await supabase
          .from('User')
          .upsert(
            {
              id: userId,
              email: authData.user.email || '',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            { onConflict: 'id', ignoreDuplicates: true }
          );
        // Non-fatal: if the User table RLS blocks client-side inserts, swallow the error
        // and let the ChildProfile insert proceed. If the User row truly doesn't exist,
        // the FK violation will surface with a clear error message.
        if (userUpsertError) {
          logger.error('User row safety-net failed (non-fatal):', userUpsertError.message);
        }
      }

      const { data: newChildData, error: insertError } = await supabase
        .from(TABLE_NAME)
        .insert([childProfile])
        .select()
        .single();

      if (insertError) throw insertError;

      const result = docToChild(newChildData);

      // START: Logic to update co-parents when a child is created
      if (result && result.id && result.parentId) {
        const parentId = result.parentId; // This is the `userId` passed to createChildProfile
        const newChildId = result.id;

        try {
          const parentProfile = await getUserProfile(parentId);
          if (parentProfile && parentProfile.coParents && parentProfile.coParents.length > 0) {
            for (const coParent of parentProfile.coParents) {
              if (coParent.userId) {
                const currentSharedChildren = coParent.sharedChildren || [];
                if (!currentSharedChildren.includes(newChildId)) {
                  const newSharedChildrenList = [...currentSharedChildren, newChildId];
                  await updateSharedChildren(parentId, coParent.userId, newSharedChildrenList);
                }
              }
            }
          }
        } catch (error) {
          logger.error(`Failed to update co-parents' shared children list for new child ${newChildId}:`, error);
        }
      }
      // END: Logic to update co-parents

      return result;
    } catch (dbError) {
      logger.error('Database operation failed:', dbError);
      throw dbError;
    }
  } catch (error) {
    logger.error('Error in createChildProfile:', error);
    throw error;
  }
};

/**
 * Get all child profiles for a user
 */
export const getChildProfiles = async (parentId: string): Promise<Child[]> => {
  try {
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select('*')
      .eq('parentId', parentId);

    if (error) throw error;

    const results = (data || []).map(row => {
      return docToChild(row);
    });

    return results;
  } catch (error) {
    logger.error('[FETCH] Error getting child profiles:', error);
    return [];
  }
};

/**
 * Get a child profile by ID
 */
export const getChildProfile = async (id: string): Promise<Child | null> => {
  try {
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select('*')
      .eq('id', id)
      .single();

    if (error && error.code !== 'PGRST116') throw error; // PGRST116 is "Not Found"

    if (data) {
      return docToChild(data);
    }
    return null;
  } catch (error) {
    logger.error('Error getting child profile:', error);
    return null;
  }
};

/**
 * Update a child profile
 */
export const updateChildProfile = async (id: string, data: UpdateChildProfileData): Promise<void> => {
  try {
    // Only update columns that actually exist in the ChildProfile table.
    // gender, grade, notes, color are NOT columns — omit them.
    const allowedUpdate: Record<string, any> = {
      updatedAt: new Date().toISOString(),
    };

    if (data.name !== undefined) allowedUpdate.name = data.name;
    if ('school' in data) allowedUpdate.school = data.school || null;
    if ('colorCode' in data) allowedUpdate.colorCode = data.colorCode;
    if ('interests' in data) allowedUpdate.interests = Array.isArray(data.interests) ? data.interests : [];

    // Age: only include when it is a valid positive integer
    if ('age' in data) {
      const ageNum = data.age !== undefined && data.age !== null ? Math.floor(Number(data.age)) : NaN;
      if (!isNaN(ageNum) && ageNum > 0 && ageNum <= 150) {
        allowedUpdate.age = ageNum;
      } else {
        allowedUpdate.age = null; // clear invalid age
      }
    }

    const { error } = await supabase
      .from(TABLE_NAME)
      .update(allowedUpdate)
      .eq('id', id);

    if (error) throw error;
  } catch (error) {
    logger.error('Error updating child profile:', error);
    throw error;
  }
};

/**
 * Check if a child has any associated activities
 */
export const checkChildHasActivities = async (childId: string): Promise<{ hasActivities: boolean; activityCount: number; activities: any[] }> => {
  try {
    // Find activities where this child is the primary childId
    const { data: primaryActivities, error: primaryErr } = await supabase
      .from(ACTIVITIES_TABLE)
      .select('*')
      .eq('childId', childId);
    if (primaryErr) throw primaryErr;

    // Find activities where this child is in the children array
    const { data: multiActivities, error: multiErr } = await supabase
      .from(ACTIVITIES_TABLE)
      .select('*')
      .contains('children', [childId]);
    if (multiErr) throw multiErr;

    // Combine results and remove duplicates
    const allActivityIds = new Set();
    const activities: any[] = [];

    (primaryActivities || []).forEach(doc => {
      if (!allActivityIds.has(doc.id)) {
        allActivityIds.add(doc.id);
        activities.push(doc);
      }
    });

    (multiActivities || []).forEach(doc => {
      if (!allActivityIds.has(doc.id)) {
        allActivityIds.add(doc.id);
        activities.push(doc);
      }
    });

    return {
      hasActivities: activities.length > 0,
      activityCount: activities.length,
      activities
    };
  } catch (error) {
    logger.error('[CHECK] Error checking child activities:', error);
    throw error;
  }
};

/**
 * Delete a child profile and clean up related activities
 */
export const deleteChildProfile = async (id: string, userId: string): Promise<void> => {
  try {
    // First, get the child profile to verify ownership
    const { data: childData, error: childErr } = await supabase
      .from(TABLE_NAME)
      .select('*')
      .eq('id', id)
      .single();

    if (childErr || !childData) {
      logger.error(`[DELETE] Child profile not found with ID: ${id}`);
      throw new Error('Child profile not found');
    }

    // Verify that the current user is the parent of the child
    if (childData.parentId !== userId) {
      logger.error(`[DELETE] Permission denied. User ${userId} is not the parent of child ${id} (parent is ${childData.parentId})`);
      throw new Error('You do not have permission to delete this child profile');
    }

    // START: Logic to update co-parents before deleting the child
    const childIdToDelete = id;
    const parentOfDeletedChild = childData.parentId;

    if (parentOfDeletedChild) {
      try {
        const parentProfile = await getUserProfile(parentOfDeletedChild);
        if (parentProfile && parentProfile.coParents && parentProfile.coParents.length > 0) {
          for (const coParent of parentProfile.coParents) {
            if (coParent.userId && coParent.sharedChildren && coParent.sharedChildren.includes(childIdToDelete)) {
              const newSharedChildrenList = coParent.sharedChildren.filter((cid: string) => cid !== childIdToDelete);
              await updateSharedChildren(parentOfDeletedChild, coParent.userId, newSharedChildrenList);
            }
          }
        }
      } catch (error) {
        logger.error(`Failed to update co-parents' shared children list while deleting child ${childIdToDelete}:`, error);
      }
    }
    // END: Logic to update co-parents

    // 1. Find all activities that reference this child
    const { data: primaryActivities } = await supabase
      .from(ACTIVITIES_TABLE)
      .select('*')
      .eq('childId', id);

    const { data: multiActivities } = await supabase
      .from(ACTIVITIES_TABLE)
      .select('*')
      .contains('children', [id]);

    // Supabase JS does not easily support a massive batch delete/update in one call
    // unless using a stored procedure, so we'll do them sequentially or in Promise.all()

    const updates: any[] = [];
    const deletes: any[] = [];

    (primaryActivities || []).forEach(activityData => {
      // If it's a multi-child activity (has children array with other children)
      if (activityData.children && Array.isArray(activityData.children) && activityData.children.length > 0) {
        const updatedChildren = activityData.children.filter((cid: string) => cid !== id);
        updates.push(
          supabase.from(ACTIVITIES_TABLE).update({
            children: updatedChildren,
            childId: updatedChildren.length > 0 ? updatedChildren[0] : null,
            updatedAt: new Date().toISOString()
          }).eq('id', activityData.id)
        );
      } else {
        // This was a single-child activity, delete it completely
        deletes.push(
          supabase.from(ACTIVITIES_TABLE).delete().eq('id', activityData.id)
        );
      }
    });

    (multiActivities || []).forEach(activityData => {
      // Skip if we already processed this in the primary query
      if (activityData.childId === id) return;

      const updatedChildren = activityData.children.filter((cid: string) => cid !== id);
      updates.push(
        supabase.from(ACTIVITIES_TABLE).update({
          children: updatedChildren,
          updatedAt: new Date().toISOString()
        }).eq('id', activityData.id)
      );
    });

    // Execute all activity updates/deletes
    await Promise.all([...updates, ...deletes]);

    // Finally, delete the child profile
    const { error: deleteErr } = await supabase.from(TABLE_NAME).delete().eq('id', id);
    if (deleteErr) throw deleteErr;
  } catch (error) {
    logger.error('[DELETE] Error deleting child profile:', error);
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
export const deleteChild = async (id: string, userId: string): Promise<void> => {
  return deleteChildProfile(id, userId);
};

/**
 * Gets all child profiles a user has access to (both own and shared by co-parents)
 */
export const getAllAccessibleChildProfiles = async (userId: string): Promise<Child[]> => {
  try {
    // Get user's own children
    const ownChildren = await getChildProfiles(userId);

    // Get user profile to retrieve the email needed for invitation lookup.
    // NOTE: We intentionally do NOT call getCoParents() here to avoid a circular
    // import (coParentService imports getChildProfiles from this file). Instead we
    // query CoParentInvitation directly — same source of truth.
    const userProfile = await getUserProfile(userId);

    if (!userProfile) {
      return ownChildren;
    }

    // Query accepted received invitations — the authoritative source of shared children.
    // acceptInvitation() no longer writes to userProfile.coParents[], so that array is stale.
    const { data: acceptedInvitations, error: invErr } = await supabase
      .from('CoParentInvitation')
      .select('childId')
      .eq('recipientEmail', userProfile.email.toLowerCase().trim())
      .eq('status', 'accepted');

    if (invErr) throw invErr;

    // Collect unique shared children IDs
    const sharedChildrenIds: string[] = [];
    (acceptedInvitations || []).forEach(inv => {
      if (inv.childId && !sharedChildrenIds.includes(inv.childId)) {
        sharedChildrenIds.push(inv.childId);
      }
    });

    if (sharedChildrenIds.length === 0) {
      return ownChildren;
    }

    // Fetch details for each shared child
    const sharedChildrenPromises = sharedChildrenIds.map(async (childId) => {
      try {
        const { data: childData, error } = await supabase
          .from(TABLE_NAME)
          .select('*')
          .eq('id', childId)
          .single();

        if (error || !childData) {
          logger.warn(`Shared child with ID ${childId} not found in database or error:`, error);
          return null;
        }

        if (!childData.name || childData.name === 'Child') {
          logger.warn(`Shared child with ID ${childId} is invalid or deleted`);
          return null;
        }

        return docToChild(childData);
      } catch (error) {
        logger.error(`Error fetching shared child ${childId}:`, error);
        return null;
      }
    });

    const sharedChildrenResults = await Promise.all(sharedChildrenPromises);
    const sharedChildren = sharedChildrenResults.filter(child => child !== null) as Child[];

    // Combine own and shared children
    const allChildren = [...ownChildren];

    // Add shared children that aren't already in the list (avoid duplicates)
    sharedChildren.forEach(sharedChild => {
      if (!allChildren.some(child => child.id === sharedChild.id)) {
        allChildren.push(sharedChild);
      }
    });

    return allChildren;
  } catch (error) {
    logger.error('Error getting all accessible child profiles:', error);
    throw error;
  }
};
