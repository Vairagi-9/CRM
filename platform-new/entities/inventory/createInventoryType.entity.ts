const isInventoryTypeItemsArray = (value: unknown): boolean => Array.isArray(value);

const createInventoryTypeEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      {
        name: 'type_name',
        mandatory: true,
        minLength: 1,
        maxLength: 255,
        message: 'Type name must be between 1 and 255 characters',
        isHTML: true,
      },
      {
        name: 'description',
        nullable: true,
        maxLength: 5000,
        message: 'Description cannot exceed 5000 characters',
        isHTML: true,
      },
    ],
    validations,
  );

  ExpressValidator.arrayValidator(
    [
      {
        name: 'items',
        mandatory: true,
        minLength: 1,
        message: 'Items must be a non-empty array',
        customValidators: [isInventoryTypeItemsArray],
      },
    ],
    validations,
  );

  ExpressValidator.booleanValidator(
    [
      { name: 'is_active', nullable: true, message: 'is_active must be a boolean' },
    ],
    validations,
  );

  return validations;
};

export default createInventoryTypeEntity;
