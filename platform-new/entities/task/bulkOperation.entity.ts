import { TaskStatus, TaskPriority } from '../../enums/task.enum';

const TASK_STATUSES = Object.values(TaskStatus);
const TASK_PRIORITIES = Object.values(TaskPriority);
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const bulkOperationEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  ExpressValidator.arrayValidator([
    { name: 'taskIds', mandatory: true, minLength: 1, message: 'Task IDs must be a non-empty array', customValidators: [
      (ids: string[]) => {
        const invalid = ids.filter((id) => !UUID_REGEX.test(id));
        if (invalid.length) throw new Error(`Invalid task ID format: ${invalid.join(', ')}`);
        return true;
      },
    ]},
  ], validations);
  ExpressValidator.uuidValidator([
    { name: 'assigned_to', nullable: true, message: 'Invalid user ID format' },
    { name: 'project_id', nullable: true, message: 'Invalid project ID format' },
  ], validations);
  ExpressValidator.dateValidator([
    { name: 'due_date', nullable: true, message: 'Invalid due date format' },
  ], validations);
  ExpressValidator.fieldExistsValidator([
    { name: 'status', nullable: true, message: 'Invalid status value', customValidators: [
      (value: string) => { if (value && !TASK_STATUSES.includes(value as any)) throw new Error('Invalid status value'); return true; },
    ]},
    { name: 'priority', nullable: true, message: 'Invalid priority value', customValidators: [
      (value: string) => { if (value && !TASK_PRIORITIES.includes(value as any)) throw new Error('Invalid priority value'); return true; },
    ]},
  ], validations);
  return validations;
};

export default bulkOperationEntity;
