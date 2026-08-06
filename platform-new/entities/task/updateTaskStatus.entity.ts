import { TaskStatus } from '../../enums/task.enum';

const TASK_STATUSES = Object.values(TaskStatus);

const updateTaskStatusEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  ExpressValidator.fieldExistsValidator([
    { name: 'status', mandatory: true, message: 'Status is required', customValidators: [
      (value: string) => {
        if (!TASK_STATUSES.includes(value as any)) throw new Error('Invalid status value');
        return true;
      },
    ]},
  ], validations);
  ExpressValidator.stringValidator([
    { name: 'reopen_reason', mandatory: false, nullable: true, message: 'Reopen reason must be a string' }
  ], validations);
  return validations;
};

export default updateTaskStatusEntity;
