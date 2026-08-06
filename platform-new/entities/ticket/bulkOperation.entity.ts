const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const bulkOperationEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.arrayValidator([
    {
      name: 'ticketIds',
      mandatory: true,
      minLength: 1,
      message: 'ticketIds must be a non-empty array of UUIDs',
      customValidators: [
        (ids: string[]) => {
          if (!Array.isArray(ids) || !ids.length) throw new Error('ticketIds is required');
          const invalid = ids.filter((id) => !UUID_REGEX.test(id));
          if (invalid.length) throw new Error('ticketIds must contain valid UUIDs only');
          return true;
        },
      ],
    },
  ], validations);

  return validations;
};

export default bulkOperationEntity;
