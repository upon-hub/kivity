import { supabase } from '../config/supabase';
import { Chore, CreateChoreData, UpdateChoreData } from '../types/chore';
import { logger } from '../utils/logger';

const CHORES_TABLE = 'Chore';

/**
 * Convert Supabase record to Chore object
 */
const mapChore = (data: Partial<Chore>): Chore => {
  return {
    ...data,
    frequency: data.frequency || 'weekly',
    dayOfWeek: data.dayOfWeek || [],
    children: data.children || [],
    points: data.points || 0,
    isCompleted: data.isCompleted || false,
    colorCode: data.colorCode || '#06B6D4',
    createdAt: data.createdAt ? new Date(data.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: data.updatedAt ? new Date(data.updatedAt).toISOString() : new Date().toISOString()
  } as Chore;
};

export const createChore = async (choreData: CreateChoreData, userId: string): Promise<Chore> => {
  try {
    const choreToInsert = {
      id: crypto.randomUUID(),
      ...choreData,
      // Send null (not empty string '') for optional FK columns — empty string violates FK constraint
      childId: choreData.childId || null,
      parentId: userId,
      isCompleted: false,
      dayOfWeek: choreData.dayOfWeek || [],
      children: choreData.children || []
    };

    const { data, error } = await supabase
      .from(CHORES_TABLE)
      .insert([choreToInsert])
      .select()
      .single();

    if (error) throw new Error(`Failed to create chore: ${error.message}`);
    return mapChore(data);
  } catch (error) {
    logger.error('Error creating chore:', error);
    throw error;
  }
};

export const getChores = async (userId: string): Promise<Chore[]> => {
  try {
    const { data, error } = await supabase
      .from(CHORES_TABLE)
      .select('*')
      .eq('parentId', userId)
      .order('createdAt', { ascending: false });

    if (error) throw error;

    return (data || []).map(mapChore);
  } catch (error) {
    logger.error('Error fetching chores:', error);
    return [];
  }
};

export const getChoresByChild = async (userId: string, childId: string): Promise<Chore[]> => {
  try {
    const { data, error } = await supabase
      .from(CHORES_TABLE)
      .select('*')
      .eq('parentId', userId)
      .eq('childId', childId)
      .order('createdAt', { ascending: false });

    if (error) throw error;

    return (data || []).map(mapChore);
  } catch (error) {
    logger.error('Error fetching child chores:', error);
    throw error;
  }
};

export const updateChore = async (choreId: string, updateData: UpdateChoreData): Promise<void> => {
  try {
    const cleanData = updateData;

    const { error } = await supabase
      .from(CHORES_TABLE)
      .update({
        ...cleanData,
        updatedAt: new Date().toISOString()
      })
      .eq('id', choreId);

    if (error) throw error;
  } catch (error) {
    logger.error('Error updating chore:', error);
    throw error;
  }
};

export const completeChore = async (choreId: string, userId: string): Promise<void> => {
  try {
    await updateChore(choreId, {
      isCompleted: true,
      completedBy: userId,
      completedAt: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error completing chore:', error);
    throw error;
  }
};

export const uncompleteChore = async (choreId: string): Promise<void> => {
  try {
    await updateChore(choreId, {
      isCompleted: false,
      completedBy: null,
      completedAt: null
    });
  } catch (error) {
    logger.error('Error uncompleting chore:', error);
    throw error;
  }
};

export const deleteChore = async (choreId: string): Promise<void> => {
  try {
    const { error } = await supabase.from(CHORES_TABLE).delete().eq('id', choreId);
    if (error) throw error;
  } catch (error) {
    logger.error('Error deleting chore:', error);
    throw error;
  }
};

export const subscribeToChores = (
  userId: string,
  callback: (chores: Chore[]) => void
): (() => void) => {
  const channel = supabase.channel(`chores_${userId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: CHORES_TABLE,
      filter: `parentId=eq.${userId}`
    }, async () => {
      const chores = await getChores(userId);
      callback(chores);
    })
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        getChores(userId).then(callback).catch(e => logger.error('Initial fetch failed', e));
      }
    });

  return () => { supabase.removeChannel(channel); };
};
