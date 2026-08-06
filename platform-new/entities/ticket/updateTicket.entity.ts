import { TicketStatus, TicketPriority, Department } from '../../enums/ticket.enum';

const TICKET_STATUSES = Object.values(TicketStatus);
const TICKET_PRIORITIES = Object.values(TicketPriority);
const DEPARTMENTS = Object.values(Department);

const updateTicketEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator([
    { name: 'title', nullable: true, minLength: 3, maxLength: 255, message: 'Title must be between 3 and 255 characters', isHTML: true },
    { name: 'description', nullable: true, maxLength: 5000, message: 'Description cannot exceed 5000 characters', isHTML: true },
    { name: 'status_reason', nullable: true, maxLength: 1000, message: 'Status reason cannot exceed 1000 characters', isHTML: true },
  ], validations);

  ExpressValidator.uuidValidator([
    { name: 'assigned_to', nullable: true, message: 'Invalid assigned user ID format' },
    { name: 'project_id', nullable: true, message: 'Invalid project ID format' },
  ], validations);

  ExpressValidator.dateValidator([
    { name: 'due_date', nullable: true, message: 'Invalid due date format' },
  ], validations);

  ExpressValidator.arrayValidator([
    {
      name: 'attachments',
      nullable: true,
      message: 'Attachments must be an array of strings',
      customValidators: [
        (value: string[]) => {
          if (Array.isArray(value) && value.some((item) => typeof item !== 'string')) {
            throw new Error('Attachments must be an array of strings');
          }
          return true;
        },
      ],
    },
  ], validations);

  ExpressValidator.fieldExistsValidator([
    {
      name: 'status',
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
      nullable: true,
      message: 'Invalid department value',
      customValidators: [
        (value: string) => {
          if (value && !DEPARTMENTS.includes(value as any)) throw new Error('Invalid department value');
          return true;
        },
      ],
    },
  ], validations);

  return validations;
};

export default updateTicketEntity;
