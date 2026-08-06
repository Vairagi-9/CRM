const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const assertValidSingleOrderItemUpdate = (item: unknown) => {
  if (!item || typeof item !== "object" || Array.isArray(item)) {
    throw new Error("Request body must be an object");
  }

  const candidate = item as Record<string, unknown>;
  const inventoryId = typeof candidate.inventory_id === "string" ? candidate.inventory_id.trim() : "";
  const customItemName = typeof candidate.custom_item_name === "string" ? candidate.custom_item_name.trim() : "";
  const serialNumber = typeof candidate.serial_number === "string" ? candidate.serial_number.trim() : "";
  const serialNumbers = Array.isArray(candidate.serial_numbers)
    ? candidate.serial_numbers.map((value) => String(value ?? "").trim()).filter(Boolean)
    : null;

  if (
    candidate.inventory_id !== undefined &&
    candidate.inventory_id !== null &&
    candidate.inventory_id !== "" &&
    (typeof candidate.inventory_id !== "string" || !UUID_REGEX.test(candidate.inventory_id))
  ) {
    throw new Error("inventory_id must be a valid UUID");
  }

  if (
    candidate.quantity !== undefined &&
    (!Number.isFinite(Number(candidate.quantity)) || Number(candidate.quantity) <= 0)
  ) {
    throw new Error("quantity must be a positive number");
  }

  if (
    candidate.unit_price !== undefined &&
    candidate.unit_price !== null &&
    candidate.unit_price !== "" &&
    (!Number.isFinite(Number(candidate.unit_price)) || Number(candidate.unit_price) < 0)
  ) {
    throw new Error("unit_price must be a non-negative number");
  }

  if (inventoryId && customItemName) {
    throw new Error("Provide either inventory_id or custom_item_name, not both");
  }

  if (customItemName && customItemName.length > 255) {
    throw new Error("custom_item_name must be at most 255 characters");
  }

  if (customItemName && serialNumber) {
    throw new Error("serial_number is not allowed for custom items");
  }

  if (customItemName && serialNumbers && serialNumbers.length) {
    throw new Error("serial_numbers is not allowed for custom items");
  }

  if (serialNumber && serialNumber.length > 255) {
    throw new Error("serial_number must be at most 255 characters");
  }

  if (serialNumbers && serialNumbers.some((value) => value.length > 255)) {
    throw new Error("serial_numbers must be at most 255 characters");
  }

  if (serialNumber && serialNumbers && serialNumbers.length) {
    throw new Error("Provide either serial_number or serial_numbers, not both");
  }

  if (serialNumbers && serialNumbers.length && (!Number.isInteger(Number(candidate.quantity ?? serialNumbers.length)) || Number(candidate.quantity ?? serialNumbers.length) !== serialNumbers.length)) {
    throw new Error("serial_numbers count must match quantity");
  }

  if (
    candidate.inventory_id === undefined &&
    candidate.custom_item_name === undefined &&
    candidate.quantity === undefined &&
    candidate.unit_price === undefined &&
    candidate.serial_number === undefined &&
    candidate.serial_numbers === undefined
  ) {
    throw new Error("At least one item field must be provided");
  }

  return true;
};

const updateOrderItemEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.fieldExistsValidator([
    { name: "quantity", nullable: true, message: "Invalid order item update payload", customValidators: [
      (_: unknown, { req }: any) => assertValidSingleOrderItemUpdate(req.body),
    ]},
  ], validations);

  return validations;
};

export default updateOrderItemEntity;
