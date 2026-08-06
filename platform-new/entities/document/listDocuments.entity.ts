const listDocumentsEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      { name: 'search', query: true, nullable: true, isHTML: true, message: 'Invalid search value' },
      { name: 'file_path', query: true, nullable: true, isHTML: true, message: 'Invalid file path' },
      { name: 'file_paths', query: true, nullable: true, isHTML: true, message: 'Invalid file paths' },
      { name: 'file_type', query: true, nullable: true, isHTML: true, message: 'Invalid file type' },
      { name: 'file_name', query: true, nullable: true, isHTML: true, message: 'Invalid file name' },
      { name: 'uploaded_by', query: true, nullable: true, isHTML: true, message: 'Invalid uploaded_by value' },
      {
        name: 'sortBy',
        query: true,
        nullable: true,
        isHTML: true,
        message: 'sortBy must be uploaded_at, file_name, file_type, or file_size',
        customValidators: [
          (value: string) => !value || ['uploaded_at', 'file_name', 'file_type', 'file_size'].includes(value),
        ],
      },
      {
        name: 'sortOrder',
        query: true,
        nullable: true,
        isHTML: true,
        message: 'sortOrder must be asc or desc',
        customValidators: [
          (value: string) => !value || ['asc', 'desc'].includes(value.toLowerCase()),
        ],
      },
    ],
    validations,
  );

  ExpressValidator.uuidValidator([
    { name: 'project_id', query: true, nullable: true, message: 'Invalid project ID format' },
    { name: 'company_id', query: true, nullable: true, message: 'Invalid company ID format' },
    { name: 'order_id', query: true, nullable: true, message: 'Invalid order ID format' },
    { name: 'ticket_id', query: true, nullable: true, message: 'Invalid ticket ID format' },
    { name: 'activities_id', query: true, nullable: true, message: 'Invalid activity ID format' },
    { name: 'task_id', query: true, nullable: true, message: 'Invalid task ID format' },
  ], validations);

  ExpressValidator.dateValidator(
    [
      { name: 'uploaded_from', query: true, nullable: true, message: 'Invalid uploaded_from date format' },
      { name: 'uploaded_to', query: true, nullable: true, message: 'Invalid uploaded_to date format' },
    ],
    validations,
  );

  ExpressValidator.booleanValidator(
    [
      { name: 'is_deleted', query: true, nullable: true, message: 'is_deleted must be true or false' },
      { name: 'include_deleted', query: true, nullable: true, message: 'include_deleted must be true or false' },
      { name: 'include_system_files', query: true, nullable: true, message: 'include_system_files must be true or false' },
    ],
    validations,
  );

  ExpressValidator.numberValidator([
    { name: 'page', query: true, nullable: true, min: 1, message: 'Page must be a positive integer' },
    { name: 'limit', query: true, nullable: true, min: 1, max: 100, message: 'Limit must be between 1 and 100' },
  ], validations);
  return validations;
};

export default listDocumentsEntity;
