import { body } from 'express-validator';

const completeUploadEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator([
    { name: 'file_name', mandatory: true, minLength: 1, maxLength: 512, message: 'File name is required', isHTML: true },
    { name: 'file_type', nullable: true, maxLength: 255, message: 'File type is invalid', isHTML: true },
    { name: 'file_key', mandatory: true, minLength: 1, maxLength: 1024, message: 'File key is required', isHTML: true },
  ], validations);

  ExpressValidator.numberValidator([
    { name: 'file_size', nullable: true, min: 0, message: 'File size must be a positive integer' },
  ], validations);

  ExpressValidator.uuidValidator([
    { name: 'project_id', nullable: true, message: 'Invalid project ID format' },
    { name: 'company_id', nullable: true, message: 'Invalid company ID format' },
    { name: 'order_id', nullable: true, message: 'Invalid order ID format' },
    { name: 'ticket_id', nullable: true, message: 'Invalid ticket ID format' },
    { name: 'activities_id', nullable: true, message: 'Invalid activity ID format' },
    { name: 'task_id', nullable: true, message: 'Invalid task ID format' },
  ], validations);

  ExpressValidator.uuidValidator([
    { name: 'follow_up_id', nullable: true, message: 'Invalid follow up ID format' },
  ], validations);

  validations.push(
    body('usage')
      .optional()
      .isIn([
        'default',
        'comment_audio',
        'comment_file',
        'avatar',
        'announcement_file',
        'project_file',
        'project_certificate',
        'expense_receipt',
        'expense_contact_file',
        'follow_up_file',
      ])
      .withMessage(
        'usage must be one of: default, comment_audio, comment_file, avatar, announcement_file, project_file, project_certificate, expense_receipt, expense_contact_file, follow_up_file',
      )
  );

  return validations;
};

export default completeUploadEntity;
