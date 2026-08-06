const bulkDeleteTestingDevicesEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.arrayValidator(
    [
      {
        name: 'testingDeviceIds',
        mandatory: true,
        minLength: 1,
        message: 'testingDeviceIds must be a non-empty array',
      },
    ],
    validations,
  );

  return validations;
};

export default bulkDeleteTestingDevicesEntity;

