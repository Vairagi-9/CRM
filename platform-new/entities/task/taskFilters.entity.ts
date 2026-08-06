import { TaskStatus, TaskPriority } from '../../enums/task.enum';

const TASK_STATUSES = Object.values(TaskStatus);
const TASK_PRIORITIES = Object.values(TaskPriority);
const ALLOWED_SORT_FIELDS = ['created_at', 'updated_at', 'due_date', 'title', 'status', 'priority'];

const taskFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  ExpressValidator.uuidValidator([
    { name: 'project_id', query: true, nullable: true, message: 'Invalid project ID format' },
    { name: 'assigned_to', query: true, nullable: true, message: 'Invalid user ID format' },
    { name: 'created_by', query: true, nullable: true, message: 'Invalid creator ID format' },
  ], validations);
  ExpressValidator.dateValidator([
    { name: 'due_date_from', query: true, nullable: true, message: 'Invalid from date format' },
    { name: 'due_date_to', query: true, nullable: true, message: 'Invalid to date format' },
    { name: 'start_date_from', query: true, nullable: true, message: 'Invalid start from date format' },
    { name: 'start_date_to', query: true, nullable: true, message: 'Invalid start to date format' },
    { name: 'end_date_from', query: true, nullable: true, message: 'Invalid end from date format' },
    { name: 'end_date_to', query: true, nullable: true, message: 'Invalid end to date format' },
    { name: 'created_at_from', query: true, nullable: true, message: 'Invalid created from date format' },
    { name: 'created_at_to', query: true, nullable: true, message: 'Invalid created to date format' },
    { name: 'updated_at_from', query: true, nullable: true, message: 'Invalid updated from date format' },
    { name: 'updated_at_to', query: true, nullable: true, message: 'Invalid updated to date format' },
  ], validations);
  ExpressValidator.stringValidator([
    { name: 'search', query: true, nullable: true, maxLength: 100, message: 'Search query too long' },
    { name: 'project_query', query: true, nullable: true, maxLength: 100, message: 'Project filter is too long' },
    { name: 'assigned_to_query', query: true, nullable: true, maxLength: 100, message: 'Assigned to filter is too long' },
    { name: 'created_by_query', query: true, nullable: true, maxLength: 100, message: 'Created by filter is too long' },
  ], validations);
  ExpressValidator.numberValidator([
    { name: 'page', query: true, nullable: true, min: 1, message: 'Page must be a positive integer' },
    { name: 'limit', query: true, nullable: true, min: 1, max: 100, message: 'Limit must be between 1 and 100' },
  ], validations);
  ExpressValidator.fieldExistsValidator([
    { name: 'status', query: true, nullable: true, message: 'Invalid status value', customValidators: [
      (value: string) => { if (value && !TASK_STATUSES.includes(value as any)) throw new Error('Invalid status value'); return true; },
    ]},
    { name: 'priority', query: true, nullable: true, message: 'Invalid priority value', customValidators: [
      (value: string) => { if (value && !TASK_PRIORITIES.includes(value as any)) throw new Error('Invalid priority value'); return true; },
    ]},
    { name: 'sortBy', query: true, nullable: true, message: 'Invalid sort field', customValidators: [
      (value: string) => { if (value && !ALLOWED_SORT_FIELDS.includes(value)) throw new Error('Invalid sort field'); return true; },
    ]},
    { name: 'sortOrder', query: true, nullable: true, message: 'Sort order must be asc or desc', customValidators: [
      (value: string) => { if (value && !['asc', 'desc'].includes(value)) throw new Error('Sort order must be asc or desc'); return true; },
    ]},
    { name: 'search', query: true, nullable: true, message: 'Search query too long', customValidators: [
    (value: string) => {
      if (value && value.length > 100) throw new Error('Search query too long');
      return true;
    },
  ]},
  ], validations);
  return validations;
};

export default taskFiltersEntity;
