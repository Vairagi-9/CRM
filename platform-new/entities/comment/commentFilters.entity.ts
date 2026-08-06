const ALLOWED_ENTITY_NAMES = ['activity', 'ticket', 'announcement', 'follow_up', 'task'];
const ALLOWED_SORT_FIELDS = ['created_at', 'updated_at'];

const commentFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator([
    {
      name: 'entity_name',
      query: true,
      mandatory: true,
      message: 'entity_name must be either activity, ticket, announcement, follow_up, or task',
      customValidators: [
        (value: string) => {
          if (!ALLOWED_ENTITY_NAMES.includes(String(value).trim().toLowerCase())) {
            throw new Error('entity_name must be either activity, ticket, announcement, follow_up, or task');
          }
          return true;
        },
      ],
    },
  ], validations);

  ExpressValidator.uuidValidator([
    { name: 'entity_id', query: true, mandatory: true, message: 'Invalid entity_id format' },
  ], validations);

  ExpressValidator.numberValidator([
    { name: 'page', query: true, nullable: true, min: 1, message: 'Page must be a positive integer' },
    { name: 'limit', query: true, nullable: true, min: 1, max: 100, message: 'Limit must be between 1 and 100' },
  ], validations);

  ExpressValidator.stringValidator([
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
      message: 'Sort order must be asc or desc',
      customValidators: [
        (value: string) => {
          if (value && !['asc', 'desc'].includes(String(value).trim().toLowerCase())) {
            throw new Error('Sort order must be asc or desc');
          }
          return true;
        },
      ],
    },
  ], validations);

  return validations;
};

export default commentFiltersEntity;
