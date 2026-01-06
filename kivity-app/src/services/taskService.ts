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
  onSnapshot
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { Task, CreateTaskData, UpdateTaskData } from '../types/task';

const TASKS_COLLECTION = 'tasks';

/**
 * Convert Firestore document to Task object
 */
const docToTask = (docSnap: any): Task => {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    title: data.title || '',
    description: data.description || '',
    assignedTo: data.assignedTo || '',
    assignedToType: data.assignedToType || 'family',
    priority: data.priority || 'medium',
    dueDate: data.dueDate || '',
    isCompleted: data.isCompleted || false,
    completedBy: data.completedBy || '',
    completedAt: data.completedAt || '',
    parentId: data.parentId || '',
    category: data.category || '',
    createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt || new Date().toISOString(),
    updatedAt: data.updatedAt?.toDate?.()?.toISOString() || data.updatedAt || new Date().toISOString()
  };
};

/**
 * Create a new task
 */
export const createTask = async (taskData: CreateTaskData, userId: string): Promise<Task> => {
  try {
    const taskRef = await addDoc(collection(db, TASKS_COLLECTION), {
      ...taskData,
      parentId: userId,
      isCompleted: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    const taskDoc = await getDoc(taskRef);
    if (!taskDoc.exists()) {
      throw new Error('Task was created but could not be retrieved');
    }

    return docToTask(taskDoc);
  } catch (error) {
    console.error('Error creating task:', error);
    throw error;
  }
};

/**
 * Get all tasks for a user
 */
export const getTasks = async (userId: string): Promise<Task[]> => {
  try {
    // Get all tasks first, then sort in memory to avoid index requirement for optional dueDate
    const q = query(
      collection(db, TASKS_COLLECTION),
      where('parentId', '==', userId)
    );

    const querySnapshot = await getDocs(q);
    const tasks = querySnapshot.docs.map(docToTask);
    
    // Sort in memory: tasks with dueDate first (sorted by date), then tasks without dueDate
    return tasks.sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    });
  } catch (error: any) {
    // If error is due to missing index, return empty array instead of throwing
    if (error?.code === 'failed-precondition' || error?.message?.includes('index')) {
      console.warn('Index not found for tasks query, returning empty array:', error);
      return [];
    }
    console.error('Error fetching tasks:', error);
    // Return empty array instead of throwing to prevent UI errors
    return [];
  }
};

/**
 * Get tasks by priority
 */
export const getTasksByPriority = async (userId: string, priority: 'low' | 'medium' | 'high'): Promise<Task[]> => {
  try {
    const q = query(
      collection(db, TASKS_COLLECTION),
      where('parentId', '==', userId),
      where('priority', '==', priority),
      where('isCompleted', '==', false)
    );

    const querySnapshot = await getDocs(q);
    const tasks = querySnapshot.docs.map(docToTask);
    
    // Sort in memory by dueDate
    return tasks.sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    });
  } catch (error) {
    console.error('Error fetching tasks by priority:', error);
    throw error;
  }
};

/**
 * Update a task
 */
export const updateTask = async (taskId: string, updateData: UpdateTaskData): Promise<void> => {
  try {
    const taskRef = doc(db, TASKS_COLLECTION, taskId);
    await updateDoc(taskRef, {
      ...updateData,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error('Error updating task:', error);
    throw error;
  }
};

/**
 * Mark task as completed
 */
export const completeTask = async (taskId: string, userId: string): Promise<void> => {
  try {
    await updateTask(taskId, {
      isCompleted: true,
      completedBy: userId,
      completedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error completing task:', error);
    throw error;
  }
};

/**
 * Mark task as incomplete
 */
export const uncompleteTask = async (taskId: string): Promise<void> => {
  try {
    await updateTask(taskId, {
      isCompleted: false,
      completedBy: '',
      completedAt: ''
    });
  } catch (error) {
    console.error('Error uncompleting task:', error);
    throw error;
  }
};

/**
 * Delete a task
 */
export const deleteTask = async (taskId: string): Promise<void> => {
  try {
    const taskRef = doc(db, TASKS_COLLECTION, taskId);
    await deleteDoc(taskRef);
  } catch (error) {
    console.error('Error deleting task:', error);
    throw error;
  }
};

/**
 * Subscribe to real-time task updates
 */
export const subscribeToTasks = (
  userId: string,
  callback: (tasks: Task[]) => void
): (() => void) => {
  const q = query(
    collection(db, TASKS_COLLECTION),
    where('parentId', '==', userId)
  );

  return onSnapshot(q, (snapshot) => {
    const tasks = snapshot.docs.map(docToTask);
    // Sort in memory by dueDate
    const sortedTasks = tasks.sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    });
    callback(sortedTasks);
  });
};
