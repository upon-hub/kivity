import { supabase } from '../config/supabase';
import { Child, CreateChildProfileData, UpdateChildProfileData } from '../types/child';
import { getUserProfile } from './userService';
import { updateSharedChildren } from './coParentService';

const TABLE_NAME = 'ChildProfile';
const ACTIVITIES_TABLE = 'Activity';

/**
 * Helper function to convert a Supabase record to a Child object
 */
const docToChild = (data: any): Child => {

  // Sanitize data from Firestore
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
    console.log('Creating child profile with data:', JSON.stringify(childData));
    console.log('Using user ID:', userId);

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
    // id (auto), parentId, name, age, school, colorCode, interests, createdAt, updatedAt
    // gender, grade, notes, color are NOT columns — omit them entirely.
    const childProfile: Record<string, any> = {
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

    console.log('Profile after adding timestamps:', JSON.stringify(childProfile));

    try {
      const { data: newChildData, error: insertError } = await supabase
        .from(TABLE_NAME)
        .insert([childProfile])
        .select()
        .single();

      if (insertError) throw insertError;

      const result = docToChild(newChildData);
      console.log('Converted to child object:', JSON.stringify(result));

      // START: Logic to update co-parents when a child is created
      if (result && result.id && result.parentId) {
        const parentId = result.parentId; // This is the `userId` passed to createChildProfile
        const newChildId = result.id;

        try {
          const parentProfile = await getUserProfile(parentId);
          if (parentProfile && parentProfile.coParents && parentProfile.coParents.length > 0) {
            console.log(`New child ${newChildId} for parent ${parentId}. Updating co-parent shared lists.`);
            for (const coParent of parentProfile.coParents) {
              if (coParent.userId) {
                const currentSharedChildren = coParent.sharedChildren || [];
                if (!currentSharedChildren.includes(newChildId)) {
                  const newSharedChildrenList = [...currentSharedChildren, newChildId];
                  await updateSharedChildren(parentId, coParent.userId, newSharedChildrenList);
                  console.log(`Updated shared children for ${parentId} and ${coParent.userId} to include ${newChildId}`);
                }
              }
            }
          }
        } catch (error) {
          console.error(`Failed to update co-parents' shared children list for new child ${newChildId}:`, error);
        }
      }
      // END: Logic to update co-parents

      return result;
    } catch (dbError) {
      console.error('Database operation failed:', dbError);
      throw dbError;
    }
  } catch (error) {
    console.error('Error in createChildProfile:', error);
    throw error;
  }
};

/**
 * Get all child profiles for a user
 */
export const getChildProfiles = async (parentId: string): Promise<Child[]> => {
  try {
    console.log(`[FETCH] Attempting to fetch child profiles for parentId: ${parentId}`);

    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select('*')
      .eq('parentId', parentId);

    if (error) throw error;

    console.log(`[FETCH] Query execution successful, found ${data?.length || 0} child profiles`);

    const results = (data || []).map(row => {
      console.log(`[FETCH] Processing child: ${row.id}`);
      return docToChild(row);
    });

    return results;
  } catch (error) {
    console.error('[FETCH] Error getting child profiles:', error);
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
    console.error('Error getting child profile:', error);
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
    console.error('Error updating child profile:', error);
    throw error;
  }
};

/**
 * Check if a child has any associated activities
 */
export const checkChildHasActivities = async (childId: string): Promise<{ hasActivities: boolean; activityCount: number; activities: any[] }> => {
  try {
    console.log(`[CHECK] Checking activities for child ${childId}`);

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

    console.log(`[CHECK] Found ${activities.length} activities for child ${childId}`);

    return {
      hasActivities: activities.length > 0,
      activityCount: activities.length,
      activities
    };
  } catch (error) {
    console.error('[CHECK] Error checking child activities:', error);
    throw error;
  }
};

/**
 * Delete a child profile and clean up related activities
 */
export const deleteChildProfile = async (id: string, userId: string): Promise<void> => {
  try {
    console.log(`[DELETE] Starting to delete child profile with ID: ${id} for user: ${userId}`);

    // First, get the child profile to verify ownership
    const { data: childData, error: childErr } = await supabase
      .from(TABLE_NAME)
      .select('*')
      .eq('id', id)
      .single();

    if (childErr || !childData) {
      console.error(`[DELETE] Child profile not found with ID: ${id}`);
      throw new Error('Child profile not found');
    }

    console.log(`[DELETE] Child data retrieved:`, {
      childId: id,
      childParentId: childData.parentId,
      requestingUserId: userId,
      isOwner: childData.parentId === userId
    });

    // Verify that the current user is the parent of the child
    if (childData.parentId !== userId) {
      console.error(`[DELETE] Permission denied. User ${userId} is not the parent of child ${id} (parent is ${childData.parentId})`);
      throw new Error('You do not have permission to delete this child profile');
    }

    // START: Logic to update co-parents before deleting the child
    const childIdToDelete = id;
    const parentOfDeletedChild = childData.parentId;

    if (parentOfDeletedChild) {
      try {
        const parentProfile = await getUserProfile(parentOfDeletedChild);
        if (parentProfile && parentProfile.coParents && parentProfile.coParents.length > 0) {
          console.log(`Child ${childIdToDelete} (owned by ${parentOfDeletedChild}) is being deleted. Updating co-parent shared lists.`);
          for (const coParent of parentProfile.coParents) {
            if (coParent.userId && coParent.sharedChildren && coParent.sharedChildren.includes(childIdToDelete)) {
              const newSharedChildrenList = coParent.sharedChildren.filter((cid: string) => cid !== childIdToDelete);
              await updateSharedChildren(parentOfDeletedChild, coParent.userId, newSharedChildrenList);
              console.log(`Updated shared children for ${parentOfDeletedChild} and ${coParent.userId}, removing ${childIdToDelete}`);
            }
          }
        }
      } catch (error) {
        console.error(`Failed to update co-parents' shared children list while deleting child ${childIdToDelete}:`, error);
      }
    }
    // END: Logic to update co-parents

    // 1. Find all activities that reference this child
    console.log(`[DELETE] Finding activities for child ${id}`);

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
      console.log(`[DELETE] Processing activity ${activityData.id} - was using childId=${id}`);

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
    console.log(`[DELETE] Deleting child profile ${id}`);
    const { error: deleteErr } = await supabase.from(TABLE_NAME).delete().eq('id', id);
    if (deleteErr) throw deleteErr;

    console.log(`[DELETE] Successfully deleted child profile with ID: ${id} and updated related activities`);
  } catch (error) {
    console.error('[DELETE] Error deleting child profile:', error);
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
    console.log(`Getting all accessible child profiles for user: ${userId}`);

    // Get user's own children
    const ownChildren = await getChildProfiles(userId);
    console.log(`Found ${ownChildren.length} owned children for user ${userId}`);

    // Get user profile to check for coParents
    const userProfile = await getUserProfile(userId);

    if (!userProfile) {
      console.warn(`User profile not found for userId: ${userId}, returning only own children`);
      return ownChildren;
    }

    console.log(`User profile found: ${userProfile.email}`);
    // Check if user has coParents
    if (!userProfile.coParents || !Array.isArray(userProfile.coParents) || userProfile.coParents.length === 0) {
      console.log(`[getAllAccessibleChildProfiles] No co-parents found for user ${userProfile.email}, returning only own children:`, ownChildren.map(c => c.id));
      return ownChildren;
    }

    console.log(`[getAllAccessibleChildProfiles] User ${userProfile.email} has ${userProfile.coParents.length} co-parent entries.`);
    userProfile.coParents.forEach((cp, index) => {
      console.log(`[getAllAccessibleChildProfiles] Co-parent entry ${index}:`, {
        userId: cp.userId,
        email: cp.email,
        name: cp.name,
        sharedChildrenCount: cp.sharedChildren?.length || 0,
        sharedChildrenIds: cp.sharedChildren || []
      });
    });

    // Collect all shared children IDs from all co-parents
    const sharedChildrenIds: string[] = [];

    userProfile.coParents.forEach(coParent => {
      if (coParent.sharedChildren && Array.isArray(coParent.sharedChildren)) {
        console.log(`Co-parent ${coParent.email} shares ${coParent.sharedChildren.length} children`);
        coParent.sharedChildren.forEach((childId: string) => {
          if (childId && !sharedChildrenIds.includes(childId)) {
            sharedChildrenIds.push(childId);
          }
        });
      } else {
        console.warn(`Co-parent ${coParent.email} has no shared children or invalid format`);
      }
    });

    console.log(`[getAllAccessibleChildProfiles] Total unique shared children IDs collected: ${sharedChildrenIds.length}`, sharedChildrenIds);

    if (sharedChildrenIds.length === 0) {
      console.log('[getAllAccessibleChildProfiles] No shared children IDs found after processing coParents, returning only own children:', ownChildren.map(c => c.id));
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
          console.warn(`Shared child with ID ${childId} not found in database or error:`, error);
          return null;
        }

        if (!childData.name || childData.name === 'Child') {
          console.warn(`Shared child with ID ${childId} is invalid or deleted`);
          return null;
        }

        return docToChild(childData);
      } catch (error) {
        console.error(`Error fetching shared child ${childId}:`, error);
        return null;
      }
    });

    const sharedChildrenResults = await Promise.all(sharedChildrenPromises);
    const sharedChildren = sharedChildrenResults.filter(child => child !== null) as Child[];

    console.log(`[getAllAccessibleChildProfiles] Successfully retrieved ${sharedChildren.length} shared child documents:`, sharedChildren.map(c => c.id));

    // Combine own and shared children
    const allChildren = [...ownChildren];

    // Add shared children that aren't already in the list (avoid duplicates)
    sharedChildren.forEach(sharedChild => {
      if (!allChildren.some(child => child.id === sharedChild.id)) {
        allChildren.push(sharedChild);
      }
    });

    console.log(`[getAllAccessibleChildProfiles] Total accessible children for ${userProfile.email}: ${allChildren.length}`, allChildren.map(c => ({ id: c.id, name: c.name })));
    return allChildren;
  } catch (error) {
    console.error('Error getting all accessible child profiles:', error);
    throw error;
  }
}; 