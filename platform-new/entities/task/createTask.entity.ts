import { TaskStatus, TaskPriority } from '../../enums/task.enum';

const TASK_STATUSES = Object.values(TaskStatus);
const TASK_PRIORITIES = Object.values(TaskPriority);
const isUuidArray = (value: unknown) =>
  Array.isArray(value) &&
  value.every(
    (item) =>
      typeof item === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(item),
  );

const createTaskEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  ExpressValidator.stringValidator([
    { name: 'title', mandatory: true, minLength: 3, maxLength: 255, message: 'Title must be between 3 and 255 characters', isHTML: true },
    { name: 'description', nullable: true, maxLength: 5000, message: 'Description cannot exceed 5000 characters', isHTML: true },
  ], validations);
  ExpressValidator.uuidValidator([
    { name: 'assigned_to', nullable: true, message: 'Invalid assigned user ID format' },
    { name: 'project_id', nullable: true, message: 'Invalid project ID format' },
  ], validations);
  ExpressValidator.dateValidator([
    { name: 'due_date', nullable: true, message: 'Invalid due date format' },
    { name: 'start_date', nullable: true, message: 'Invalid start date format' },
    { name: 'end_date', nullable: true, message: 'Invalid end date format', customValidators: [
      (value: string, { req }: any) => {
        if (req.body.start_date && new Date(value) < new Date(req.body.start_date)) throw new Error('End date cannot be before start date');
        return true;
      },
    ]},
  ], validations);
  ExpressValidator.numberValidator([
    { name: 'estimated_time', nullable: true, min: 0, message: 'Estimated time must be a positive integer', customValidators: [
      (value: number, { req }: any) => {
        if (req.body.start_date && req.body.end_date) {
          const durationHours = (new Date(req.body.end_date).getTime() - new Date(req.body.start_date).getTime()) / 3_600_000;
          if (durationHours >= 0 && Number(value) > durationHours) {
            throw new Error('Estimated time cannot exceed the time between start and end date.');
          }
        }
        return true;
      },
    ] },
  ], validations);
  ExpressValidator.arrayValidator([
    {
      name: 'contact_ids',
      nullable: true,
      message: 'contact_ids must be an array of valid UUIDs',
      customValidators: [
        (value: unknown) => value == null || isUuidArray(value),
      ],
    },
    {
      name: 'files',
      nullable: true,
      message: 'Files must be an array of file paths',
      customValidators: [
        (value: string[]) => {
          if (Array.isArray(value) && value.some((item) => typeof item !== 'string' || !item.trim())) {
            throw new Error('Files must be an array of file paths');
          }
          return true;
        },
      ],
    },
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

export default createTaskEntity;
