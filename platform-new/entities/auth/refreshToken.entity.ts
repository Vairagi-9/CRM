const refreshTokenEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  ExpressValidator.stringValidator([
    { name: 'refreshToken', nullable: true, message: 'Refresh token must be a string', isHTML: true },
  ], validations);
  return validations;
};

export default refreshTokenEntity;
