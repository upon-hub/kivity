import { useMemo, useCallback } from 'react';
import { format } from 'date-fns';
import { Activity } from '../../types/activity';
import { Child } from '../../types/child';
import { formatDateForDisplay } from './ActivityUtils';

interface UseActivitiesFiltersParams {
  activities: Activity[];
  children: Child[];
  selectedFilter: string;
  searchText: string;
  dateFilter: 'all' | 'this-week' | 'this-month' | 'upcoming' | 'past';
  searchParams: URLSearchParams;
  setSearchParams: (params: URLSearchParams, options?: { replace: boolean }) => void;
  setSearchText: (v: string) => void;
  setSelectedFilter: (v: string) => void;
  setDateFilter: (v: 'all' | 'this-week' | 'this-month' | 'upcoming' | 'past') => void;
}

interface UseActivitiesFiltersResult {
  filteredActivities: Activity[];
  groupedActivities: { date: string; activities: Activity[] }[];
  clearAllFilters: () => void;
  orphanedActivitiesCount: number;
}

export function useActivitiesFilters({
  activities,
  children,
  selectedFilter,
  searchText,
  dateFilter,
  searchParams,
  setSearchParams,
  setSearchText,
  setSelectedFilter,
  setDateFilter,
}: UseActivitiesFiltersParams): UseActivitiesFiltersResult {
  // Optimized activity filtering with search support
  const filteredActivities = useMemo(() => {
    // Ensure activities is always an array
    const safeActivities = Array.isArray(activities) ? activities : [];

    // First apply child filter
    let filtered = safeActivities;

    if (selectedFilter !== 'all') {
      // Special case: if selectedFilter is 'no-child', show activities without children
      if (selectedFilter === 'no-child') {
        filtered = safeActivities.filter(activity =>
          !activity.childId && (!activity.children || activity.children.length === 0)
        );
      } else {
        filtered = safeActivities.filter(activity => {
          // Check if the activity's single childId matches
          if (activity.childId === selectedFilter) {
            return true;
          }
          // Check if the selected child is in the activity's children array
          return activity.children?.includes(selectedFilter) || false;
        });
      }
    }

    // Apply search text filter
    if (searchText.trim()) {
      const searchLower = searchText.toLowerCase().trim();

      filtered = filtered.filter(activity => {
        // Search in title
        if (activity.title?.toLowerCase().includes(searchLower)) return true;

        // Search in description
        if (activity.description?.toLowerCase().includes(searchLower)) return true;

        // Search in location
        if (activity.location?.toLowerCase().includes(searchLower)) return true;

        // Search in notes
        if (activity.notes?.toLowerCase().includes(searchLower)) return true;

        // Search in date (formatted)
        const dateStr = formatDateForDisplay(activity.date);
        if (dateStr.includes(searchText)) return true;

        // Search in child names
        const activityChildIds = activity.children?.length
          ? activity.children
          : activity.childId ? [activity.childId] : [];

        const childNames = activityChildIds
          .map(childId => children.find(c => c.id === childId)?.name || '')
          .join(' ').toLowerCase();

        if (childNames.includes(searchLower)) return true;

        return false;
      });
    }

    // Apply date / status filter
    if (dateFilter !== 'all') {
      const now = new Date();
      const todayStr = format(now, 'yyyy-MM-dd');
      if (dateFilter === 'this-week') {
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - now.getDay() + (now.getDay() === 0 ? -6 : 1)); // Mon
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        const weekStartStr = format(weekStart, 'yyyy-MM-dd');
        const weekEndStr = format(weekEnd, 'yyyy-MM-dd');
        filtered = filtered.filter(a => a.date >= weekStartStr && a.date <= weekEndStr);
      } else if (dateFilter === 'this-month') {
        const monthStart = format(new Date(now.getFullYear(), now.getMonth(), 1), 'yyyy-MM-dd');
        const monthEnd = format(new Date(now.getFullYear(), now.getMonth() + 1, 0), 'yyyy-MM-dd');
        filtered = filtered.filter(a => a.date >= monthStart && a.date <= monthEnd);
      } else if (dateFilter === 'upcoming') {
        filtered = filtered.filter(a => a.date >= todayStr);
      } else if (dateFilter === 'past') {
        filtered = filtered.filter(a => a.date < todayStr);
      }
    }

    return filtered;
  }, [activities, selectedFilter, searchText, children, dateFilter]);

  const clearAllFilters = useCallback(() => {
    setSearchText('');
    setSelectedFilter('all');
    setDateFilter('upcoming');
    searchParams.delete('search');
    setSearchParams(searchParams, { replace: true });
  }, [searchParams, setSearchParams, setSearchText, setSelectedFilter, setDateFilter]);

  // Count activities without children assigned
  const orphanedActivitiesCount = useMemo(() => {
    const safeActivities = Array.isArray(activities) ? activities : [];
    return safeActivities.filter(activity =>
      !activity.childId && (!activity.children || activity.children.length === 0)
    ).length;
  }, [activities]);

  // Activities grouped by date for grouped view
  const groupedActivities = useMemo(() =>
    Array.from(
      filteredActivities.reduce((map, a) => {
        map.set(a.date, [...(map.get(a.date) ?? []), a]);
        return map;
      }, new Map<string, typeof filteredActivities>())
    )
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, acts]) => ({ date, activities: acts })),
    [filteredActivities]
  );

  return {
    filteredActivities,
    groupedActivities,
    clearAllFilters,
    orphanedActivitiesCount,
  };
}
