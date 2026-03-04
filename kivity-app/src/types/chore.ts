export interface Chore {
  id?: string;
  title: string;
  description?: string;
  childId?: string; // Optional - can be assigned to specific child or family-wide
  children?: string[]; // Multi-child support
  frequency: 'daily' | 'weekly' | 'monthly' | 'one-time';
  dayOfWeek?: string[]; // For weekly chores: ['monday', 'wednesday', 'friday']
  dueDate?: string; // For one-time chores
  points?: number; // Reward points (optional)
  isCompleted: boolean;
  completedBy?: string; // User ID who completed it
  completedAt?: string;
  parentId: string;
  createdAt: string;
  updatedAt: string;
  colorCode?: string;
}

export interface CreateChoreData extends Omit<Chore, 'id' | 'parentId' | 'createdAt' | 'updatedAt' | 'isCompleted'> {
  isCompleted?: boolean;
}

export interface UpdateChoreData extends Partial<Omit<Chore, 'id' | 'parentId' | 'createdAt' | 'completedBy' | 'completedAt'>> {
  completedBy?: string | null;
  completedAt?: string | null;
}
