const toIsoString = (value: unknown) => {
  if (!value) return undefined;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'string') return value;
  return undefined;
};

const serializeStageChanges = (value: unknown) => {
  if (!Array.isArray(value)) return [];

  return value.map((entry: any) => ({
    from: entry?.from ?? null,
    to: entry?.to ?? null,
    changedAt: toIsoString(entry?.changedAt) ?? null,
    changedBy: entry?.changedBy ?? null,
  }));
};

export const serializeTaskListItem = (task: Record<string, any>) => ({
  id: task.id,
  title: task.title,
  description: task.description ?? null,
  status: task.status,
  priority: task.priority,
  assigned_to: task.assigned_to ?? null,
  project_id: task.project_id ?? null,
  due_date: toIsoString(task.due_date) ?? null,
  estimated_time: task.estimated_time ?? null,
  completed_in: task.completed_in ?? null,
  assignee_name: task.assignee_name ?? null,
  assignee_email: task.assignee_email ?? null,
  assignee_avatar_url: task.assignee_avatar_url ?? null,
  created_by: task.created_by ?? null,
  creator_name: task.creator_name ?? null,
  creator_email: task.creator_email ?? null,
  project_name: task.project_name ?? null,
  files: Array.isArray(task.files) ? task.files : [],
  created_at: toIsoString(task.created_at) ?? null,
  updated_at: toIsoString(task.updated_at) ?? null,
});

export const serializeTaskDetail = (task: Record<string, any>) => ({
  id: task.id,
  title: task.title,
  description: task.description ?? null,
  status: task.status,
  priority: task.priority,
  assigned_to: task.assigned_to ?? null,
  contact_ids: Array.isArray(task.contact_ids) ? task.contact_ids : null,
  project_id: task.project_id ?? null,
  due_date: toIsoString(task.due_date) ?? null,
  start_date: toIsoString(task.start_date) ?? null,
  end_date: toIsoString(task.end_date) ?? null,
  estimated_time: task.estimated_time ?? null,
  total_time: task.total_time ?? null,
  completed_in: task.completed_in ?? null,
  change_in_stages: serializeStageChanges(task.change_in_stages),
  files: Array.isArray(task.files) ? task.files : [],
  assignee_name: task.assignee_name ?? null,
  assignee_email: task.assignee_email ?? null,
  assignee_avatar_url: task.assignee_avatar_url ?? null,
  created_by: task.created_by ?? null,
  creator_name: task.creator_name ?? null,
  creator_email: task.creator_email ?? null,
  project_name: task.project_name ?? null,
  created_at: toIsoString(task.created_at) ?? null,
  updated_at: toIsoString(task.updated_at) ?? null,
});
