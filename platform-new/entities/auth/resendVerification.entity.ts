const resendVerificationEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  ExpressValidator.emailValidator([
    { name: 'email', mandatory: true, message: 'Valid email is required' },
  ], validations);
  return validations;
};

export default resendVerificationEntity;
