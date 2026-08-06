import { OrderStatus } from "../../enums/order.enum";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ORDER_ITEM_MAX_QUANTITY = 200;

const assertValidInventoryTypeItems = (items: unknown) => {
  if (!Array.isArray(items)) {
    throw new Error("inventory_type_items must be an array");
  }

  items.forEach((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new Error(`inventory_type_items[${index}] must be an object`);
    }

    const candidate = item as Record<string, unknown>;
    const inventoryId = typeof candidate.inventory_id === "string" ? candidate.inventory_id.trim() : "";
    const serialNumber = typeof candidate.serial_number === "string" ? candidate.serial_number.trim() : "";
    const serialNumbers = Array.isArray(candidate.serial_numbers)
      ? candidate.serial_numbers.map((value) => String(value ?? "").trim()).filter(Boolean)
      : null;
    const quantity = candidate.quantity !== undefined ? Number(candidate.quantity) : undefined;

    if (!inventoryId || !UUID_REGEX.test(inventoryId)) {
      throw new Error(`inventory_type_items[${index}].inventory_id must be a valid UUID`);
    }

    if (serialNumber && serialNumber.length > 255) {
      throw new Error(`inventory_type_items[${index}].serial_number must be at most 255 characters`);
    }

    if (serialNumbers && serialNumbers.some((value) => value.length > 255)) {
      throw new Error(`inventory_type_items[${index}].serial_numbers must be at most 255 characters`);
    }

    if (serialNumber && serialNumbers && serialNumbers.length) {
      throw new Error(`inventory_type_items[${index}] cannot include both serial_number and serial_numbers`);
    }

    if (quantity !== undefined && (!Number.isFinite(quantity) || quantity <= 0)) {
      throw new Error(`inventory_type_items[${index}].quantity must be a positive number`);
    }

    if (quantity !== undefined && quantity > ORDER_ITEM_MAX_QUANTITY) {
      throw new Error(`inventory_type_items[${index}].quantity must be at most ${ORDER_ITEM_MAX_QUANTITY}`);
    }

    if (serialNumbers && serialNumbers.length && quantity !== undefined && (!Number.isInteger(quantity) || quantity !== serialNumbers.length)) {
      throw new Error(`inventory_type_items[${index}].serial_numbers count must match quantity`);
    }
  });

  return true;
};

const assertValidOrderItems = (items: unknown, req?: any) => {
  const hasInventoryType = typeof req?.body?.inventory_type_id === "string" && req.body.inventory_type_id.trim();
  if (!Array.isArray(items)) {
    throw new Error("Items must be an array");
  }

  if (items.length === 0 && hasInventoryType) {
    return true;
  }

  if (items.length === 0) {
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

    if (quantity > ORDER_ITEM_MAX_QUANTITY) {
      throw new Error(`items[${index}].quantity must be at most ${ORDER_ITEM_MAX_QUANTITY}`);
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

    if (
      serialNumbers &&
      serialNumbers.length &&
      (!Number.isInteger(quantity) || serialNumbers.length !== quantity)
    ) {
      throw new Error(`items[${index}].serial_numbers count must match quantity`);
    }
  });

  return true;
};

const parseDate = (value: unknown) => {
  if (value === undefined || value === null || value === "") return null;
  const timestamp = new Date(String(value)).getTime();
  return Number.isNaN(timestamp) ? null : timestamp;
};

const createOrderEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator([
    { name: "company_id", mandatory: true, message: "Invalid company ID format" },
    { name: "project_id", mandatory: true, message: "Invalid project ID format" },
    { name: "sales_person_id", mandatory: true, message: "Sales person must be a valid user ID" },
  ], validations);

  ExpressValidator.stringValidator([
    { name: "po_number", nullable: true, minLength: 1, maxLength: 100, message: "PO number must be between 1 and 100 characters" },
    { name: "so_code", mandatory: true, minLength: 1, maxLength: 100, message: "SO code must be between 1 and 100 characters" },
    { name: "docket_number", nullable: true, minLength: 1, maxLength: 100, message: "Docket number must be between 1 and 100 characters" },
  ], validations);

  ExpressValidator.arrayValidator([
    { name: "files", nullable: true, message: "files must be an array of strings", customValidators: [
      (value: unknown[]) => {
        if (value.some((item) => typeof item !== "string")) {
          throw new Error("files must be an array of strings");
        }
        return true;
      },
    ]},
    { name: "items", nullable: true, message: "Items must be an array", customValidators: [
      (value: unknown, { req }: any) => assertValidOrderItems(value, req),
    ]},
    { name: "inventory_type_items", nullable: true, message: "inventory_type_items must be an array", customValidators: [
      assertValidInventoryTypeItems,
    ]},
  ], validations);

  ExpressValidator.dateValidator([
    { name: "order_date", mandatory: true, message: "Invalid order date format" },
    { name: "expected_dispatch_date", nullable: true, message: "Invalid expected dispatch date format" },
    { name: "actual_dispatch_date", nullable: true, message: "Invalid actual dispatch date format" },
  ], validations);

  ExpressValidator.fieldExistsValidator([
    { name: "status", nullable: true, customValidators: [
      (value: unknown) => {
        if (value === undefined || value === null || value === "") return true;
        if (!Object.values(OrderStatus).includes(value as OrderStatus)) {
          throw new Error("Invalid order status");
        }
        return true;
      },
    ]},
    { name: "inventory_type_id", nullable: true, customValidators: [
      (value: unknown) => {
        if (value === undefined || value === null || value === "") return true;
        if (typeof value !== "string" || !UUID_REGEX.test(value.trim())) {
          throw new Error("Invalid inventory type ID format");
        }
        return true;
      },
    ]},
    { name: "allow_negative_stock", nullable: true, customValidators: [
      (value: unknown) => {
        if (value === undefined || value === null || value === "") return true;
        if (typeof value === "boolean") return true;
        if (value === "true" || value === "false") return true;
        throw new Error("allow_negative_stock must be a boolean");
      },
    ]},
    { name: "cgst_percent", mandatory: true, customValidators: [
      (value: unknown) => {
        if (value === undefined || value === null || (typeof value === "string" && value.trim() === "")) {
          throw new Error("cgst_percent is required");
        }
        if (!Number.isFinite(Number(value)) || Number(value) < 0 || Number(value) > 100) {
          throw new Error("cgst_percent must be between 0 and 100");
        }
        return true;
      },
    ]},
    { name: "sgst_percent", mandatory: true, customValidators: [
      (value: unknown) => {
        if (value === undefined || value === null || (typeof value === "string" && value.trim() === "")) {
          throw new Error("sgst_percent is required");
        }
        if (!Number.isFinite(Number(value)) || Number(value) < 0 || Number(value) > 100) {
          throw new Error("sgst_percent must be between 0 and 100");
        }
        return true;
      },
    ]},
    { name: "inventory_type_id", nullable: true, customValidators: [
      (_: unknown, { req }: any) => {
        const hasItems = Array.isArray(req.body?.items) && req.body.items.length > 0;
        const hasInventoryType = typeof req.body?.inventory_type_id === "string" && req.body.inventory_type_id.trim();
        if (!hasItems && !hasInventoryType) {
          throw new Error("items or inventory_type_id is required");
        }
        return true;
      },
    ]},
  ], validations);

  ExpressValidator.fieldExistsValidator([
    { name: "actual_dispatch_date", nullable: true, customValidators: [
      (_: unknown, { req }: any) => {
        const status = req.body?.status;
        const expectedDispatchDate = req.body?.expected_dispatch_date;
        const actualDispatchDate = req.body?.actual_dispatch_date;
        const expectedDispatchTimestamp = parseDate(expectedDispatchDate);
        const actualDispatchTimestamp = parseDate(actualDispatchDate);
        if (
          expectedDispatchTimestamp !== null &&
          actualDispatchTimestamp !== null &&
          actualDispatchTimestamp < expectedDispatchTimestamp
        ) {
          throw new Error("actual_dispatch_date cannot be before expected_dispatch_date");
        }
        if (actualDispatchDate && status && ![OrderStatus.DISPATCH, OrderStatus.CLIENT_RECEIVED].includes(status)) {
          throw new Error("actual_dispatch_date can only be set when status is dispatch or client_received");
        }
        return true;
      },
    ]},
  ], validations);

  return validations;
};

export default createOrderEntity;
