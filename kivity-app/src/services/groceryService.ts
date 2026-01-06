import { 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  orderBy,
  serverTimestamp,
  onSnapshot,
  arrayUnion,
  arrayRemove
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { GroceryList, GroceryItem, CreateGroceryListData, UpdateGroceryListData, CreateGroceryItemData } from '../types/grocery';

const GROCERY_LISTS_COLLECTION = 'groceryLists';
const GROCERY_ITEMS_COLLECTION = 'groceryItems';

/**
 * Convert Firestore document to GroceryList object
 */
const docToGroceryList = (docSnap: any): GroceryList => {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    name: data.name || '',
    description: data.description || '',
    parentId: data.parentId || '',
    sharedWith: data.sharedWith || [],
    items: data.items || [],
    isActive: data.isActive !== false,
    createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt || new Date().toISOString(),
    updatedAt: data.updatedAt?.toDate?.()?.toISOString() || data.updatedAt || new Date().toISOString()
  };
};

/**
 * Convert Firestore document to GroceryItem object
 */
const docToGroceryItem = (docSnap: any): GroceryItem => {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    name: data.name || '',
    quantity: data.quantity || '',
    category: data.category || 'other',
    isPurchased: data.isPurchased || false,
    purchasedBy: data.purchasedBy || '',
    purchasedAt: data.purchasedAt || '',
    notes: data.notes || '',
    parentId: data.parentId || '',
    listId: data.listId || '',
    createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt || new Date().toISOString(),
    updatedAt: data.updatedAt?.toDate?.()?.toISOString() || data.updatedAt || new Date().toISOString()
  };
};

/**
 * Create a new grocery list
 */
export const createGroceryList = async (listData: CreateGroceryListData, userId: string): Promise<GroceryList> => {
  try {
    const listRef = await addDoc(collection(db, GROCERY_LISTS_COLLECTION), {
      ...listData,
      parentId: userId,
      items: listData.items || [],
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    const listDoc = await getDoc(listRef);
    if (!listDoc.exists()) {
      throw new Error('Grocery list was created but could not be retrieved');
    }

    return docToGroceryList(listDoc);
  } catch (error) {
    console.error('Error creating grocery list:', error);
    throw error;
  }
};

/**
 * Get all grocery lists for a user
 */
export const getGroceryLists = async (userId: string): Promise<GroceryList[]> => {
  try {
    const q = query(
      collection(db, GROCERY_LISTS_COLLECTION),
      where('parentId', '==', userId)
    );

    const querySnapshot = await getDocs(q);
    const lists = querySnapshot.docs.map(docToGroceryList);
    
    // Sort in memory by createdAt (descending)
    const sortedLists = lists.sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      return dateB - dateA;
    });
    
    // Fetch items for each list
    const listsWithItems = await Promise.all(
      sortedLists.map(async (list) => {
        try {
          const items = await getGroceryItems(list.id || '');
          return { ...list, items };
        } catch (error) {
          console.warn(`Error fetching items for list ${list.id}:`, error);
          return { ...list, items: [] };
        }
      })
    );

    return listsWithItems;
  } catch (error: any) {
    // If error is due to missing index, return empty array instead of throwing
    if (error?.code === 'failed-precondition' || error?.message?.includes('index')) {
      console.warn('Index not found for grocery lists query, returning empty array:', error);
      return [];
    }
    console.error('Error fetching grocery lists:', error);
    // Return empty array instead of throwing to prevent UI errors
    return [];
  }
};

/**
 * Get grocery items for a list
 */
export const getGroceryItems = async (listId: string): Promise<GroceryItem[]> => {
  try {
    const q = query(
      collection(db, GROCERY_ITEMS_COLLECTION),
      where('listId', '==', listId)
    );

    const querySnapshot = await getDocs(q);
    const items = querySnapshot.docs.map(docToGroceryItem);
    
    // Sort in memory by category, then name
    return items.sort((a, b) => {
      if (a.category !== b.category) {
        return a.category.localeCompare(b.category);
      }
      return a.name.localeCompare(b.name);
    });
  } catch (error) {
    console.error('Error fetching grocery items:', error);
    return [];
  }
};

/**
 * Add item to grocery list
 */
export const addGroceryItem = async (listId: string, itemData: CreateGroceryItemData, userId: string): Promise<GroceryItem> => {
  try {
    const itemRef = await addDoc(collection(db, GROCERY_ITEMS_COLLECTION), {
      ...itemData,
      listId,
      parentId: userId,
      isPurchased: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    // Update list's updatedAt
    const listRef = doc(db, GROCERY_LISTS_COLLECTION, listId);
    await updateDoc(listRef, {
      updatedAt: serverTimestamp()
    });

    const itemDoc = await getDoc(itemRef);
    if (!itemDoc.exists()) {
      throw new Error('Grocery item was created but could not be retrieved');
    }

    return docToGroceryItem(itemDoc);
  } catch (error) {
    console.error('Error adding grocery item:', error);
    throw error;
  }
};

/**
 * Update grocery item
 */
export const updateGroceryItem = async (itemId: string, updateData: Partial<GroceryItem>): Promise<void> => {
  try {
    const itemRef = doc(db, GROCERY_ITEMS_COLLECTION, itemId);
    await updateDoc(itemRef, {
      ...updateData,
      updatedAt: serverTimestamp()
    });

    // Update list's updatedAt if item is marked as purchased
    if (updateData.isPurchased !== undefined && updateData.listId) {
      const listRef = doc(db, GROCERY_LISTS_COLLECTION, updateData.listId);
      await updateDoc(listRef, {
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    console.error('Error updating grocery item:', error);
    throw error;
  }
};

/**
 * Mark grocery item as purchased
 */
export const markItemPurchased = async (itemId: string, listId: string, userId: string): Promise<void> => {
  try {
    await updateGroceryItem(itemId, {
      isPurchased: true,
      purchasedBy: userId,
      purchasedAt: new Date().toISOString(),
      listId
    });
  } catch (error) {
    console.error('Error marking item as purchased:', error);
    throw error;
  }
};

/**
 * Mark grocery item as unpurchased
 */
export const markItemUnpurchased = async (itemId: string, listId: string): Promise<void> => {
  try {
    await updateGroceryItem(itemId, {
      isPurchased: false,
      purchasedBy: '',
      purchasedAt: '',
      listId
    });
  } catch (error) {
    console.error('Error marking item as unpurchased:', error);
    throw error;
  }
};

/**
 * Delete grocery item
 */
export const deleteGroceryItem = async (itemId: string, listId: string): Promise<void> => {
  try {
    const itemRef = doc(db, GROCERY_ITEMS_COLLECTION, itemId);
    await deleteDoc(itemRef);

    // Update list's updatedAt
    const listRef = doc(db, GROCERY_LISTS_COLLECTION, listId);
    await updateDoc(listRef, {
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error('Error deleting grocery item:', error);
    throw error;
  }
};

/**
 * Update grocery list
 */
export const updateGroceryList = async (listId: string, updateData: UpdateGroceryListData): Promise<void> => {
  try {
    const listRef = doc(db, GROCERY_LISTS_COLLECTION, listId);
    await updateDoc(listRef, {
      ...updateData,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error('Error updating grocery list:', error);
    throw error;
  }
};

/**
 * Delete grocery list
 */
export const deleteGroceryList = async (listId: string): Promise<void> => {
  try {
    // Delete all items first
    const items = await getGroceryItems(listId);
    await Promise.all(items.map(item => deleteGroceryItem(item.id || '', listId)));

    // Delete the list
    const listRef = doc(db, GROCERY_LISTS_COLLECTION, listId);
    await deleteDoc(listRef);
  } catch (error) {
    console.error('Error deleting grocery list:', error);
    throw error;
  }
};

/**
 * Subscribe to real-time grocery list updates
 */
export const subscribeToGroceryLists = (
  userId: string,
  callback: (lists: GroceryList[]) => void
): (() => void) => {
  const q = query(
    collection(db, GROCERY_LISTS_COLLECTION),
    where('parentId', '==', userId),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(q, async (snapshot) => {
    const lists = snapshot.docs.map(docToGroceryList);
    
    // Fetch items for each list
    const listsWithItems = await Promise.all(
      lists.map(async (list) => {
        const items = await getGroceryItems(list.id || '');
        return { ...list, items };
      })
    );

    callback(listsWithItems);
  });
};
