const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const assertValidOrderItems = (items: unknown) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Items must be a non-empty array");
  }

  items.forEach((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new Error(`items[${index}] must be an object`);
    }

    const candidate = item as Record<string, unknown>;

    const inventoryId = typeof candidate.inventory_id === "string" ? candidate.inventory_id.trim() : "";
    const customItemName = typeof candidate.custom_item_name === "string" ? candidate.custom_item_name.trim() : "";
    const quantity = Number(candidate.quantity);
    const unitPrice = candidate.unit_price === undefined || candidate.unit_price === null || candidate.unit_price === ""
      ? undefined
      : Number(candidate.unit_price);
    const serialNumber = typeof candidate.serial_number === "string" ? candidate.serial_number.trim() : "";
    const serialNumbers = Array.isArray(candidate.serial_numbers)
      ? candidate.serial_numbers.map((value) => String(value ?? "").trim()).filter(Boolean)
      : null;

    if (inventoryId && customItemName) {
      throw new Error(`items[${index}] cannot include both inventory_id and custom_item_name`);
    }

    if (!inventoryId && !customItemName) {
      throw new Error(`items[${index}] must include either inventory_id or custom_item_name`);
    }

    if (inventoryId && !UUID_REGEX.test(inventoryId)) {
      throw new Error(`items[${index}].inventory_id must be a valid UUID`);
    }

    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new Error(`items[${index}].quantity must be a positive number`);
    }

    if (customItemName && (!Number.isFinite(unitPrice) || Number(unitPrice) < 0)) {
      throw new Error(`items[${index}].unit_price must be a non-negative number for custom items`);
    }

    if (customItemName && customItemName.length > 255) {
      throw new Error(`items[${index}].custom_item_name must be at most 255 characters`);
    }

    if (customItemName && serialNumber) {
      throw new Error(`items[${index}].serial_number is not allowed for custom items`);
    }

    if (customItemName && serialNumbers && serialNumbers.length) {
      throw new Error(`items[${index}].serial_numbers is not allowed for custom items`);
    }

    if (serialNumber && serialNumber.length > 255) {
      throw new Error(`items[${index}].serial_number must be at most 255 characters`);
    }

    if (serialNumbers && serialNumbers.some((value) => value.length > 255)) {
      throw new Error(`items[${index}].serial_numbers must be at most 255 characters`);
    }

    if (serialNumber && serialNumbers && serialNumbers.length) {
      throw new Error(`items[${index}] cannot include both serial_number and serial_numbers`);
    }

    if (serialNumbers && serialNumbers.length && (!Number.isInteger(quantity) || quantity !== serialNumbers.length)) {
      throw new Error(`items[${index}].serial_numbers count must match quantity`);
    }
  });

  return true;
};

const addOrderItemsEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.arrayValidator([
    { name: "items", mandatory: true, minLength: 1, message: "Items must be a non-empty array", customValidators: [assertValidOrderItems] },
  ], validations);

  return validations;
};

export default addOrderItemsEntity;
