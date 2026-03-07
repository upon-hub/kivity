import { supabase } from '../config/supabase';
import { Task, CreateTaskData, UpdateTaskData } from '../types/task';
import { logger } from '../utils/logger';

const TASKS_TABLE = 'Task';

/**
 * Convert Supabase record to Task object
 */
const mapTask = (data: any): Task => {
  return {
    ...data,
    assignedToType: data.assignedToType || 'family',
    priority: data.priority || 'medium',
    isCompleted: data.isCompleted || false,
    createdAt: data.createdAt ? new Date(data.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: data.updatedAt ? new Date(data.updatedAt).toISOString() : new Date().toISOString()
  };
};

export const createTask = async (taskData: CreateTaskData, userId: string): Promise<Task> => {
  try {
    const taskToInsert = {
      id: crypto.randomUUID(),
      ...taskData,
      parentId: userId,
      isCompleted: false
    };

    const { data, error } = await supabase
      .from(TASKS_TABLE)
      .insert([taskToInsert])
      .select()
      .single();

    if (error) throw new Error(`Failed to create task: ${error.message}`);
    return mapTask(data);
  } catch (error) {
    logger.error('Error creating task:', error);
    throw error;
  }
};

export const getTasks = async (userId: string): Promise<Task[]> => {
  try {
    const { data, error } = await supabase
      .from(TASKS_TABLE)
      .select('*')
      .eq('parentId', userId);

    if (error) throw error;

    const tasks = (data || []).map(mapTask);

    return tasks.sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    });
  } catch (error) {
    logger.error('Error fetching tasks:', error);
    return [];
  }
};

export const getTasksByPriority = async (userId: string, priority: 'low' | 'medium' | 'high'): Promise<Task[]> => {
  try {
    const { data, error } = await supabase
      .from(TASKS_TABLE)
      .select('*')
      .eq('parentId', userId)
      .eq('priority', priority)
      .eq('isCompleted', false);

    if (error) throw error;

    const tasks = (data || []).map(mapTask);

    return tasks.sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    });
  } catch (error) {
    logger.error('Error fetching tasks by priority:', error);
    throw error;
  }
};

export const updateTask = async (taskId: string, updateData: UpdateTaskData): Promise<void> => {
  try {
    const { id, createdAt, ...cleanData } = updateData as any;
    const { error } = await supabase
      .from(TASKS_TABLE)
      .update({
        ...cleanData,
        updatedAt: new Date().toISOString()
      })
      .eq('id', taskId);

    if (error) throw error;
  } catch (error) {
    logger.error('Error updating task:', error);
    throw error;
  }
};

export const completeTask = async (taskId: string, userId: string): Promise<void> => {
  try {
    await updateTask(taskId, {
      isCompleted: true,
      completedBy: userId,
      completedAt: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error completing task:', error);
    throw error;
  }
};

export const uncompleteTask = async (taskId: string): Promise<void> => {
  try {
    await updateTask(taskId, {
      isCompleted: false,
      completedBy: null as any,
      completedAt: null as any
    });
  } catch (error) {
    logger.error('Error uncompleting task:', error);
    throw error;
  }
};

export const deleteTask = async (taskId: string): Promise<void> => {
  try {
    const { error } = await supabase.from(TASKS_TABLE).delete().eq('id', taskId);
    if (error) throw error;
  } catch (error) {
    logger.error('Error deleting task:', error);
    throw error;
  }
};

export const subscribeToTasks = (
  userId: string,
  callback: (tasks: Task[]) => void
): (() => void) => {
  const channel = supabase.channel(`tasks_${userId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: TASKS_TABLE,
      filter: `parentId=eq.${userId}`
    }, async () => {
      const tasks = await getTasks(userId);
      callback(tasks);
    })
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        getTasks(userId).then(callback).catch(e => logger.error('Initial fetch failed', e));
      }
    });

  return () => { supabase.removeChannel(channel); };
};
