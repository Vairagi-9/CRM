const ALLOWED_SORT_FIELDS = [
  'created_at',
  'updated_at',
  'type_name',
  'is_active',
];

const inventoryTypeFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      { name: 'search', query: true, nullable: true, maxLength: 100, message: 'Search query too long' },
      { name: 'created_by', query: true, nullable: true, maxLength: 255, message: 'Created by too long' },
      { name: 'updated_by', query: true, nullable: true, maxLength: 255, message: 'Updated by too long' },
      { name: 'created_from', query: true, nullable: true, maxLength: 50, message: 'created_from too long' },
      { name: 'created_to', query: true, nullable: true, maxLength: 50, message: 'created_to too long' },
      { name: 'updated_from', query: true, nullable: true, maxLength: 50, message: 'updated_from too long' },
      { name: 'updated_to', query: true, nullable: true, maxLength: 50, message: 'updated_to too long' },
      {
        name: 'sortBy',
        query: true,
        nullable: true,
        message: 'Invalid sort field',
        customValidators: [
          (value: string) => {
            if (value && !ALLOWED_SORT_FIELDS.includes(value)) {
              throw new Error('Invalid sort field');
            }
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
            if (value && !['asc', 'desc'].includes(value)) {
              throw new Error('Sort order must be asc or desc');
            }
            return true;
          },
        ],
      },
    ],
    validations,
  );

  ExpressValidator.numberValidator(
    [
      { name: 'page', query: true, nullable: true, min: 1, message: 'Page must be a positive integer' },
      { name: 'limit', query: true, nullable: true, min: 1, max: 100, message: 'Limit must be between 1 and 100' },
    ],
    validations,
  );

  ExpressValidator.booleanValidator(
    [
      { name: 'is_active', query: true, nullable: true, message: 'is_active must be a boolean' },
    ],
    validations,
  );

  return validations;
};

export default inventoryTypeFiltersEntity;
