import { useState, useEffect, useCallback } from 'react';
import { ExtendedUser } from '../contexts/AuthContext';
import { getAllAccessibleChildProfiles } from '../services/childProfileService';
import { getAllAccessibleActivities } from '../services/activityService';
import { Activity as FirestoreActivity } from '../types/activity';
import { Child } from '../types/child';
import { Task } from '../types/task';
import {
  getCachedActivities,
  getCachedChildren,
  getCachedChores,
  cacheActivities,
  cacheChildren,
  cacheChores
} from '../services/offlineService';
import { getChores } from '../services/choreService';
import { Chore } from '../types/chore';
import { getTasks } from '../services/taskService';

interface DashboardData {
  children: Child[];
  activities: FirestoreActivity[];
  chores: Chore[];
  tasks: Task[];
  loading: boolean;
  error: string | null;
  initialLoad: boolean;
  refetch: () => void;
}

export const useDashboardData = (user: ExtendedUser | null, isOffline: boolean): DashboardData => {
  const [data, setData] = useState<Omit<DashboardData, 'refetch'>>({
    children: [],
    activities: [],
    chores: [],
    tasks: [],
    loading: true,
    error: null,
    initialLoad: true
  });

  const fetchData = useCallback(async () => {
    if (!user?.uid) {
      setData(prev => ({ ...prev, loading: false, error: 'User not authenticated' }));
      return;
    }

    if (isOffline) {
      try {
        const cachedChildren = getCachedChildren();
        const cachedActivities = getCachedActivities();
        const cachedChores = getCachedChores();

        setData({
          children: cachedChildren,
          activities: cachedActivities,
          chores: cachedChores,
          tasks: [],
          loading: false,
          error: cachedChildren.length === 0 && cachedActivities.length === 0 && cachedChores.length === 0 ?
            'Failed to load data and no cache available' : null,
          initialLoad: false
        });
      } catch {
        setData(prev => ({
          ...prev,
          loading: false,
          error: 'Failed to load data',
          initialLoad: false
        }));
      }
      return;
    }

    try {
      setData(prev => ({ ...prev, loading: true, error: null }));

      const [fetchedChildren, fetchedActivities, fetchedChores, fetchedTasks] = await Promise.all([
        getAllAccessibleChildProfiles(user.uid),
        getAllAccessibleActivities(user.uid),
        getChores(user.uid),
        getTasks(user.uid).catch((): Task[] => [])
      ]);

      // Cache data for offline use
      cacheChildren(fetchedChildren);
      cacheActivities(fetchedActivities);
      cacheChores(fetchedChores);

      setData({
        children: fetchedChildren,
        activities: fetchedActivities,
        chores: fetchedChores,
        tasks: fetchedTasks,
        loading: false,
        error: null,
        initialLoad: false
      });
    } catch (error) {
      // Fallback to cached data if available
      try {
        const cachedChildren = getCachedChildren();
        const cachedActivities = getCachedActivities();
        const cachedChores = getCachedChores();

        setData({
          children: cachedChildren,
          activities: cachedActivities,
          chores: cachedChores,
          tasks: [],
          loading: false,
          error: cachedChildren.length === 0 && cachedActivities.length === 0 && cachedChores.length === 0 ?
            'Failed to load data and no cache available' : null,
          initialLoad: false
        });
      } catch {
        setData(prev => ({
          ...prev,
          loading: false,
          error: 'Failed to load data',
          initialLoad: false
        }));
      }
    }
  }, [user?.uid, isOffline]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { ...data, refetch: fetchData };
};
