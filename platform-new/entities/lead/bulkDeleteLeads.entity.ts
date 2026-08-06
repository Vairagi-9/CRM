import { body } from 'express-validator';

const bulkDeleteLeadsEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.arrayValidator([
    {
      name: 'ids',
      mandatory: true,
      minLength: 1,
      maxLength: 100,
      message: 'Lead IDs array must contain 1-100 items',
    },
  ], validations);

  validations.push(
    body('ids.*')
      .isUUID()
      .withMessage('Each lead ID must be a valid UUID')
  );

  return validations;
};

export default bulkDeleteLeadsEntity;