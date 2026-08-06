import { body } from 'express-validator';

const bulkDeleteFileContactsEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.arrayValidator([
    {
      name: 'ids',
      mandatory: true,
      minLength: 1,
      maxLength: 100,
      message: 'File contact IDs array must contain 1-100 items',
    },
  ], validations);

  validations.push(
    body('ids.*')
      .isUUID()
      .withMessage('Each file contact ID must be a valid UUID')
  );

  return validations;
};

export default bulkDeleteFileContactsEntity;