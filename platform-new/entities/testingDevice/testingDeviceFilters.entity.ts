import { TESTING_DEVICE_STATUSES } from './testingDeviceConstants';

const ALLOWED_SORT_FIELDS = [
  'created_at',
  'updated_at',
  'type',
  'device',
  'serial_number',
  'status',
];

const testingDeviceFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      { name: 'search', query: true, nullable: true, maxLength: 100, message: 'Search query too long' },
      { name: 'project_name', query: true, nullable: true, maxLength: 255, message: 'project_name too long' },
      { name: 'epc', query: true, nullable: true, maxLength: 100, message: 'epc too long' },
      { name: 'type', query: true, nullable: true, maxLength: 255, message: 'type too long' },
      { name: 'device', query: true, nullable: true, maxLength: 255, message: 'device too long' },
      { name: 'serial_number', query: true, nullable: true, maxLength: 255, message: 'serial_number too long' },
      { name: 'created_from', query: true, nullable: true, maxLength: 50, message: 'created_from too long' },
      { name: 'created_to', query: true, nullable: true, maxLength: 50, message: 'created_to too long' },
      { name: 'updated_from', query: true, nullable: true, maxLength: 50, message: 'updated_from too long' },
      { name: 'updated_to', query: true, nullable: true, maxLength: 50, message: 'updated_to too long' },
      {
        name: 'status',
        query: true,
        nullable: true,
        message: 'Invalid status',
        customValidators: [
          (value: string) => {
            if (value && !TESTING_DEVICE_STATUSES.includes(value as any)) {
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

  ExpressValidator.uuidValidator(
    [{ name: 'project_id', query: true, nullable: true, message: 'Invalid project_id' }],
    validations,
  );

  ExpressValidator.uuidValidator(
    [{ name: 'tested_by', query: true, nullable: true, message: 'Invalid tested_by' }],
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

export default testingDeviceFiltersEntity;
