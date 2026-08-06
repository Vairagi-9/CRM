import { body, query } from 'express-validator';

const deleteContactEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.arrayValidator([
    {
      name: 'ids',
      mandatory: true,
      minLength: 1,
      maxLength: 100,
      message: 'Contact IDs array must contain 1-100 items',
    },
  ], validations);

  validations.push(
    body('ids.*')
      .isUUID()
      .withMessage('Each contact ID must be a valid UUID')
  );

  ExpressValidator.stringValidator([
    {
      name: 'contact_type',
      nullable: true,
      message: 'Invalid contact type',
      location: 'body',
    },
  ], validations);

  validations.push(
    body('contact_type')
      .optional()
      .isIn(['organization', 'my_contact', 'orgnization'])
      .withMessage('Contact type must be organization, my_contact, or orgnization')
  );

  validations.push(
    query('contact_type')
      .optional()
      .isIn(['organization', 'my_contact', 'orgnization'])
      .withMessage('Contact type must be organization, my_contact, or orgnization')
  );

  return validations;
};

export default deleteContactEntity;