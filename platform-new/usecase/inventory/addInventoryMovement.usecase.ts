const POSITIVE_MOVEMENTS = new Set(['PURCHASE', 'IN_STOCK']);
const NEGATIVE_MOVEMENTS = new Set<string>();
const HISTORY_ONLY_MOVEMENTS = new Set(['REPAIR_OUT', 'REPAIR_IN']);

const toNumber = (value: unknown): number => {
  const num = Number(value ?? 0);
  return Number.isFinite(num) ? num : 0;
};

const normalizeSerialNumbers = (value: unknown): string[] => {
  if (value === undefined || value === null || value === '') return [];
  if (Array.isArray(value)) {
    return value
      .map((item) => String(item ?? '').trim())
      .filter((item) => item.length > 0);
  }
  return [String(value).trim()].filter((item) => item.length > 0);
};

const normalizeReferenceType = (value: unknown): string =>
  String(value ?? '').trim().toUpperCase();

const getProjectOrderedSerials = async (
  inventoryModel: any,
  projectId: string,
  inventoryId: string,
) => {
  const serials = new Set<string>();
  let page = 1;
  let total = 0;

  do {
    const result = await inventoryModel.listByProject(projectId, {
      inventory_id: inventoryId,
      page,
      limit: 100,
    });

    for (const item of result?.items ?? []) {
      const serialNumber = String(item?.serial_number ?? '').trim();
      if (serialNumber) serials.add(serialNumber);
    }

    total = Number(result?.pagination?.total ?? 0);
    page += 1;
  } while (serials.size < total && (page - 1) * 100 < total);

  return serials;
};

const resolveDelta = async ({
  movementType,
  quantity,
  serialNumbers,
  referenceType,
  referenceId,
  inventoryId,
  inventoryModel,
}: {
  movementType: string;
  quantity: number;
  serialNumbers: string[];
  referenceType: string;
  referenceId?: string;
  inventoryId: string;
  inventoryModel: any;
}): Promise<number> => {
  if (NEGATIVE_MOVEMENTS.has(movementType)) return -Math.abs(quantity);
  if (POSITIVE_MOVEMENTS.has(movementType)) return Math.abs(quantity);

  if (movementType === 'REPAIR_OUT') {
    if (
      referenceType === 'PROJECT' &&
      referenceId &&
      serialNumbers.length > 0
    ) {
      const projectOrderedSerials = await getProjectOrderedSerials(
        inventoryModel,
        referenceId,
        inventoryId,
      );
      const replacementCount = serialNumbers.filter(
        (serialNumber) => !projectOrderedSerials.has(serialNumber),
      ).length;
      return replacementCount > 0 ? -replacementCount : 0;
    }

    return 0;
  }

  if (HISTORY_ONLY_MOVEMENTS.has(movementType)) return 0;
  return 0;
};

const addInventoryMovementUsecase = ({ inventoryMovementsModel, inventoryModel, NotFoundError, ValidationError, logger }: any) => {
  return async (data: any, userId?: string) => {
    logger.info('Adding inventory movement', { inventory_id: data?.inventory_id, movement_type: data?.movement_type, userId });

    const inventory = await inventoryModel.findById(data.inventory_id);
    if (!inventory) throw new NotFoundError('Inventory item');

    const rawQuantity = toNumber(data.quantity);
    if (!rawQuantity || !Number.isFinite(rawQuantity)) {
      throw new ValidationError('Quantity must be a non-zero number');
    }

    const movementType = String(data.movement_type || '').trim().toUpperCase();
    const serialNumbers = normalizeSerialNumbers(data.serial_number);
    const quantityFromSerials = serialNumbers.length;
    const effectiveQuantity = quantityFromSerials > 0 ? quantityFromSerials : rawQuantity;

    if (!effectiveQuantity || !Number.isFinite(effectiveQuantity)) {
      throw new ValidationError('Quantity must be a non-zero number');
    }

    if (quantityFromSerials > 0 && Number(rawQuantity) && Number(rawQuantity) !== quantityFromSerials) {
      throw new ValidationError('Quantity must match serial numbers count');
    }

    if (quantityFromSerials > 0 && !Number.isInteger(quantityFromSerials)) {
      throw new ValidationError('Serial numbers count must be a whole number');
    }

    const delta = await resolveDelta({
      movementType,
      quantity: effectiveQuantity,
      serialNumbers,
      referenceType: normalizeReferenceType(data.reference_type),
      referenceId: data.reference_id,
      inventoryId: inventory.id,
      inventoryModel,
    });

    const nextStock = Number(inventory.stock ?? 0) + delta;
    if (nextStock < 0) {
      throw new ValidationError('Inventory stock cannot go below zero');
    }

    await inventoryModel.updateById(inventory.id, {
      stock: Number(nextStock.toFixed(2)),
      updated_by: userId ?? data?.created_by,
    });

    if (quantityFromSerials > 0) {
      const created = [];
      for (const serialNumber of serialNumbers) {
        // One movement per serial number for tracking
        const movement = await inventoryMovementsModel.create({
          ...data,
          movement_type: movementType,
          quantity: 1,
          serial_number: serialNumber,
          created_by: userId ?? data?.created_by,
        });
        created.push(movement);
      }
      return created;
    }

    return inventoryMovementsModel.create({
      ...data,
      movement_type: movementType,
      quantity: Math.abs(rawQuantity),
      created_by: userId ?? data?.created_by,
    });
  };
};

export default addInventoryMovementUsecase;
