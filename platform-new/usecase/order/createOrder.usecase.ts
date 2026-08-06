import { OrderStatus } from "../../enums/order.enum";
import {
  ORDER_ITEM_MAX_QUANTITY,
  assertStringArray,
  getInventoryIdsFromItems,
  isUuid,
  normalizeOrderItems,
  normalizeTaxPercent,
  resolveItemsWithInventoryPrices,
} from "../../utils/orderPayload";

const toTimestamp = (value?: string | Date | null) => {
  if (!value) return null;
  const timestamp = new Date(value).getTime();
  return Number.isNaN(timestamp) ? null : timestamp;
};

const normalizeInventoryTypeItems = (items: unknown, ValidationError: any) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new ValidationError("inventory_type items must be a non-empty array");
  }

  return items.map((item: any, index: number) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new ValidationError(`inventory_type.items[${index}] must be an object`);
    }

    const inventoryId = typeof item.inventory_id === "string" ? item.inventory_id.trim() : "";
    const quantity = Number(item.quantity);
    const serialNumber = typeof item.serial_number === "string" && item.serial_number.trim()
      ? item.serial_number.trim()
      : null;

    if (!inventoryId || !isUuid(inventoryId)) {
      throw new ValidationError(`inventory_type.items[${index}].inventory_id must be a valid UUID`);
    }

    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new ValidationError(`inventory_type.items[${index}].quantity must be a positive number`);
    }

    if (quantity > ORDER_ITEM_MAX_QUANTITY) {
      throw new ValidationError(`inventory_type.items[${index}].quantity must be at most ${ORDER_ITEM_MAX_QUANTITY}`);
    }

    if (serialNumber && serialNumber.length > 255) {
      throw new ValidationError(`inventory_type.items[${index}].serial_number must be at most 255 characters`);
    }

    return {
      inventory_id: inventoryId,
      custom_item_name: null,
      serial_number: serialNumber,
      quantity,
    };
  });
};

type InventoryTypeOverride = {
  serial_number?: string | null;
  serial_numbers?: string[];
  quantity?: number;
};

const normalizeInventoryTypeOverrides = (items: unknown, ValidationError: any) => {
  if (!Array.isArray(items) || items.length === 0) return new Map<string, InventoryTypeOverride>();

  const overrides = new Map<string, InventoryTypeOverride>();
  items.forEach((item: any, index: number) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new ValidationError(`inventory_type_items[${index}] must be an object`);
    }

    const inventoryId = typeof item.inventory_id === "string" ? item.inventory_id.trim() : "";
    const serialNumber = typeof item.serial_number === "string" && item.serial_number.trim()
      ? item.serial_number.trim()
      : null;
    const serialNumbers = Array.isArray(item.serial_numbers)
      ? item.serial_numbers.map((value: unknown) => String(value ?? "").trim()).filter(Boolean)
      : undefined;
    const quantity = item.quantity !== undefined ? Number(item.quantity) : undefined;

    if (!inventoryId || !isUuid(inventoryId)) {
      throw new ValidationError(`inventory_type_items[${index}].inventory_id must be a valid UUID`);
    }

    if (serialNumber && serialNumber.length > 255) {
      throw new ValidationError(`inventory_type_items[${index}].serial_number must be at most 255 characters`);
    }

    if (serialNumbers && serialNumbers.some((value: string) => value.length > 255)) {
      throw new ValidationError(`inventory_type_items[${index}].serial_numbers must be at most 255 characters`);
    }

    if (serialNumber && serialNumbers && serialNumbers.length) {
      throw new ValidationError(`inventory_type_items[${index}] cannot include both serial_number and serial_numbers`);
    }

    if (quantity !== undefined && (!Number.isFinite(quantity) || quantity <= 0)) {
      throw new ValidationError(`inventory_type_items[${index}].quantity must be a positive number`);
    }

    if (quantity !== undefined && quantity > ORDER_ITEM_MAX_QUANTITY) {
      throw new ValidationError(`inventory_type_items[${index}].quantity must be at most ${ORDER_ITEM_MAX_QUANTITY}`);
    }

    overrides.set(inventoryId, { serial_number: serialNumber, serial_numbers: serialNumbers, quantity });
  });

  return overrides;
};

const createOrderUsecase = ({ orderModel, projectModel, inventoryTypesModel, userModel, ValidationError, AuthorizationError, logger }: any) => {
  return async (data: any, userId: string, userPermissions: string[]) => {
    try {
      logger.info("Creating order", { userId, po_number: data.po_number, project_id: data.project_id });
 
      const canCreate =
        userPermissions.includes("*") ||
        userPermissions.includes("order:create");
 
      if (!canCreate) {
        logger.warn("Unauthorized order create attempt", { userId });
        throw new AuthorizationError("You do not have permission to create orders.");
      }
 
      assertStringArray(data.files, "files", ValidationError);
      const manualItems = data.inventory_type_id
        ? []
        : Array.isArray(data.items) && data.items.length > 0
          ? normalizeOrderItems(data.items, ValidationError)
          : [];
      const soCode = typeof data.so_code === "string" ? data.so_code.trim() : "";
      if (!soCode) {
        throw new ValidationError("so_code is required");
      }

      const orderDate = typeof data.order_date === "string" ? data.order_date.trim() : "";
      if (!orderDate) {
        throw new ValidationError("order_date is required");
      }

      const cgstPercent = normalizeTaxPercent(data.cgst_percent, "cgst_percent", ValidationError);
      if (cgstPercent === undefined) {
        throw new ValidationError("cgst_percent is required");
      }

      const sgstPercent = normalizeTaxPercent(data.sgst_percent, "sgst_percent", ValidationError);
      if (sgstPercent === undefined) {
        throw new ValidationError("sgst_percent is required");
      }
      const orderStatus = data.status ?? OrderStatus.CREATED;
 
      const projectId = typeof data.project_id === "string" ? data.project_id.trim() : "";
      if (!projectId) {
        throw new ValidationError("project_id is required");
      }

      const companyId = typeof data.company_id === "string" ? data.company_id.trim() : "";
      if (!companyId) {
        throw new ValidationError("company_id is required");
      }

      if (!data.sales_person_id) {
        throw new ValidationError("sales_person_id is required");
      }

      const salesPerson = await userModel.findForAuth(data.sales_person_id);
      if (!salesPerson) {
        throw new ValidationError("sales_person_id does not exist");
      }
 
      const project = await projectModel.findById(projectId);
      if (!project) {
        throw new ValidationError("project_id does not exist");
      }
 
      if (!project.company_id) {
        throw new ValidationError("Selected project is not linked to a company");
      }
 
      if (companyId !== project.company_id) {
        throw new ValidationError("company_id must match the selected project's company");
      }
 
      const expectedDispatchTimestamp = toTimestamp(data.expected_dispatch_date);
      const actualDispatchTimestamp = toTimestamp(data.actual_dispatch_date);

      if (
        expectedDispatchTimestamp !== null &&
        actualDispatchTimestamp !== null &&
        actualDispatchTimestamp < expectedDispatchTimestamp
      ) {
        throw new ValidationError("actual_dispatch_date cannot be before expected_dispatch_date");
      }

      if (
        data.actual_dispatch_date &&
        ![OrderStatus.DISPATCH, OrderStatus.CLIENT_RECEIVED].includes(orderStatus)
      ) {
        throw new ValidationError("actual_dispatch_date can only be set when status is dispatch or client_received");
      }

      let inventoryTypeItems: any[] = [];
      if (data.inventory_type_id) {
        const inventoryType = await inventoryTypesModel.findById(data.inventory_type_id);
        if (!inventoryType) {
          throw new ValidationError("inventory_type_id does not exist");
        }
        const baseItems = normalizeInventoryTypeItems(inventoryType.items, ValidationError);
        const overrides = normalizeInventoryTypeOverrides(data.inventory_type_items, ValidationError);
        const typeInventoryIds = new Set(baseItems.map((item) => item.inventory_id));

        for (const overrideId of overrides.keys()) {
          if (!typeInventoryIds.has(overrideId)) {
            throw new ValidationError(`inventory_type_items inventory_id does not belong to the selected type`);
          }
        }

        inventoryTypeItems = baseItems.flatMap((item) => {
          const override = overrides.get(item.inventory_id);
          if (override?.quantity !== undefined && override.quantity !== item.quantity) {
            throw new ValidationError(`inventory_type_items quantity mismatch for ${item.inventory_id}`);
          }

          if (override?.serial_numbers && override.serial_numbers.length) {
            if (!Number.isInteger(item.quantity)) {
              throw new ValidationError(`inventory_type_items serial_numbers require integer quantity for ${item.inventory_id}`);
            }
            if (override.serial_numbers.length !== item.quantity) {
              throw new ValidationError(`inventory_type_items serial_numbers count must match quantity for ${item.inventory_id}`);
            }
            return override.serial_numbers.map((serial: string) => ({
              ...item,
              quantity: 1,
              serial_number: serial,
            }));
          }

          return [{
            ...item,
            serial_number: override?.serial_number ?? item.serial_number ?? null,
          }];
        });
      }

      const items = [...inventoryTypeItems, ...manualItems];
      if (!items.length) {
        throw new ValidationError("items or inventory_type_id is required");
      }

      const uniqueInventoryIds = getInventoryIdsFromItems(items);
      const inventoryRecords = await orderModel.getInventoryRecords(uniqueInventoryIds);
      if (inventoryRecords.length !== uniqueInventoryIds.length) {
        throw new ValidationError("One or more inventory items do not exist");
      }
 
      const pricedItems = resolveItemsWithInventoryPrices(items, inventoryRecords, ValidationError);
 
      const order = await orderModel.create({
        company_id: project.company_id,
        project_id: projectId,
        sales_person_id: data.sales_person_id ?? null,
        po_number: data.po_number ?? null,
        so_code: soCode,
        docket_number: data.docket_number ?? null,
        status: orderStatus,
        files: data.files ?? [],
        order_date: orderDate,
        expected_dispatch_date: data.expected_dispatch_date ?? null,
        actual_dispatch_date: data.actual_dispatch_date ?? null,
        inventory_type_id: data.inventory_type_id ?? null,
        allow_negative_stock: data.allow_negative_stock ?? true,
        cgst_percent: cgstPercent,
        sgst_percent: sgstPercent,
        items: pricedItems,
        created_by: userId,
      });
 
      logger.info("Order created successfully", { orderId: order?.id, userId });
      return order;
    } catch (error: any) {
      throw error;
    }
  };
};
 
export default createOrderUsecase;
 
