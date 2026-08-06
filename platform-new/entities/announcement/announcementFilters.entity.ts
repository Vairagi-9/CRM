const ALLOWED_SORT_FIELDS = ['created_at', 'updated_at', 'starts_at', 'expires_at'];
const ALLOWED_PRIORITIES = ['low', 'normal', 'high'];

const announcementFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.numberValidator(
    [
      { name: 'page', query: true, nullable: true, min: 1, message: 'Page must be a positive integer' },
      { name: 'limit', query: true, nullable: true, min: 1, max: 100, message: 'Limit must be between 1 and 100' },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      {
        name: 'search',
        query: true,
        nullable: true,
        maxLength: 255,
        message: 'search must be at most 255 characters',
        isHTML: true,
      },
      {
        name: 'priority',
        query: true,
        nullable: true,
        message: 'priority must be low, normal, or high',
        customValidators: [
          (value: string) => {
            if (value && !ALLOWED_PRIORITIES.includes(String(value).trim().toLowerCase())) {
              throw new Error('priority must be low, normal, or high');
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
            if (value && !ALLOWED_SORT_FIELDS.includes(String(value).trim())) {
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
        message: 'sortOrder must be asc or desc',
        customValidators: [
          (value: string) => {
            if (value && !['asc', 'desc'].includes(String(value).trim().toLowerCase())) {
              throw new Error('sortOrder must be asc or desc');
            }
            return true;
          },
        ],
      },
    ],
    validations,
  );

  return validations;
};

export default announcementFiltersEntity;
