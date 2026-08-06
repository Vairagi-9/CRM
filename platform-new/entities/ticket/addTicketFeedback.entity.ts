const addTicketFeedbackEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.numberValidator([
    {
      name: 'rating',
      mandatory: true,
      min: 1,
      max: 5,
      message: 'rating must be an integer between 1 and 5',
    },
  ], validations);

  ExpressValidator.stringValidator([
    {
      name: 'description',
      nullable: true,
      maxLength: 5000,
      message: 'description must be at most 5000 characters',
      isHTML: true,
    },
  ], validations);

  return validations;
};

export default addTicketFeedbackEntity;

