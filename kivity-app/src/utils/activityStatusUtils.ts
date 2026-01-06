import React from 'react';
import {
  CheckCircle as CheckIcon,
  Schedule as ScheduleIcon,
  PlayArrow as InProgressIcon,
  Event as PlannedIcon
} from '@mui/icons-material';

export interface ActivityStatus {
  label: string;
  color: "default" | "primary" | "secondary" | "error" | "info" | "success" | "warning";
  icon?: React.ReactElement;
  variant: "filled" | "outlined";
}

interface Activity {
  startTime: string;
  endTime: string;
  status?: string;
  date?: string;
}

export const isActivityCompleted = (activity: Activity): boolean => {
  return activity.status === 'completed';
};

export const isActivityUpcoming = (activity: Activity): boolean => {
  const now = new Date();

  // Get the activity's actual date
  let activityDate = new Date(now);
  if (activity.date) {
    const datePart = activity.date.split('T')[0];
    activityDate = new Date(datePart + 'T00:00:00');
  }

  const [hours, minutes] = activity.startTime.split(':').map(Number);
  activityDate.setHours(hours, minutes, 0, 0);

  // Calculate difference in hours
  const diffMs = activityDate.getTime() - now.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);

  return diffHours > 0 && diffHours <= 2 && !isActivityCompleted(activity);
};

export const isActivityInProgress = (activity: Activity): boolean => {
  const now = new Date();
  const todayString = now.toISOString().split('T')[0];

  // Only check in-progress if activity is TODAY
  if (activity.date) {
    const activityDateString = activity.date.split('T')[0];
    if (activityDateString !== todayString) {
      return false; // Not today, so not in progress
    }
  }

  const [startHours, startMinutes] = activity.startTime.split(':').map(Number);
  const startTime = new Date(now);
  startTime.setHours(startHours, startMinutes, 0, 0);

  const [endHours, endMinutes] = activity.endTime.split(':').map(Number);
  const endTime = new Date(now);
  endTime.setHours(endHours, endMinutes, 0, 0);

  return now >= startTime && now <= endTime;
};

export const formatTime = (time24h: string): string => {
  const [hours, minutes] = time24h.split(':');
  const hour = parseInt(hours, 10);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minutes} ${ampm}`;
};

export const isActivityPast = (activity: Activity): boolean => {
  const now = new Date();
  const todayString = now.toISOString().split('T')[0];

  // Check if activity date is before today
  if (activity.date) {
    const activityDateString = activity.date.split('T')[0];
    if (activityDateString < todayString) {
      return true; // Activity is on a past date
    }
    if (activityDateString > todayString) {
      return false; // Activity is on a future date
    }
  }

  // Activity is today, check time
  const [endHours, endMinutes] = activity.endTime.split(':').map(Number);
  const endTime = new Date(now);
  endTime.setHours(endHours, endMinutes, 0, 0);

  return now > endTime;
};

export const getActivityStatus = (activity: Activity, t: (key: string) => string): ActivityStatus => {
  if (isActivityCompleted(activity)) {
    return {
      label: t('activity.completed'),
      color: "success",
      icon: React.createElement(CheckIcon, { fontSize: "small" }),
      variant: "outlined"
    };
  }

  if (isActivityInProgress(activity)) {
    return {
      label: t('activity.inProgress'),
      color: "primary",
      icon: React.createElement(InProgressIcon, { fontSize: "small" }),
      variant: "filled"
    };
  }

  if (isActivityUpcoming(activity)) {
    return {
      label: t('activity.comingUp'),
      color: "warning",
      icon: React.createElement(ScheduleIcon, { fontSize: "small" }),
      variant: "filled"
    };
  }

  if (isActivityPast(activity)) {
    return {
      label: t('activity.completed'),
      color: "success",
      icon: React.createElement(CheckIcon, { fontSize: "small" }),
      variant: "outlined"
    };
  }

  return {
    label: t('activity.scheduled'),
    color: "info",
    icon: React.createElement(PlannedIcon, { fontSize: "small" }),
    variant: "outlined"
  };
};