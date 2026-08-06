import { MOVEMENT_TYPES, REFERENCE_TYPES, MOVEMENT_STATUS } from './inventoryConstants';

const ALLOWED_SORT_FIELDS = [
  'created_at',
  'quantity',
  'movement_type',
  'status',
];

const inventoryMovementFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      { name: 'inventory_id', query: true, nullable: true, message: 'Invalid inventory ID format' },
      { name: 'reference_id', query: true, nullable: true, message: 'Invalid reference ID format' },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      { name: 'serial_number', query: true, nullable: true, maxLength: 255, message: 'Serial number too long' },
      { name: 'created_by', query: true, nullable: true, maxLength: 255, message: 'Created by too long' },
      { name: 'created_from', query: true, nullable: true, maxLength: 50, message: 'created_from too long' },
      { name: 'created_to', query: true, nullable: true, maxLength: 50, message: 'created_to too long' },
      {
        name: 'movement_type',
        query: true,
        nullable: true,
        message: 'Invalid movement type',
        customValidators: [
          (value: string) => {
            if (!value) return true;
            if (!MOVEMENT_TYPES.includes(String(value || '').trim().toUpperCase())) {
              throw new Error('Invalid movement type');
            }
            return true;
          },
        ],
      },
      {
        name: 'reference_type',
        query: true,
        nullable: true,
        message: 'Invalid reference type',
        customValidators: [
          (value: string) => {
            if (!value) return true;
            if (!REFERENCE_TYPES.includes(String(value || '').trim().toUpperCase())) {
              throw new Error('Invalid reference type');
            }
            return true;
          },
        ],
      },
      {
        name: 'status',
        query: true,
        nullable: true,
        message: 'Invalid status',
        customValidators: [
          (value: string) => {
            if (!value) return true;
            if (!MOVEMENT_STATUS.includes(String(value || '').trim().toUpperCase())) {
              throw new Error('Invalid status');
            }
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
      { name: 'limit', query: true, nullable: true, min: 1, max: 200, message: 'Limit must be between 1 and 200' },
    ],
    validations,
  );

  return validations;
};

export default inventoryMovementFiltersEntity;
