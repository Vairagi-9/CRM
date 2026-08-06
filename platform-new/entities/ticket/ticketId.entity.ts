const ticketIdEntity = (ExpressValidator: any) =>
  ExpressValidator.uuidValidator([
    { name: 'id', param: true, mandatory: true, message: 'Invalid ticket ID format' },
  ]);

export default ticketIdEntity;
