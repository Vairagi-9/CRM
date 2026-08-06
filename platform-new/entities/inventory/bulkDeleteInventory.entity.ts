const bulkDeleteInventoryEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  ExpressValidator.arrayValidator(
    [
      {
        name: 'inventoryIds',
        mandatory: true,
        minLength: 1,
        message: 'inventoryIds must be a non-empty array',
      },
    ],
    validations,
  );
  return validations;
};

export default bulkDeleteInventoryEntity;
