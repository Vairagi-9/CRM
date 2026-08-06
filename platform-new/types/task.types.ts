import { TaskStatus, TaskPriority } from '../enums/task.enum';

export type TaskStatusValue = typeof TaskStatus[keyof typeof TaskStatus];
export type TaskPriorityValue = typeof TaskPriority[keyof typeof TaskPriority];

export interface TaskChangeInStage {
  from: TaskStatusValue;
  to: TaskStatusValue;
  changedAt: string;
  changedBy?: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatusValue;
  priority: TaskPriorityValue;
  due_date?: Date;
  assigned_to?: string;
  contact_ids?: string[];
  project_id?: string;
  start_date?: Date;
  end_date?: Date;
  estimated_time?: number;
  total_time: number;
  completed_in?: number;
  change_in_stages: TaskChangeInStage[];
  created_by: string;
  created_at: Date;
  updated_at: Date;
  assignee_email?: string;
  assignee_name?: string;
  creator_email?: string;
  creator_name?: string;
  project_name?: string;
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  status?: TaskStatusValue;
  priority?: TaskPriorityValue;
  due_date?: Date;
  assigned_to?: string;
  contact_ids?: string[];
  project_id?: string;
  start_date?: Date;
  end_date?: Date;
  estimated_time?: number;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  status?: TaskStatusValue;
  priority?: TaskPriorityValue;
  due_date?: Date;
  assigned_to?: string;
  project_id?: string;
  start_date?: Date;
  end_date?: Date;
  estimated_time?: number;
  total_time?: number;
  change_in_stages?: TaskChangeInStage[];
}

export interface TaskFilters {
  status?: TaskStatusValue;
  priority?: TaskPriorityValue;
  project_id?: string;
  assigned_to?: string;
  created_by?: string;
  for_user_id?: string;
  due_date_from?: Date;
  due_date_to?: Date;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface TaskStatistics {
  total: number;
  byStatus: Record<TaskStatusValue, number>;
  byPriority: Record<TaskPriorityValue, number>;
  overdue: number;
  completedToday: number;
  averageCompletionTime?: number;
}

export interface BulkTaskUpdateInput {
  taskIds: string[];
  status?: TaskStatusValue;
  priority?: TaskPriorityValue;
  assigned_to?: string;
  project_id?: string;
  due_date?: Date;
}

export interface TimeTrackingInput {
  taskId: string;
  timeSpent: number;
  description?: string;
  activity_type?: 'work' | 'break' | 'meeting' | 'review' | 'other';
  billable?: boolean;
}

export interface BulkDeleteResult {
  deleted: number;
  deletedIds: string[];
  failed: { id: string; reason: string }[];
}

export interface TaskHistory {
  taskId: string;
  title: string;
  currentStatus: TaskStatusValue;
  history: TaskChangeInStage[];
}
