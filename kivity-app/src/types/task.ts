export interface Task {
  id?: string;
  title: string;
  description?: string;
  assignedTo?: string; // User ID or child ID
  assignedToType: 'parent' | 'child' | 'family';
  priority: 'low' | 'medium' | 'high';
  dueDate?: string;
  isCompleted: boolean;
  completedBy?: string;
  completedAt?: string;
  parentId: string;
  createdAt: string;
  updatedAt: string;
  category?: string; // e.g., 'shopping', 'appointments', 'school'
}

export interface CreateTaskData extends Omit<Task, 'id' | 'parentId' | 'createdAt' | 'updatedAt' | 'isCompleted'> {
  isCompleted?: boolean;
}

export interface UpdateTaskData extends Partial<Omit<Task, 'id' | 'parentId' | 'createdAt'>> {}
