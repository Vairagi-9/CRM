const toggleUserEmailSentEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  ExpressValidator.uuidValidator([
    { name: 'id', param: true, mandatory: true, message: 'Invalid user ID format' },
  ], validations);
  ExpressValidator.booleanValidator([
    { name: 'emailSent', mandatory: true, message: 'emailSent must be a boolean' },
  ], validations);
  return validations;
};

export default toggleUserEmailSentEntity;
