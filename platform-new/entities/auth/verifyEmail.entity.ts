const verifyEmailEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  ExpressValidator.stringValidator([
    { name: 'token', param: true, mandatory: true, minLength: 32, maxLength: 64, message: 'Invalid token format' },
  ], validations);
  return validations;
};

export default verifyEmailEntity;
