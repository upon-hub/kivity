import { useMemo } from 'react';
import { format } from 'date-fns';
import { Activity } from '../../types/activity';

interface UseConflictDetectionParams {
  activities: Activity[];
  activeTab: number;
  currentDate: Date;
  t: (key: string) => string;
}

interface UseConflictDetectionResult {
  conflictIds: Set<string>;
  travelWarningIds: Set<string>;
  travelWarningTooltips: Map<string, string>;
}

export const useConflictDetection = ({
  activities,
  activeTab,
  currentDate,
  t,
}: UseConflictDetectionParams): UseConflictDetectionResult => {
  const { conflictIds, travelWarningIds, travelWarningTooltips } = useMemo(() => {
    const conflicts = new Set<string>();
    const travelWarnings = new Set<string>();
    const warningTooltips = new Map<string, string>();

    const getChildIds = (activity: Activity): string[] => {
      if (activity.children && activity.children.length > 0) return activity.children;
      if (activity.childId) return [activity.childId];
      return [];
    };

    // Determine the visible date range so recurring activities are expanded
    // to their actual occurrence dates before conflict comparison.
    let rangeStart: Date;
    let rangeEnd: Date;
    if (activeTab === 0) {
      rangeStart = new Date(currentDate);
      rangeEnd = new Date(currentDate);
    } else if (activeTab === 1) {
      const dow = currentDate.getDay(); // 0 = Sunday
      const mondayOffset = dow === 0 ? -6 : 1 - dow;
      rangeStart = new Date(currentDate);
      rangeStart.setDate(currentDate.getDate() + mondayOffset);
      rangeEnd = new Date(rangeStart);
      rangeEnd.setDate(rangeStart.getDate() + 6);
    } else {
      rangeStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      rangeEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
    }
    rangeStart.setHours(0, 0, 0, 0);
    rangeEnd.setHours(0, 0, 0, 0);

    // Expand recurring activities into concrete date instances within the visible range.
    // Non-recurring activities are kept as-is (their date is already concrete).
    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const expanded: Activity[] = [];
    for (const activity of activities) {
      if (!activity.isRecurring || !activity.recurrence) {
        expanded.push(activity);
        continue;
      }
      const { pattern, days, endDate: recEnd } = activity.recurrence;
      const recEndDate = recEnd ? (() => { const d = new Date(recEnd); d.setHours(0, 0, 0, 0); return d; })() : null;
      const cursor = new Date(rangeStart);
      while (cursor <= rangeEnd) {
        if (recEndDate && cursor > recEndDate) break;
        let matches = false;
        if (pattern === 'daily') {
          matches = true;
        } else if (pattern === 'weekly' && Array.isArray(days)) {
          const cursorDayName = dayNames[cursor.getDay()];
          matches = days.map((d: string) => d.toLowerCase()).includes(cursorDayName);
        } else if (pattern === 'monthly') {
          const origDate = new Date(activity.date);
          matches = cursor.getDate() === origDate.getDate();
        }
        if (matches) {
          expanded.push({ ...activity, date: format(cursor, 'yyyy-MM-dd') });
        }
        cursor.setDate(cursor.getDate() + 1);
      }
    }

    // Deduplicate co-parent copies: same date + times + sorted children + title = same logical activity
    const dedupMap = new Map<string, Activity>();
    for (const activity of expanded) {
      const childIds = [...getChildIds(activity)].sort().join(',');
      const key = `${activity.date}|${activity.startTime}|${activity.endTime}|${childIds}|${activity.title}`;
      if (!dedupMap.has(key)) {
        dedupMap.set(key, activity);
      }
    }
    const list = Array.from(dedupMap.values());

    list.forEach((a, i) => {
      list.forEach((b, j) => {
        if (i >= j) return;
        if (a.date !== b.date) return;
        if (!a.startTime || !b.startTime || !a.endTime || !b.endTime) return;
        // Check time overlap
        if (!(a.startTime < b.endTime && a.endTime > b.startTime)) return;

        const aChildren = getChildIds(a);
        const bChildren = getChildIds(b);
        const sharesChild = aChildren.some(id => bChildren.includes(id));

        if (sharesChild) {
          // Same child double-booked — hard conflict
          if (a.id) conflicts.add(a.id);
          if (b.id) conflicts.add(b.id);
        } else if (aChildren.length > 0 && bChildren.length > 0) {
          // Different children at same time — travel warning only if both are onsite
          if (!a.isOnline && !b.isOnline) {
            const aLoc = a.location || '';
            const bLoc = b.location || '';
            const tooltip = (aLoc && bLoc)
              ? `Travel notice: ${aLoc} \u2192 ${bLoc}`
              : t('calendar.travelNoticeTwoPlaces');
            if (a.id) { travelWarnings.add(a.id); warningTooltips.set(a.id, tooltip); }
            if (b.id) { travelWarnings.add(b.id); warningTooltips.set(b.id, tooltip); }
          }
        }
      });
    });
    return { conflictIds: conflicts, travelWarningIds: travelWarnings, travelWarningTooltips: warningTooltips };
  }, [activities, activeTab, currentDate, t]);

  return { conflictIds, travelWarningIds, travelWarningTooltips };
};
