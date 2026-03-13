export interface Activity {
  id: string;
  title: string;
  description: string;
  parentId: string;
  childId: string;
  childName?: string;
  children?: string[];
  startTime: string;
  endTime: string;
  date: string;
  status: string;
  colorCode: string;
  color?: string;
  location?: string;
  notes?: string;
  isRecurring?: boolean;
  recurrence?: {
    pattern: 'daily' | 'weekly' | 'monthly';
    days: string[];
    interval: number;
    endDate?: string;
  } | null;
  createdAt: string;
  updatedAt: string;
  // Co-parent sharing fields
  isShared?: boolean;
  sharedBy?: string; // Email of the co-parent who shared this activity
  originalParentId?: string; // Original parent who created the activity
  isOnline?: boolean;
}

export interface CreateActivityData {
  title: string;
  description: string;
  parentId: string;
  childId: string;
  children: string[];
  startTime: string;
  endTime: string;
  date: string;
  status: ActivityStatus;
  color: string;
  isRecurring: boolean;
  recurrence: RecurrenceData | null;
  isCompleted: boolean;
  notes: string;
  location: string;
  // Co-parent sharing fields
  isShared?: boolean;
  sharedBy?: string;
  originalParentId?: string;
  isOnline?: boolean;
}

export interface UpdateActivityData {
  title?: string;
  description?: string;
  childId?: string;
  childName?: string;
  children?: string[];
  startTime?: string;
  endTime?: string;
  date?: string;
  status?: string;
  colorCode?: string;
  color?: string;
  location?: string;
  notes?: string;
  isCompleted?: boolean;
  isRecurring?: boolean;
  recurrence?: {
    pattern: 'daily' | 'weekly' | 'monthly';
    days: string[];
    interval: number;
    endDate?: string;
  } | null;
  parentId?: string;
  // Co-parent sharing fields
  isShared?: boolean;
  sharedBy?: string;
  originalParentId?: string;
  isOnline?: boolean;
}

export interface RecurrenceData {
  pattern: 'daily' | 'weekly' | 'monthly';
  frequency?: 'daily' | 'weekly' | 'monthly';
  interval: number;
  endDate?: string;
  daysOfWeek?: number[];
  dayOfMonth?: number;
  days: string[];
}

export type ActivityStatus = 'pending' | 'completed' | 'cancelled'; 