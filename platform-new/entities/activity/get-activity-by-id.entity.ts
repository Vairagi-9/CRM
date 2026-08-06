const getActivityByIdEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  // Activity ID param validation
  ExpressValidator.uuidValidator([
    { name: 'activityId', mandatory: true, message: 'Invalid activity ID format', location: 'params',param: true },
  ], validations);

  return validations;
};

export default getActivityByIdEntity;
