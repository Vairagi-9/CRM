export const TaskStatus = {
  TODO: 'todo',
  IN_PROGRESS: 'inprogress',
  PAUSE: 'pause',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
} as const;

export const TaskPriority = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  URGENT: 'urgent',
} as const;
