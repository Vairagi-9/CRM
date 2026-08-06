const bulkDeleteUsersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  ExpressValidator.arrayValidator([
    { name: 'ids', mandatory: true, minLength: 1, maxLength: 100, message: 'ids must be an array with 1-100 items', customValidators: [
      (ids: string[]) => {
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        for (const id of ids) {
          if (!uuidRegex.test(id)) {
            throw new Error(`Invalid UUID format: ${id}`);
          }
        }
        return true;
      },
    ] },
  ], validations);
  return validations;
};

export default bulkDeleteUsersEntity;
