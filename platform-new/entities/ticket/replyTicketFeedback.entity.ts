const replyTicketFeedbackEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator([
    {
      name: 'message',
      mandatory: true,
      minLength: 1,
      maxLength: 5000,
      message: 'message is required and must be at most 5000 characters',
      isHTML: true,
    },
  ], validations);

  return validations;
};

export default replyTicketFeedbackEntity;

