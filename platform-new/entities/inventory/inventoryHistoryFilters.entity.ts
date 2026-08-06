const ALLOWED_SORT_FIELDS = [
  'order_date',
  'created_at',
  'project_name',
  'quantity',
  'unit_price',
  'total_price',
  'po_number',
];

const inventoryHistoryFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      { name: 'project_id', query: true, nullable: true, message: 'Invalid project ID format' },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      { name: 'search', query: true, nullable: true, maxLength: 100, message: 'Search query too long' },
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

  return validations;
};

export default inventoryHistoryFiltersEntity;
