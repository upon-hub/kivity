import { useCallback } from 'react';
import { deleteActivity, updateActivity, createActivity } from '../../services/activityService';
import { Activity, CreateActivityData } from '../../types/activity';

interface UseBatchOperationsOptions {
  selectedActivities: string[];
  activities: Activity[];
  batchMode: boolean;
  batchRescheduleDate: string;
  filteredActivities: Activity[];
  user: { uid: string } | null;
  setBatchMode: (v: boolean) => void;
  setSelectedActivities: React.Dispatch<React.SetStateAction<string[]>>;
  setBatchDeleteDialogOpen: (v: boolean) => void;
  setBatchRescheduleDialogOpen: (v: boolean) => void;
  setActivities: React.Dispatch<React.SetStateAction<Activity[]>>;
  setLoading: (v: boolean) => void;
  setSnackbar: (v: { open: boolean; message: string; severity: 'success' | 'error' | 'warning' | 'info' }) => void;
  formatDateForDisplay: (date: string) => string;
  t: (key: string) => string;
}

interface UseBatchOperationsResult {
  toggleBatchMode: () => void;
  toggleActivitySelection: (activityId: string) => void;
  selectAllActivities: () => void;
  handleBatchDelete: () => void;
  executeBatchDelete: () => Promise<void>;
  handleBatchReschedule: () => Promise<void>;
  handleBatchCopy: () => Promise<void>;
  handleCleanupOrphanedActivities: () => Promise<void>;
}

export function useBatchOperations(options: UseBatchOperationsOptions): UseBatchOperationsResult {
  const {
    selectedActivities,
    activities,
    batchMode,
    batchRescheduleDate,
    filteredActivities,
    user,
    setBatchMode,
    setSelectedActivities,
    setBatchDeleteDialogOpen,
    setBatchRescheduleDialogOpen,
    setActivities,
    setLoading,
    setSnackbar,
    formatDateForDisplay,
    t,
  } = options;

  const toggleBatchMode = useCallback(() => {
    setBatchMode(!batchMode);
    setSelectedActivities([]);
  }, [batchMode, setBatchMode, setSelectedActivities]);

  const toggleActivitySelection = useCallback((activityId: string) => {
    setSelectedActivities(prev =>
      prev.includes(activityId)
        ? prev.filter(id => id !== activityId)
        : [...prev, activityId]
    );
  }, [setSelectedActivities]);

  const selectAllActivities = useCallback(() => {
    if (selectedActivities.length === filteredActivities.length) {
      setSelectedActivities([]);
    } else {
      setSelectedActivities(filteredActivities.map(a => a.id));
    }
  }, [selectedActivities, filteredActivities, setSelectedActivities]);

  const handleBatchDelete = useCallback(() => {
    if (selectedActivities.length === 0) return;
    setBatchDeleteDialogOpen(true);
  }, [selectedActivities, setBatchDeleteDialogOpen]);

  const executeBatchDelete = useCallback(async () => {
    setBatchDeleteDialogOpen(false);
    try {
      setLoading(true);
      for (const activityId of selectedActivities) {
        await deleteActivity(activityId);
      }
      setActivities(prev => prev.filter(a => !selectedActivities.includes(a.id)));
      setSnackbar({
        open: true,
        message: `Successfully deleted ${selectedActivities.length} activities.`,
        severity: 'success'
      });
      setSelectedActivities([]);
      setBatchMode(false);
    } catch (error) {
      console.error('Batch delete error:', error);
      setSnackbar({
        open: true,
        message: t('activities.batchDeleteError'),
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  }, [selectedActivities, setBatchDeleteDialogOpen, setLoading, setActivities, setSnackbar, setSelectedActivities, setBatchMode, t]);

  const handleBatchReschedule = useCallback(async () => {
    if (selectedActivities.length === 0 || !batchRescheduleDate) return;

    try {
      setLoading(true);
      const updatedActivities = [...activities];

      for (const activityId of selectedActivities) {
        const activityIndex = updatedActivities.findIndex(a => a.id === activityId);
        if (activityIndex !== -1) {
          const activity = updatedActivities[activityIndex];
          await updateActivity(activityId, { date: batchRescheduleDate });
          updatedActivities[activityIndex] = { ...activity, date: batchRescheduleDate };
        }
      }

      setActivities(updatedActivities);
      setSnackbar({
        open: true,
        message: `Successfully rescheduled ${selectedActivities.length} activities to ${formatDateForDisplay(batchRescheduleDate)}.`,
        severity: 'success'
      });
      setSelectedActivities([]);
      setBatchMode(false);
      setBatchRescheduleDialogOpen(false);
    } catch (error) {
      console.error('Batch reschedule error:', error);
      setSnackbar({
        open: true,
        message: t('activities.batchRescheduleError'),
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  }, [selectedActivities, batchRescheduleDate, activities, setLoading, setActivities, setSnackbar, setSelectedActivities, setBatchMode, setBatchRescheduleDialogOpen, formatDateForDisplay, t]);

  const handleBatchCopy = useCallback(async () => {
    if (selectedActivities.length === 0) return;

    try {
      setLoading(true);
      const newActivities: Activity[] = [];

      for (const activityId of selectedActivities) {
        const activity = activities.find(a => a.id === activityId);
        if (activity) {
          const newActivityData: CreateActivityData = {
            title: `${activity.title} (Copy)`,
            description: activity.description || '',
            parentId: user?.uid || '',
            childId: activity.childId || '',
            children: activity.children || [],
            startTime: activity.startTime,
            endTime: activity.endTime,
            date: activity.date,
            status: 'pending',
            color: activity.color || '#2196f3',
            isRecurring: false,
            recurrence: null,
            isCompleted: false,
            notes: activity.notes || '',
            location: activity.location || ''
          };
          const newActivity = await createActivity(newActivityData, user?.uid || '');
          newActivities.push(newActivity);
        }
      }

      setActivities(prev => [...newActivities, ...prev]);
      setSnackbar({
        open: true,
        message: `Successfully copied ${selectedActivities.length} activities.`,
        severity: 'success'
      });
      setSelectedActivities([]);
      setBatchMode(false);
    } catch (error) {
      console.error('Batch copy error:', error);
      setSnackbar({
        open: true,
        message: t('activities.batchCopyError'),
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  }, [selectedActivities, activities, user, setLoading, setActivities, setSnackbar, setSelectedActivities, setBatchMode, t]);

  const handleCleanupOrphanedActivities = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);

      // Find all orphaned activities
      const orphanedActivities = activities.filter(activity =>
        !activity.childId && (!activity.children || activity.children.length === 0)
      );

      if (orphanedActivities.length === 0) {
        setSnackbar({
          open: true,
          message: t('activities.noOrphanedFound'),
          severity: 'info'
        });
        return;
      }

      // Delete all orphaned activities
      for (const activity of orphanedActivities) {
        if (activity.id) {
          await deleteActivity(activity.id);
        }
      }

      // Update local state
      setActivities(prev => prev.filter(activity =>
        activity.childId || (activity.children && activity.children.length > 0)
      ));

      setSnackbar({
        open: true,
        message: `Successfully cleaned up ${orphanedActivities.length} orphaned ${orphanedActivities.length === 1 ? 'activity' : 'activities'}.`,
        severity: 'success'
      });
    } catch (error) {
      console.error('Error cleaning up orphaned activities:', error);
      setSnackbar({
        open: true,
        message: t('activities.cleanupError'),
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  }, [user, activities, setLoading, setActivities, setSnackbar, t]);

  return {
    toggleBatchMode,
    toggleActivitySelection,
    selectAllActivities,
    handleBatchDelete,
    executeBatchDelete,
    handleBatchReschedule,
    handleBatchCopy,
    handleCleanupOrphanedActivities,
  };
}
