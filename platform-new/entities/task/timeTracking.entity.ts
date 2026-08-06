const timeTrackingEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  ExpressValidator.numberValidator([
    { name: 'timeSpent', mandatory: true, min: 1, message: 'Time spent must be a positive integer' },
  ], validations);
  return validations;
};

export default timeTrackingEntity;
