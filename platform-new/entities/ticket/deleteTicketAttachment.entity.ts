const deleteTicketAttachmentEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator([
    {
      name: 'attachment',
      mandatory: true,
      minLength: 1,
      maxLength: 2048,
      message: 'attachment is required',
      isHTML: true,
    },
  ], validations);

  return validations;
};

export default deleteTicketAttachmentEntity;
