const testingDeviceIdEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [{ name: 'id', params: true, message: 'Invalid testing device id' }],
    validations,
  );

  return validations;
};

export default testingDeviceIdEntity;

