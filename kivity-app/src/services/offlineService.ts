import { Activity } from '../types/activity';
import { Child } from '../types/child';

interface OfflineData {
  activities: Activity[];
  children: Child[];
  chores?: any[];
  lastSync: string;
  pendingChanges: PendingChange[];
}

interface PendingChange {
  id: string;
  type: 'create' | 'update' | 'delete';
  collection: 'activities' | 'children' | 'chores';
  data: any;
  timestamp: string;
}

const OFFLINE_STORAGE_KEY = 'kivity_offline_data';
const SYNC_QUEUE_KEY = 'kivity_sync_queue';

/**
 * Check if the app is currently online
 */
export const isOnline = (): boolean => {
  return navigator.onLine;
};

/**
 * Get offline data from localStorage
 */
export const getOfflineData = (): OfflineData | null => {
  try {
    const data = localStorage.getItem(OFFLINE_STORAGE_KEY);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Error getting offline data:', error);
    return null;
  }
};

// Debounced save to reduce localStorage operations
let saveTimeout: NodeJS.Timeout | null = null;
let pendingSaveData: Partial<OfflineData> | null = null;

/**
 * Save data for offline use (optimized with debouncing)
 */
export const saveOfflineData = (data: Partial<OfflineData>): void => {
  // Batch multiple save operations
  pendingSaveData = pendingSaveData ? { ...pendingSaveData, ...data } : data;

  if (saveTimeout) {
    clearTimeout(saveTimeout);
  }

  saveTimeout = setTimeout(() => {
    try {
      const existingData = getOfflineData() || {
        activities: [],
        children: [],
        lastSync: new Date().toISOString(),
        pendingChanges: []
      };

      const updatedData = {
        ...existingData,
        ...pendingSaveData!,
        lastSync: new Date().toISOString()
      };

      localStorage.setItem(OFFLINE_STORAGE_KEY, JSON.stringify(updatedData));
      pendingSaveData = null;
    } catch (error) {
      // Silently handle localStorage errors
    }
  }, 100); // Debounce by 100ms
};

/**
 * Add a pending change to the sync queue (optimized)
 */
export const addPendingChange = (change: Omit<PendingChange, 'id' | 'timestamp'>): void => {
  try {
    const pendingChange: PendingChange = {
      ...change,
      id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString()
    };

    const offlineData = getOfflineData();
    if (offlineData) {
      // Use the debounced save instead of immediate save
      saveOfflineData({
        pendingChanges: [...offlineData.pendingChanges, pendingChange]
      });
    }
  } catch (error) {
    // Silently handle errors
  }
};

/**
 * Get pending changes from sync queue
 */
export const getPendingChanges = (): PendingChange[] => {
  const offlineData = getOfflineData();
  return offlineData?.pendingChanges || [];
};

/**
 * Clear pending changes after successful sync
 */
export const clearPendingChanges = (): void => {
  const offlineData = getOfflineData();
  if (offlineData) {
    offlineData.pendingChanges = [];
    saveOfflineData(offlineData);
  }
};

/**
 * Cache activities for offline use
 */
export const cacheActivities = (activities: Activity[]): void => {
  saveOfflineData({ activities });
};

/**
 * Cache children for offline use
 */
export const cacheChildren = (children: Child[]): void => {
  saveOfflineData({ children });
};

/**
 * Cache chores for offline use
 */
export const cacheChores = (chores: any[]): void => {
  saveOfflineData({ chores });
};

/**
 * Get cached activities
 */
export const getCachedActivities = (): Activity[] => {
  const offlineData = getOfflineData();
  return offlineData?.activities || [];
};

/**
 * Get cached children
 */
export const getCachedChildren = (): Child[] => {
  const offlineData = getOfflineData();
  return offlineData?.children || [];
};

/**
 * Get cached chores
 */
export const getCachedChores = (): any[] => {
  const offlineData = getOfflineData();
  return offlineData?.chores || [];
};

/**
 * Register service worker for offline functionality
 */
export const registerServiceWorker = async (): Promise<void> => {
  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js');

      // Listen for updates
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              // New content is available, prompt user to refresh
              if (window.confirm('New version available! Refresh to update?')) {
                window.location.reload();
              }
            }
          });
        }
      });
    } catch (error) {
      // Silently handle service worker errors
    }
  }
};

/**
 * Setup online/offline event listeners
 */
export const setupOfflineListeners = (
  onOnline: () => void,
  onOffline: () => void
): (() => void) => {
  window.addEventListener('online', onOnline);
  window.addEventListener('offline', onOffline);

  // Cleanup function
  return () => {
    window.removeEventListener('online', onOnline);
    window.removeEventListener('offline', onOffline);
  };
};

/**
 * Sync pending changes when back online
 */
export const syncPendingChanges = async (
  syncFunction: (changes: PendingChange[]) => Promise<void>
): Promise<void> => {
  if (!isOnline()) {
    console.log('Cannot sync: offline');
    return;
  }

  const pendingChanges = getPendingChanges();
  if (pendingChanges.length === 0) {
    console.log('No pending changes to sync');
    return;
  }

  try {
    await syncFunction(pendingChanges);
    clearPendingChanges();
    console.log('Successfully synced pending changes');
  } catch (error) {
    console.error('Error syncing pending changes:', error);
    throw error;
  }
};

/**
 * Check if data is stale and needs refresh
 */
export const isDataStale = (maxAgeMinutes: number = 30): boolean => {
  const offlineData = getOfflineData();
  if (!offlineData?.lastSync) {
    return true;
  }

  const lastSync = new Date(offlineData.lastSync);
  const now = new Date();
  const ageMinutes = (now.getTime() - lastSync.getTime()) / (1000 * 60);

  return ageMinutes > maxAgeMinutes;
};

/**
 * Get storage usage information
 */
export const getStorageInfo = (): { used: number; available: number } => {
  try {
    const data = localStorage.getItem(OFFLINE_STORAGE_KEY);
    const used = data ? new Blob([data]).size : 0;

    // Estimate available storage (localStorage typically has 5-10MB limit)
    const estimated = 5 * 1024 * 1024; // 5MB

    return {
      used,
      available: Math.max(0, estimated - used)
    };
  } catch (error) {
    console.error('Error getting storage info:', error);
    return { used: 0, available: 0 };
  }
};

/**
 * Clear offline cache
 */
export const clearOfflineCache = (): void => {
  try {
    localStorage.removeItem(OFFLINE_STORAGE_KEY);
    localStorage.removeItem(SYNC_QUEUE_KEY);
    console.log('Offline cache cleared');
  } catch (error) {
    console.error('Error clearing offline cache:', error);
  }
}; 