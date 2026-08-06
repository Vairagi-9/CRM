const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const ORDER_ITEM_MAX_QUANTITY = 200;

type NormalizedOrderItem = {
  inventory_id: string | null;
  custom_item_name: string | null;
  serial_number?: string | null;
  quantity: number;
  unit_price?: number;
};

const toMoney = (value: number) => Number(value.toFixed(2));

export const isUuid = (value?: string | null) => Boolean(value && UUID_REGEX.test(value));

export const assertStringArray = (value: unknown, field: string, ValidationError: any) => {
  if (value === undefined || value === null) return;
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new ValidationError(`${field} must be an array of strings`);
  }
};

export const normalizeTaxPercent = (value: unknown, field: string, ValidationError: any) => {
  if (value === undefined || value === null || value === "") return undefined;

  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
    throw new ValidationError(`${field} must be a number between 0 and 100`);
  }

  return toMoney(parsed);
};

export const normalizeOrderItems = (items: unknown, ValidationError: any): NormalizedOrderItem[] => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new ValidationError("items must be a non-empty array");
  }

  return items.map((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new ValidationError(`items[${index}] must be an object`);
    }

    const candidate = item as Record<string, unknown>;
    const inventoryId = typeof candidate.inventory_id === "string" && candidate.inventory_id.trim()
      ? candidate.inventory_id.trim()
      : null;
    const customItemName = typeof candidate.custom_item_name === "string" && candidate.custom_item_name.trim()
      ? candidate.custom_item_name.trim()
      : null;
    const quantity = Number(candidate.quantity);
    const serialNumber = typeof candidate.serial_number === "string" && candidate.serial_number.trim()
      ? candidate.serial_number.trim()
      : null;
    const serialNumbers = Array.isArray(candidate.serial_numbers)
      ? candidate.serial_numbers.map((value) => String(value ?? "").trim()).filter(Boolean)
      : null;
    const unitPrice = candidate.unit_price === undefined || candidate.unit_price === null || candidate.unit_price === ""
      ? undefined
      : Number(candidate.unit_price);

    if (inventoryId && customItemName) {
      throw new ValidationError(`items[${index}] cannot include both inventory_id and custom_item_name`);
    }

    if (!inventoryId && !customItemName) {
      throw new ValidationError(`items[${index}] must include either inventory_id or custom_item_name`);
    }

    if (inventoryId && !isUuid(inventoryId)) {
      throw new ValidationError(`items[${index}].inventory_id must be a valid UUID`);
    }

    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new ValidationError(`items[${index}].quantity must be a positive number`);
    }

    if (quantity > ORDER_ITEM_MAX_QUANTITY) {
      throw new ValidationError(`items[${index}].quantity must be at most ${ORDER_ITEM_MAX_QUANTITY}`);
    }

    if (customItemName) {
      if (serialNumber) {
        throw new ValidationError(`items[${index}].serial_number is not allowed for custom items`);
      }
      if (serialNumbers && serialNumbers.length) {
        throw new ValidationError(`items[${index}].serial_numbers is not allowed for custom items`);
      }
      if (!Number.isFinite(unitPrice) || Number(unitPrice) < 0) {
        throw new ValidationError(`items[${index}].unit_price must be a non-negative number for custom items`);
      }

      return {
        inventory_id: null,
        custom_item_name: customItemName,
        serial_number: null,
        quantity,
        unit_price: toMoney(Number(unitPrice)),
      };
    }

    return {
      inventory_id: inventoryId,
      custom_item_name: null,
      serial_number: serialNumber,
      serial_numbers: serialNumbers ?? undefined,
      quantity,
    };
  });
};

export const getInventoryIdsFromItems = (items: NormalizedOrderItem[]) =>
  Array.from(
    new Set(
      items
        .map((item) => item.inventory_id)
        .filter((inventoryId): inventoryId is string => typeof inventoryId === "string" && Boolean(inventoryId))
    )
  );

export const resolveItemsWithInventoryPrices = (
  items: NormalizedOrderItem[],
  inventoryRecords: Array<{ id: string; inventory: Record<string, unknown> }>,
  ValidationError: any
) => {
  const priceMap = new Map<string, number>();

  for (const record of inventoryRecords) {
    const price = Number(record.inventory?.price ?? 0);
    if (Number.isNaN(price) || price < 0) {
      throw new ValidationError(`Invalid inventory price for item ${record.id}`);
    }

    priceMap.set(record.id, toMoney(price));
  }

  return items.flatMap((item: any) => {
    if (item.inventory_id) {
      if (Array.isArray(item.serial_numbers) && item.serial_numbers.length) {
        if (!Number.isInteger(item.quantity)) {
          throw new ValidationError(`items serial_numbers require integer quantity for ${item.inventory_id}`);
        }
        if (item.serial_numbers.length !== item.quantity) {
          throw new ValidationError(`items serial_numbers count must match quantity for ${item.inventory_id}`);
        }
        return item.serial_numbers.map((serial: string) => ({
          inventory_id: item.inventory_id,
          custom_item_name: null,
          serial_number: serial,
          quantity: 1,
          unit_price: priceMap.get(item.inventory_id) ?? 0,
        }));
      }
      return {
        inventory_id: item.inventory_id,
        custom_item_name: null,
        serial_number: item.serial_number ?? null,
        quantity: item.quantity,
        unit_price: priceMap.get(item.inventory_id) ?? 0,
      };
    }

    return {
      inventory_id: null,
      custom_item_name: item.custom_item_name,
      serial_number: null,
      quantity: item.quantity,
      unit_price: toMoney(Number(item.unit_price ?? 0)),
    };
  });
};
