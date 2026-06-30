/**
 * Enhanced Offline Cache Service
 * Provides comprehensive offline data caching using IndexedDB and Service Worker
 */

import { Activity } from '../types/activity';
import { Child } from '../types/child';
import { Chore } from '../types/chore';
import { Task } from '../types/task';
import { GroceryList } from '../types/grocery';
import { logger } from '../utils/logger';

const DB_NAME = 'kivity-offline-db';
const DB_VERSION = 1;

interface OfflineCache {
  activities: Activity[];
  children: Child[];
  chores: Chore[];
  tasks: Task[];
  groceryLists: GroceryList[];
  lastSync: string;
  cacheVersion: number;
}

/**
 * Initialize IndexedDB for offline storage
 */
const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      reject(new Error('Failed to open IndexedDB'));
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // Create object stores for each data type
      if (!db.objectStoreNames.contains('activities')) {
        const activityStore = db.createObjectStore('activities', { keyPath: 'id' });
        activityStore.createIndex('parentId', 'parentId', { unique: false });
        activityStore.createIndex('date', 'date', { unique: false });
      }

      if (!db.objectStoreNames.contains('children')) {
        const childStore = db.createObjectStore('children', { keyPath: 'id' });
        childStore.createIndex('parentId', 'parentId', { unique: false });
      }

      if (!db.objectStoreNames.contains('chores')) {
        const choreStore = db.createObjectStore('chores', { keyPath: 'id' });
        choreStore.createIndex('parentId', 'parentId', { unique: false });
      }

      if (!db.objectStoreNames.contains('tasks')) {
        const taskStore = db.createObjectStore('tasks', { keyPath: 'id' });
        taskStore.createIndex('parentId', 'parentId', { unique: false });
      }

      if (!db.objectStoreNames.contains('groceryLists')) {
        const groceryStore = db.createObjectStore('groceryLists', { keyPath: 'id' });
        groceryStore.createIndex('parentId', 'parentId', { unique: false });
      }

      // Create metadata store
      if (!db.objectStoreNames.contains('metadata')) {
        db.createObjectStore('metadata', { keyPath: 'key' });
      }
    };
  });
};

/**
 * Save activities to offline cache
 */
export const cacheActivities = async (activities: Activity[]): Promise<void> => {
  try {
    const db = await initDB();
    const transaction = db.transaction(['activities'], 'readwrite');
    const store = transaction.objectStore('activities');

    // Clear existing data
    await store.clear();

    // Add new data
    for (const activity of activities) {
      if (activity.id) {
        await store.put(activity);
      }
    }

    // Update last sync time
    await updateLastSync('activities');
  } catch (error) {
    logger.error('Failed to cache activities:', error);
  }
};

/**
 * Get cached activities
 */
export const getCachedActivities = async (): Promise<Activity[]> => {
  try {
    const db = await initDB();
    const transaction = db.transaction(['activities'], 'readonly');
    const store = transaction.objectStore('activities');
    const request = store.getAll();

    return new Promise((resolve, reject) => {
      request.onsuccess = () => {
        resolve(request.result || []);
      };
      request.onerror = () => {
        reject(new Error('Failed to get cached activities'));
      };
    });
  } catch (error) {
    logger.error('Failed to get cached activities:', error);
    return [];
  }
};

/**
 * Save children to offline cache
 */
export const cacheChildren = async (children: Child[]): Promise<void> => {
  try {
    const db = await initDB();
    const transaction = db.transaction(['children'], 'readwrite');
    const store = transaction.objectStore('children');

    await store.clear();

    for (const child of children) {
      if (child.id) {
        await store.put(child);
      }
    }

    await updateLastSync('children');
  } catch (error) {
    logger.error('Failed to cache children:', error);
  }
};

/**
 * Get cached children
 */
export const getCachedChildren = async (): Promise<Child[]> => {
  try {
    const db = await initDB();
    const transaction = db.transaction(['children'], 'readonly');
    const store = transaction.objectStore('children');
    const request = store.getAll();

    return new Promise((resolve, reject) => {
      request.onsuccess = () => {
        resolve(request.result || []);
      };
      request.onerror = () => {
        reject(new Error('Failed to get cached children'));
      };
    });
  } catch (error) {
    logger.error('Failed to get cached children:', error);
    return [];
  }
};

/**
 * Cache chores
 */
export const cacheChores = async (chores: Chore[]): Promise<void> => {
  try {
    const db = await initDB();
    const transaction = db.transaction(['chores'], 'readwrite');
    const store = transaction.objectStore('chores');

    await store.clear();

    for (const chore of chores) {
      if (chore.id) {
        await store.put(chore);
      }
    }

    await updateLastSync('chores');
  } catch (error) {
    logger.error('Failed to cache chores:', error);
  }
};

/**
 * Get cached chores
 */
export const getCachedChores = async (): Promise<Chore[]> => {
  try {
    const db = await initDB();
    const transaction = db.transaction(['chores'], 'readonly');
    const store = transaction.objectStore('chores');
    const request = store.getAll();

    return new Promise((resolve, reject) => {
      request.onsuccess = () => {
        resolve(request.result || []);
      };
      request.onerror = () => {
        reject(new Error('Failed to get cached chores'));
      };
    });
  } catch (error) {
    logger.error('Failed to get cached chores:', error);
    return [];
  }
};

/**
 * Cache tasks
 */
export const cacheTasks = async (tasks: Task[]): Promise<void> => {
  try {
    const db = await initDB();
    const transaction = db.transaction(['tasks'], 'readwrite');
    const store = transaction.objectStore('tasks');

    await store.clear();

    for (const task of tasks) {
      if (task.id) {
        await store.put(task);
      }
    }

    await updateLastSync('tasks');
  } catch (error) {
    logger.error('Failed to cache tasks:', error);
  }
};

/**
 * Get cached tasks
 */
export const getCachedTasks = async (): Promise<Task[]> => {
  try {
    const db = await initDB();
    const transaction = db.transaction(['tasks'], 'readonly');
    const store = transaction.objectStore('tasks');
    const request = store.getAll();

    return new Promise((resolve, reject) => {
      request.onsuccess = () => {
        resolve(request.result || []);
      };
      request.onerror = () => {
        reject(new Error('Failed to get cached tasks'));
      };
    });
  } catch (error) {
    logger.error('Failed to get cached tasks:', error);
    return [];
  }
};

/**
 * Cache grocery lists
 */
export const cacheGroceryLists = async (lists: GroceryList[]): Promise<void> => {
  try {
    const db = await initDB();
    const transaction = db.transaction(['groceryLists'], 'readwrite');
    const store = transaction.objectStore('groceryLists');

    await store.clear();

    for (const list of lists) {
      if (list.id) {
        await store.put(list);
      }
    }

    await updateLastSync('groceryLists');
  } catch (error) {
    logger.error('Failed to cache grocery lists:', error);
  }
};

/**
 * Get cached grocery lists
 */
export const getCachedGroceryLists = async (): Promise<GroceryList[]> => {
  try {
    const db = await initDB();
    const transaction = db.transaction(['groceryLists'], 'readonly');
    const store = transaction.objectStore('groceryLists');
    const request = store.getAll();

    return new Promise((resolve, reject) => {
      request.onsuccess = () => {
        resolve(request.result || []);
      };
      request.onerror = () => {
        reject(new Error('Failed to get cached grocery lists'));
      };
    });
  } catch (error) {
    logger.error('Failed to get cached grocery lists:', error);
    return [];
  }
};

/**
 * Update last sync time
 */
const updateLastSync = async (type: string): Promise<void> => {
  try {
    const db = await initDB();
    const transaction = db.transaction(['metadata'], 'readwrite');
    const store = transaction.objectStore('metadata');
    await store.put({
      key: `lastSync_${type}`,
      value: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Failed to update last sync:', error);
  }
};

/**
 * Get last sync time
 */
export const getLastSync = async (type: string): Promise<string | null> => {
  try {
    const db = await initDB();
    const transaction = db.transaction(['metadata'], 'readonly');
    const store = transaction.objectStore('metadata');
    const request = store.get(`lastSync_${type}`);

    return new Promise((resolve, reject) => {
      request.onsuccess = () => {
        resolve(request.result?.value || null);
      };
      request.onerror = () => {
        reject(new Error('Failed to get last sync'));
      };
    });
  } catch (error) {
    logger.error('Failed to get last sync:', error);
    return null;
  }
};

/**
 * Clear all cached data
 */
export const clearCache = async (): Promise<void> => {
  try {
    const db = await initDB();
    const stores = ['activities', 'children', 'chores', 'tasks', 'groceryLists', 'metadata'];

    for (const storeName of stores) {
      const transaction = db.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      await store.clear();
    }
  } catch (error) {
    logger.error('Failed to clear cache:', error);
  }
};

/**
 * Get cache size (approximate)
 */
export const getCacheSize = async (): Promise<number> => {
  try {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      const estimate = await navigator.storage.estimate();
      return estimate.usage || 0;
    }
    return 0;
  } catch (error) {
    logger.error('Failed to get cache size:', error);
    return 0;
  }
};
