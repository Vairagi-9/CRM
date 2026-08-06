import { CATEGORY_VALUES, isValidInventoryImage } from './inventoryConstants';

const createInventoryEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      {
        name: 'name',
        mandatory: true,
        minLength: 1,
        maxLength: 255,
        message: 'Name must be between 1 and 255 characters',
        isHTML: true,
      },
      {
        name: 'category',
        nullable: true,
        maxLength: 150,
        message: 'Category cannot exceed 150 characters',
        isHTML: true,
        customValidators: [
          (value: string) => {
            if (!value) return true;
            const normalized = value.trim().toUpperCase();
            if (!CATEGORY_VALUES.includes(normalized)) {
              throw new Error('Invalid category');
            }
            return true;
          },
        ],
      },
      {
        name: 'company_name',
        nullable: true,
        maxLength: 255,
        message: 'Company name cannot exceed 255 characters',
        isHTML: true,
      },
      {
        name: 'seller_name',
        nullable: true,
        maxLength: 255,
        message: 'Seller name cannot exceed 255 characters',
        isHTML: true,
      },
      {
        name: 'model_number',
        nullable: true,
        maxLength: 150,
        message: 'Model number cannot exceed 150 characters',
        isHTML: true,
      },
      {
        name: 'description',
        nullable: true,
        maxLength: 5000,
        message: 'Description cannot exceed 5000 characters',
        isHTML: true,
      },
      {
        name: 'image',
        nullable: true,
        maxLength: 10_000_000,
        message: 'Image must be a valid URL or base64 image',
        isHTML: true,
        customValidators: [isValidInventoryImage],
      },
      {
        name: 'uom',
        nullable: true,
        maxLength: 20,
        message: 'UOM must be one of NOS or METER',
        isHTML: true,
        customValidators: [
          (value: string) => {
            if (!value) return true;
            const normalized = value.trim().toUpperCase();
            if (!['NOS', 'METER'].includes(normalized)) {
              throw new Error('Invalid UOM');
            }
            return true;
          },
        ],
      },
    ],
    validations,
  );
 
  ExpressValidator.floatValidator(
    [
      {
        name: 'stock',
        nullable: true,
        min: 0,
        lengthAfterDecimal: 2,
        message: 'Stock must be a non-negative number with up to 2 decimals',
      },
    ],
    validations,
  );
 
  ExpressValidator.floatValidator(
    [
      {
        name: 'price',
        nullable: true,
        min: 0,
        lengthAfterDecimal: 2,
        message: 'Price must be a non-negative number with up to 2 decimals',
      },
    ],
    validations,
  );
 
  ExpressValidator.booleanValidator(
    [
      { name: 'is_serialized', nullable: true, message: 'is_serialized must be a boolean' },
      { name: 'is_active', nullable: true, message: 'is_active must be a boolean' },
    ],
    validations,
  );
 
  return validations;
};
 
export default createInventoryEntity;
 