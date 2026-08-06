import { body, query } from 'express-validator';

const deleteActivityEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator([
    { 
      name: 'activityId',
      nullable: true,
      message: 'Invalid activity ID format'
    },
  ], validations);

  ExpressValidator.arrayValidator([
    {
      name: 'activityIds',
      nullable: true,
      minLength: 1,
      maxLength: 100,
      message: 'Activity IDs array must contain 1-100 items',
    },
  ], validations);

  validations.push(
    body('activityIds.*')
      .optional()
      .isUUID()
      .withMessage('Each activity ID must be a valid UUID')
  );

  validations.push(
    body().custom((value) => {
      const hasSingle = !!value?.activityId;
      const hasBulk = Array.isArray(value?.activityIds) && value.activityIds.length > 0;

      if (!hasSingle && !hasBulk) {
        throw new Error('Either activityId or activityIds is required');
      }

      if (hasSingle && hasBulk) {
        throw new Error('Provide either activityId or activityIds, not both');
      }

      return true;
    })
  );

  validations.push(
    query('force')
      .optional()
      .isBoolean()
      .withMessage('Force flag must be a boolean')
  );

  validations.push(
    body('force')
      .optional()
      .isBoolean()
      .withMessage('Force flag must be a boolean')
  );

  return validations;
};

export default deleteActivityEntity;
