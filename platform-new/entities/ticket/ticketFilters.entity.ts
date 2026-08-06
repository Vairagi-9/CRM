import { TicketStatus, TicketPriority, Department } from '../../enums/ticket.enum';

const TICKET_STATUSES = Object.values(TicketStatus);
const TICKET_PRIORITIES = Object.values(TicketPriority);
const DEPARTMENTS = Object.values(Department);
const ALLOWED_SORT_FIELDS = ['created_at', 'updated_at', 'due_date', 'title', 'status', 'priority', 'department'];

const ticketFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator([
    { name: 'project_id', query: true, nullable: true, message: 'Invalid project ID format' },
    { name: 'assigned_to', query: true, nullable: true, message: 'Invalid user ID format' },
    { name: 'created_by', query: true, nullable: true, message: 'Invalid user ID format' },
    { name: 'updated_by', query: true, nullable: true, message: 'Invalid user ID format' },
  ], validations);

  ExpressValidator.dateValidator([
    { name: 'due_date', query: true, nullable: true, message: 'Invalid due date format' },
    { name: 'created_from', query: true, nullable: true, message: 'Invalid created_from date format' },
    { name: 'created_to', query: true, nullable: true, message: 'Invalid created_to date format' },
    { name: 'updated_at', query: true, nullable: true, message: 'Invalid updated_at date format' },
    { name: 'updated_from', query: true, nullable: true, message: 'Invalid updated_from date format' },
    { name: 'updated_to', query: true, nullable: true, message: 'Invalid updated_to date format' },
    { name: 'due_from', query: true, nullable: true, message: 'Invalid due_from date format' },
    { name: 'due_to', query: true, nullable: true, message: 'Invalid due_to date format' },
    { name: 'start_date', query: true, nullable: true, message: 'Invalid start_date format' },
    { name: 'end_date', query: true, nullable: true, message: 'Invalid end_date format' },
    { name: 'startDate', query: true, nullable: true, message: 'Invalid startDate format' },
    { name: 'endDate', query: true, nullable: true, message: 'Invalid endDate format' },
  ], validations);

  ExpressValidator.stringValidator([
    { name: 'title', query: true, nullable: true, maxLength: 255, message: 'Title is too long' },
    { name: 'ticketTitle', query: true, nullable: true, maxLength: 255, message: 'Title is too long' },
    { name: 'ticket_title', query: true, nullable: true, maxLength: 255, message: 'Title is too long' },
    { name: 'search', query: true, nullable: true, maxLength: 100, message: 'Search query too long' },
    { name: 'project_name', query: true, nullable: true, maxLength: 100, message: 'Project name is too long' },
    { name: 'projectName', query: true, nullable: true, maxLength: 100, message: 'Project name is too long' },
    { name: 'project', query: true, nullable: true, maxLength: 100, message: 'Project name is too long' },
    {
      name: 'status',
      query: true,
      nullable: true,
      message: 'Invalid status value',
      customValidators: [
        (value: string) => {
          if (value && !TICKET_STATUSES.includes(value as any)) throw new Error('Invalid status value');
          return true;
        },
      ],
    },
    {
      name: 'priority',
      query: true,
      nullable: true,
      message: 'Invalid priority value',
      customValidators: [
        (value: string) => {
          if (value && !TICKET_PRIORITIES.includes(value as any)) throw new Error('Invalid priority value');
          return true;
        },
      ],
    },
    {
      name: 'department',
      query: true,
      nullable: true,
      message: 'Invalid department value',
      customValidators: [
        (value: string) => {
          if (value && !DEPARTMENTS.includes(value as any)) throw new Error('Invalid department value');
          return true;
        },
      ],
    },
    {
      name: 'sortBy',
      query: true,
      nullable: true,
      message: 'Invalid sort field',
      customValidators: [
        (value: string) => {
          if (value && !ALLOWED_SORT_FIELDS.includes(value)) throw new Error('Invalid sort field');
          return true;
        },
      ],
    },
    {
      name: 'sortOrder',
      query: true,
      nullable: true,
      message: 'Sort order must be asc or desc',
      customValidators: [
        (value: string) => {
          if (value && !['asc', 'desc'].includes(value)) throw new Error('Sort order must be asc or desc');
          return true;
        },
      ],
    },
  ], validations);

  ExpressValidator.numberValidator([
    { name: 'page', query: true, nullable: true, min: 1, message: 'Page must be a positive integer' },
    { name: 'limit', query: true, nullable: true, min: 1, max: 100, message: 'Limit must be between 1 and 100' },
    { name: 'feedback_rating', query: true, nullable: true, min: 1, max: 5, message: 'feedback_rating must be between 1 and 5' },
  ], validations);

  ExpressValidator.booleanValidator([
    { name: 'has_feedback', query: true, nullable: true, message: 'has_feedback must be true or false' },
    { name: 'overdue', query: true, nullable: true, message: 'overdue must be true or false' },
    { name: 'unassigned', query: true, nullable: true, message: 'unassigned must be true or false' },
  ], validations);

  return validations;
};

export default ticketFiltersEntity;
