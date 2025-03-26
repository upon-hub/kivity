export type RecurrencePattern = 'none' | 'daily' | 'weekly' | 'biweekly' | 'monthly';

export interface Activity {
  id: string;
  childId: string;
  title: string;
  description?: string;
  location?: string;
  startTime: string; // ISO format
  endTime: string; // ISO format
  color?: string; // Inherited from child if not specified
  recurrence: RecurrencePattern;
  recurrenceEndDate?: string; // ISO format
  createdBy: string; // userId
  createdAt: number;
  updatedAt: number;
}

export interface CreateActivityData {
  childId: string;
  title: string;
  description?: string;
  location?: string;
  startTime: string; // ISO format
  endTime: string; // ISO format
  color?: string;
  recurrence?: RecurrencePattern;
  recurrenceEndDate?: string; // ISO format
}

export interface UpdateActivityData {
  childId?: string;
  title?: string;
  description?: string;
  location?: string;
  startTime?: string;
  endTime?: string;
  color?: string;
  recurrence?: RecurrencePattern;
  recurrenceEndDate?: string;
} 