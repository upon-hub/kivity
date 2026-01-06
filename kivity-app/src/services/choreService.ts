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
  Timestamp,
  onSnapshot,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { Chore, CreateChoreData, UpdateChoreData } from '../types/chore';

const CHORES_COLLECTION = 'chores';

/**
 * Convert Firestore document to Chore object
 */
const docToChore = (docSnap: any): Chore => {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    title: data.title || '',
    description: data.description || '',
    childId: data.childId || '',
    children: data.children || [],
    frequency: data.frequency || 'weekly',
    dayOfWeek: data.dayOfWeek || [],
    dueDate: data.dueDate || '',
    points: data.points || 0,
    isCompleted: data.isCompleted || false,
    completedBy: data.completedBy || '',
    completedAt: data.completedAt || '',
    parentId: data.parentId || '',
    colorCode: data.colorCode || '#06B6D4',
    createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt || new Date().toISOString(),
    updatedAt: data.updatedAt?.toDate?.()?.toISOString() || data.updatedAt || new Date().toISOString()
  };
};

/**
 * Create a new chore
 */
export const createChore = async (choreData: CreateChoreData, userId: string): Promise<Chore> => {
  try {
    const choreRef = await addDoc(collection(db, CHORES_COLLECTION), {
      ...choreData,
      parentId: userId,
      isCompleted: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    const choreDoc = await getDoc(choreRef);
    if (!choreDoc.exists()) {
      throw new Error('Chore was created but could not be retrieved');
    }

    return docToChore(choreDoc);
  } catch (error) {
    console.error('Error creating chore:', error);
    throw error;
  }
};

/**
 * Get all chores for a user
 */
export const getChores = async (userId: string): Promise<Chore[]> => {
  try {
    const q = query(
      collection(db, CHORES_COLLECTION),
      where('parentId', '==', userId)
    );

    const querySnapshot = await getDocs(q);
    const chores = querySnapshot.docs.map(docToChore);
    
    // Sort in memory by createdAt (descending)
    return chores.sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      return dateB - dateA;
    });
  } catch (error: any) {
    // If error is due to missing index, return empty array instead of throwing
    if (error?.code === 'failed-precondition' || error?.message?.includes('index')) {
      console.warn('Index not found for chores query, returning empty array:', error);
      return [];
    }
    console.error('Error fetching chores:', error);
    // Return empty array instead of throwing to prevent UI errors
    return [];
  }
};

/**
 * Get chores for a specific child
 */
export const getChoresByChild = async (userId: string, childId: string): Promise<Chore[]> => {
  try {
    const q = query(
      collection(db, CHORES_COLLECTION),
      where('parentId', '==', userId),
      where('childId', '==', childId),
      orderBy('createdAt', 'desc')
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(docToChore);
  } catch (error) {
    console.error('Error fetching child chores:', error);
    throw error;
  }
};

/**
 * Update a chore
 */
export const updateChore = async (choreId: string, updateData: UpdateChoreData): Promise<void> => {
  try {
    const choreRef = doc(db, CHORES_COLLECTION, choreId);
    await updateDoc(choreRef, {
      ...updateData,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error('Error updating chore:', error);
    throw error;
  }
};

/**
 * Mark chore as completed
 */
export const completeChore = async (choreId: string, userId: string): Promise<void> => {
  try {
    await updateChore(choreId, {
      isCompleted: true,
      completedBy: userId,
      completedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error completing chore:', error);
    throw error;
  }
};

/**
 * Mark chore as incomplete
 */
export const uncompleteChore = async (choreId: string): Promise<void> => {
  try {
    await updateChore(choreId, {
      isCompleted: false,
      completedBy: '',
      completedAt: ''
    });
  } catch (error) {
    console.error('Error uncompleting chore:', error);
    throw error;
  }
};

/**
 * Delete a chore
 */
export const deleteChore = async (choreId: string): Promise<void> => {
  try {
    const choreRef = doc(db, CHORES_COLLECTION, choreId);
    await deleteDoc(choreRef);
  } catch (error) {
    console.error('Error deleting chore:', error);
    throw error;
  }
};

/**
 * Subscribe to real-time chore updates
 */
export const subscribeToChores = (
  userId: string,
  callback: (chores: Chore[]) => void
): (() => void) => {
  const q = query(
    collection(db, CHORES_COLLECTION),
    where('parentId', '==', userId),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(q, (snapshot) => {
    const chores = snapshot.docs.map(docToChore);
    callback(chores);
  });
};
