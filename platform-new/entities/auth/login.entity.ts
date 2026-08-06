const loginEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  ExpressValidator.emailValidator([
    { name: 'email', mandatory: true, message: 'Valid email is required' },
  ], validations);
  ExpressValidator.stringValidator([
    { name: 'password', mandatory: true, minLength: 1, message: 'Password is required', isHTML: true },
  ], validations);
  return validations;
};

export default loginEntity;
