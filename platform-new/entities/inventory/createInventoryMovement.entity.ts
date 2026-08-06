import { MOVEMENT_TYPES, REFERENCE_TYPES, MOVEMENT_STATUS } from './inventoryConstants';

const UOM_VALUES = ['NOS', 'METER'];

const createInventoryMovementEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      { name: 'inventory_id', mandatory: true, message: 'Invalid inventory ID format' },
      { name: 'reference_id', nullable: true, message: 'Invalid reference ID format' },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      {
        name: 'movement_type',
        mandatory: true,
        message: 'Invalid movement type',
        customValidators: [
          (value: string) => {
            if (!MOVEMENT_TYPES.includes(String(value || '').trim().toUpperCase())) {
              throw new Error('Invalid movement type');
            }
            return true;
          },
        ],
      },
      {
        name: 'uom',
        nullable: true,
        message: 'Invalid UOM',
        customValidators: [
          (value: string) => {
            if (!value) return true;
            if (!UOM_VALUES.includes(String(value || '').trim().toUpperCase())) {
              throw new Error('Invalid UOM');
            }
            return true;
          },
        ],
      },
      {
        name: 'reference_type',
        nullable: true,
        message: 'Invalid reference type',
        customValidators: [
          (value: string) => {
            if (!value) return true;
            if (!REFERENCE_TYPES.includes(String(value || '').trim().toUpperCase())) {
              throw new Error('Invalid reference type');
            }
            return true;
          },
        ],
      },
      {
        name: 'status',
        nullable: true,
        message: 'Invalid status',
        customValidators: [
          (value: string) => {
            if (!value) return true;
            if (!MOVEMENT_STATUS.includes(String(value || '').trim().toUpperCase())) {
              throw new Error('Invalid status');
            }
            return true;
          },
        ],
      },
      { name: 'remarks', nullable: true, maxLength: 5000, message: 'Remarks too long', isHTML: true },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      {
        name: 'serial_number',
        nullable: true,
        maxLength: 255,
        message: 'Invalid serial number',
        isHTML: true,
        ifConditions: [
          (_value: unknown, { req }: any) => !Array.isArray(req?.body?.serial_number),
        ],
      },
    ],
    validations,
  );

  ExpressValidator.arrayValidator(
    [
      {
        name: 'serial_number',
        nullable: true,
        message: 'Invalid serial number',
        ifConditions: [
          (_value: unknown, { req }: any) => Array.isArray(req?.body?.serial_number),
        ],
        customValidators: [
          (value: unknown) => {
            if (!Array.isArray(value)) return true;
            if (value.length === 0) return true;
            if (!value.every((item) => typeof item === 'string' && item.trim().length > 0 && item.length <= 255)) {
              throw new Error('Invalid serial number');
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
      { name: 'quantity', mandatory: true, min: 0, lengthAfterDecimal: 2, message: 'Quantity must be a valid number' },
    ],
    validations,
  );

  return validations;
};

export default createInventoryMovementEntity;
