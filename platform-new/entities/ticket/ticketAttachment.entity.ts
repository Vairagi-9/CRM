const ticketAttachmentEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator([
    { name: 'id', param: true, mandatory: true, message: 'Invalid ticket ID format' },
  ], validations);

  ExpressValidator.stringValidator([
    {
      name: 'path',
      query: true,
      mandatory: true,
      minLength: 1,
      maxLength: 2000,
      message: 'Invalid attachment path',
    },
  ], validations);

  return validations;
};

export default ticketAttachmentEntity;
