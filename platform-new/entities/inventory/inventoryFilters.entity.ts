const ALLOWED_SORT_FIELDS = [
  'created_at',
  'updated_at',
  'name',
  'category',
  'company_name',
  'seller_name',
  'model_number',
  'stock',
  'price',
  'uom',
  'is_serialized',
  'is_active',
];

const inventoryFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      { name: 'search', query: true, nullable: true, maxLength: 100, message: 'Search query too long' },
      { name: 'category', query: true, nullable: true, maxLength: 150, message: 'Category too long' },
      { name: 'company_name', query: true, nullable: true, maxLength: 255, message: 'Company name too long' },
      { name: 'seller_name', query: true, nullable: true, maxLength: 255, message: 'Seller name too long' },
      { name: 'model_number', query: true, nullable: true, maxLength: 150, message: 'Model number too long' },
      { name: 'uom', query: true, nullable: true, maxLength: 20, message: 'UOM too long' },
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

  ExpressValidator.floatValidator(
    [
      { name: 'min_stock', query: true, nullable: true, min: 0, lengthAfterDecimal: 2, message: 'min_stock must be a non-negative number' },
      { name: 'max_stock', query: true, nullable: true, min: 0, lengthAfterDecimal: 2, message: 'max_stock must be a non-negative number' },
      { name: 'min_price', query: true, nullable: true, min: 0, lengthAfterDecimal: 2, message: 'min_price must be a non-negative number' },
      { name: 'max_price', query: true, nullable: true, min: 0, lengthAfterDecimal: 2, message: 'max_price must be a non-negative number' },
    ],
    validations,
  );

  ExpressValidator.booleanValidator(
    [
      { name: 'is_serialized', query: true, nullable: true, message: 'is_serialized must be a boolean' },
      { name: 'is_active', query: true, nullable: true, message: 'is_active must be a boolean' },
    ],
    validations,
  );

  return validations;
};

export default inventoryFiltersEntity;
