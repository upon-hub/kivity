import { supabase } from '../config/supabase';
import { GroceryList, GroceryItem, CreateGroceryListData, UpdateGroceryListData, CreateGroceryItemData } from '../types/grocery';
import { logger } from '../utils/logger';

const GROCERY_LISTS_TABLE = 'GroceryList';
const GROCERY_ITEMS_TABLE = 'GroceryItem';

/**
 * Convert Supabase record to GroceryList object
 */
const mapGroceryList = (data: any): GroceryList => {
  return {
    ...data,
    sharedWith: data.sharedWith || [],
    items: data.items || [],
    isActive: data.isActive !== false,
    createdAt: data.createdAt ? new Date(data.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: data.updatedAt ? new Date(data.updatedAt).toISOString() : new Date().toISOString()
  };
};

/**
 * Convert Supabase record to GroceryItem object
 */
const mapGroceryItem = (data: any): GroceryItem => {
  return {
    ...data,
    category: data.category || 'other',
    isPurchased: data.isPurchased || false,
    createdAt: data.createdAt ? new Date(data.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: data.updatedAt ? new Date(data.updatedAt).toISOString() : new Date().toISOString()
  };
};

export const createGroceryList = async (listData: CreateGroceryListData, userId: string): Promise<GroceryList> => {
  try {
    const listToInsert = {
      id: crypto.randomUUID(),
      ...listData,
      parentId: userId,
      sharedWith: listData.sharedWith || [],
      isActive: true
    };

    const { data, error } = await supabase
      .from(GROCERY_LISTS_TABLE)
      .insert([listToInsert])
      .select()
      .single();

    if (error) throw new Error(`Failed to create grocery list: ${error.message}`);
    return mapGroceryList(data);
  } catch (error) {
    logger.error('Error creating grocery list:', error);
    throw error;
  }
};

export const getGroceryLists = async (userId: string): Promise<GroceryList[]> => {
  try {
    const { data: listsData, error: listsError } = await supabase
      .from(GROCERY_LISTS_TABLE)
      .select('*')
      .eq('parentId', userId)
      .order('createdAt', { ascending: false });

    if (listsError) throw listsError;

    const lists = (listsData || []).map(mapGroceryList);

    // Fetch items for each list
    const listsWithItems = await Promise.all(
      lists.map(async (list) => {
        try {
          const items = await getGroceryItems(list.id || '');
          return { ...list, items };
        } catch (error) {
          logger.warn(`Error fetching items for list ${list.id}:`, error);
          return { ...list, items: [] };
        }
      })
    );

    return listsWithItems;
  } catch (error) {
    logger.error('Error fetching grocery lists:', error);
    return [];
  }
};

export const getGroceryItems = async (listId: string): Promise<GroceryItem[]> => {
  try {
    const { data, error } = await supabase
      .from(GROCERY_ITEMS_TABLE)
      .select('*')
      .eq('listId', listId);

    if (error) throw error;

    const items = (data || []).map(mapGroceryItem);

    // Sort in memory by category, then name
    return items.sort((a, b) => {
      if (a.category !== b.category) {
        return a.category.localeCompare(b.category);
      }
      return a.name.localeCompare(b.name);
    });
  } catch (error) {
    logger.error('Error fetching grocery items:', error);
    return [];
  }
};

export const addGroceryItem = async (listId: string, itemData: CreateGroceryItemData, userId: string): Promise<GroceryItem> => {
  try {
    const itemToInsert = {
      id: crypto.randomUUID(),
      ...itemData,
      listId,
      parentId: userId,
      isPurchased: false
    };

    const { data, error } = await supabase
      .from(GROCERY_ITEMS_TABLE)
      .insert([itemToInsert])
      .select()
      .single();

    if (error) throw error;

    // Update list's updatedAt
    await supabase.from(GROCERY_LISTS_TABLE).update({ updatedAt: new Date().toISOString() }).eq('id', listId);

    return mapGroceryItem(data);
  } catch (error) {
    logger.error('Error adding grocery item:', error);
    throw error;
  }
};

export const updateGroceryItem = async (itemId: string, updateData: Partial<GroceryItem>): Promise<void> => {
  try {
    const { listId, id, createdAt, items, ...cleanData } = updateData as any;

    const { error } = await supabase
      .from(GROCERY_ITEMS_TABLE)
      .update({
        ...cleanData,
        updatedAt: new Date().toISOString()
      })
      .eq('id', itemId);

    if (error) throw error;

    if (updateData.isPurchased !== undefined && updateData.listId) {
      await supabase.from(GROCERY_LISTS_TABLE).update({ updatedAt: new Date().toISOString() }).eq('id', updateData.listId);
    }
  } catch (error) {
    logger.error('Error updating grocery item:', error);
    throw error;
  }
};

export const markItemPurchased = async (itemId: string, listId: string, userId: string): Promise<void> => {
  try {
    await updateGroceryItem(itemId, {
      isPurchased: true,
      purchasedBy: userId,
      purchasedAt: new Date().toISOString(),
      listId
    });
  } catch (error) {
    logger.error('Error marking item as purchased:', error);
    throw error;
  }
};

export const markItemUnpurchased = async (itemId: string, listId: string): Promise<void> => {
  try {
    await updateGroceryItem(itemId, {
      isPurchased: false,
      purchasedBy: null as any,
      purchasedAt: null as any,
      listId
    });
  } catch (error) {
    logger.error('Error marking item as unpurchased:', error);
    throw error;
  }
};

export const deleteGroceryItem = async (itemId: string, listId: string): Promise<void> => {
  try {
    const { error } = await supabase.from(GROCERY_ITEMS_TABLE).delete().eq('id', itemId);
    if (error) throw error;

    await supabase.from(GROCERY_LISTS_TABLE).update({ updatedAt: new Date().toISOString() }).eq('id', listId);
  } catch (error) {
    logger.error('Error deleting grocery item:', error);
    throw error;
  }
};

export const updateGroceryList = async (listId: string, updateData: UpdateGroceryListData): Promise<void> => {
  try {
    const { id, items, createdAt, ...cleanData } = updateData as any;
    const { error } = await supabase
      .from(GROCERY_LISTS_TABLE)
      .update({
        ...cleanData,
        updatedAt: new Date().toISOString()
      })
      .eq('id', listId);

    if (error) throw error;
  } catch (error) {
    logger.error('Error updating grocery list:', error);
    throw error;
  }
};

export const deleteGroceryList = async (listId: string): Promise<void> => {
  try {
    // Delete all items first - Supabase cascade might handle this depending on schema
    const { error: itemsErr } = await supabase.from(GROCERY_ITEMS_TABLE).delete().eq('listId', listId);
    if (itemsErr) throw itemsErr;

    const { error: listErr } = await supabase.from(GROCERY_LISTS_TABLE).delete().eq('id', listId);
    if (listErr) throw listErr;
  } catch (error) {
    logger.error('Error deleting grocery list:', error);
    throw error;
  }
};

export const subscribeToGroceryLists = (
  userId: string,
  callback: (lists: GroceryList[]) => void
): (() => void) => {
  const channel = supabase.channel(`grocery_lists_${userId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: GROCERY_LISTS_TABLE,
      filter: `parentId=eq.${userId}`
    }, async () => {
      const lists = await getGroceryLists(userId);
      callback(lists);
    })
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: GROCERY_ITEMS_TABLE,
      filter: `parentId=eq.${userId}`
    }, async () => {
      // Any item change should refresh the lists
      const lists = await getGroceryLists(userId);
      callback(lists);
    })
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        getGroceryLists(userId).then(callback).catch(e => logger.error('Initial fetch failed', e));
      }
    });

  return () => { supabase.removeChannel(channel); };
};
