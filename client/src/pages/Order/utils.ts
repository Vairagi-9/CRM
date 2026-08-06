import type { MultiValue, SingleValue } from "react-select";
import type { Option } from "@/components/common/AsyncSelect";
import type { CommonColumnConfig } from "@/components/core/table/CommonTable";
import { uploadDocumentFile } from "@/services/operations/documentAPI";
import type {
  CreateOrderItemInput,
  InventoryItem,
  InventoryTypeOrderItemInput,
  Order,
  OrderInventoryType,
  OrderProject,
  OrderStatus,
} from "@/services/operations/order/api";
import {
  ORDER_ASYNC_SELECT_DEFAULT_LIMIT,
  ORDER_ITEM_MAX_QUANTITY,
  ORDER_STATUS_OPTIONS,
  ORDER_TABLE_PAGE_SIZE_KEY,
} from "./constants";
import type {
  OrderFormItem,
  OrderFormState,
  UploadOrderDocumentsParams,
} from "./types";

export const createInventoryFormItem = (): OrderFormItem => ({
  inventory_id: "",
  custom_item_name: "",
  serial_number: "",
  serial_numbers: [],
  quantity: 1,
  unit_price: 0,
  isCustom: false,
});

export const createCustomFormItem = (): OrderFormItem => ({
  inventory_id: "",
  custom_item_name: "",
  serial_number: "",
  serial_numbers: [],
  quantity: 1,
  unit_price: 0,
  isCustom: true,
});

export const getSerializedQuantity = (quantity: number) => {
  const parsed = Number(quantity);
  if (!Number.isFinite(parsed) || parsed <= 0) return 1;
  return Math.min(ORDER_ITEM_MAX_QUANTITY, Math.max(1, Math.floor(parsed)));
};

export const normalizeOrderItemQuantity = (
  quantity: number,
  { min = 1, integer = false }: { min?: number; integer?: boolean } = {},
) => {
  const parsed = Number(quantity);
  if (!Number.isFinite(parsed)) return min;

  const normalized = integer ? Math.floor(parsed) : parsed;
  return Math.min(ORDER_ITEM_MAX_QUANTITY, Math.max(min, normalized));
};

export const syncSerialNumbersWithQuantity = (
  serialNumbers: string[] | undefined,
  quantity: number,
) => {
  const nextLength = getSerializedQuantity(quantity);
  const current = Array.isArray(serialNumbers) ? serialNumbers : [];

  return Array.from({ length: nextLength }, (_, index) => current[index] ?? "");
};

export const trimToUndefined = (value?: string | null) => {
  const trimmed = value?.trim() ?? "";
  return trimmed || undefined;
};

export const normalizeDateValue = (value?: string | null) =>
  value ? value.split("T")[0] : "";

export const getTodayInputDate = () => {
  const now = new Date();
  const timezoneOffset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - timezoneOffset).toISOString().split("T")[0] ?? "";
};

export const formatOrderStatus = (status?: string | null) =>
  String(status ?? "")
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ") || "—";

export const canSetActualDispatchDate = (status?: OrderStatus | null) =>
  status === "dispatch" || status === "client_received";

export const getCompanyOptions = (projects: OrderProject[]) => [
  { value: "", label: "All Companies" },
  ...Array.from(
    new Map(
      projects
        .filter((project) => project.company_id && project.company_name)
        .map((project) => [project.company_id as string, project.company_name as string]),
    ),
  ).map(([value, label]) => ({ value, label })),
];

export const getProjectOptions = (projects: OrderProject[], companyId?: string) => [
  { value: "", label: "All Projects" },
  ...projects
    .filter((project) => !companyId || project.company_id === companyId)
    .map((project) => ({
      value: project.id,
      label: project.company_name
        ? `${project.name} • ${project.company_name}`
        : project.name,
    })),
];

export const getOrderFormCompanyOptions = (projects: OrderProject[]): Option[] =>
  Array.from(
    new Map(
      projects
        .filter((project) => project.company_id && project.company_name)
        .map((project) => [project.company_id as string, project.company_name as string]),
    ),
  ).map(([value, label]) => ({ value, label }));

export const getOrderFormProjectOptions = (
  projects: OrderProject[],
  companyId?: string,
): Array<Option & { company_id?: string | null; company_name?: string | null }> =>
  projects
    .filter((project) => !companyId || project.company_id === companyId)
    .map((project) => ({
      value: project.id,
      label: project.company_name
        ? `${project.name} • ${project.company_name}`
        : project.name,
      company_id: project.company_id,
      company_name: project.company_name,
    }));

export const filterLimitedAsyncSelectOptions = (
  options: Option[],
  inputValue: string,
  limit = ORDER_ASYNC_SELECT_DEFAULT_LIMIT,
) => {
  const query = inputValue.trim().toLowerCase();
  const filteredOptions = query
    ? options.filter((option) => option.label.toLowerCase().includes(query))
    : options;

  return query ? filteredOptions : filteredOptions.slice(0, limit);
};

export const getSingleSelectValue = (
  selected: SingleValue<Option> | MultiValue<Option>,
) => (selected && "value" in selected ? selected.value : "");

export const buildInitialForm = (
  initial?: Partial<OrderFormState>,
): OrderFormState => ({
  company_id: initial?.company_id ?? "",
  project_id: initial?.project_id ?? "",
  sales_person_id: initial?.sales_person_id ?? "",
  inventory_type_id: initial?.inventory_type_id ?? "",
  po_number: initial?.po_number ?? "",
  so_code: initial?.so_code ?? "",
  docket_number: initial?.docket_number ?? "",
  status: initial?.status ?? "created",
  order_date: initial?.order_date ?? "",
  expected_dispatch_date: initial?.expected_dispatch_date ?? "",
  actual_dispatch_date: initial?.actual_dispatch_date ?? "",
  files: initial?.files ?? [],
  cgst_percent: initial?.cgst_percent ?? 0,
  sgst_percent: initial?.sgst_percent ?? 0,
  items: initial?.items?.length ? initial.items : [createInventoryFormItem()],
});

const mapOrderItemToFormItem = (item: Order["items"][number]): OrderFormItem => ({
  inventory_id: item.inventory_id ?? "",
  custom_item_name: item.custom_item_name ?? "",
  serial_number: item.serial_number ?? "",
  serial_numbers: item.serial_number ? [item.serial_number] : [],
  quantity: normalizeOrderItemQuantity(item.quantity ?? 1, {
    min: 1,
    integer: true,
  }),
  unit_price: item.custom_item_name
    ? Number(item.unit_price ?? 0)
    : Number(item.inventory?.price ?? item.unit_price ?? 0),
  isCustom: Boolean(item.custom_item_name),
});

const buildManualFormItemsFromOrder = (order: Order): OrderFormItem[] => {
  if (!order.items?.length) {
    return [createInventoryFormItem()];
  }

  const groupedInventoryItems = new Map<
    string,
    { quantity: number; serialNumbers: string[]; unitPrice: number }
  >();
  const formItems: OrderFormItem[] = [];

  order.items.forEach((item) => {
    if (item.custom_item_name) {
      formItems.push(mapOrderItemToFormItem(item));
      return;
    }

    const inventoryId = String(item.inventory_id ?? "").trim();
    if (!inventoryId) {
      formItems.push(mapOrderItemToFormItem(item));
      return;
    }

    const existing = groupedInventoryItems.get(inventoryId) ?? {
      quantity: 0,
      serialNumbers: [],
      unitPrice: Number(item.inventory?.price ?? item.unit_price ?? 0),
    };

    existing.quantity += Number(item.quantity ?? 0);
    if (item.serial_number) {
      existing.serialNumbers.push(String(item.serial_number).trim());
    }
    existing.unitPrice = Number(item.inventory?.price ?? item.unit_price ?? existing.unitPrice ?? 0);
    groupedInventoryItems.set(inventoryId, existing);
  });

  groupedInventoryItems.forEach((groupedItem, inventoryId) => {
    const quantity = normalizeOrderItemQuantity(
      groupedItem.quantity > 0 ? groupedItem.quantity : 1,
      {
        min: 1,
        integer: true,
      },
    );
    const serialNumbers = syncSerialNumbersWithQuantity(
      groupedItem.serialNumbers.length ? groupedItem.serialNumbers : [],
      quantity,
    );

    formItems.push({
      inventory_id: inventoryId,
      custom_item_name: "",
      serial_number: serialNumbers[0] ?? "",
      serial_numbers: serialNumbers,
      quantity,
      unit_price: groupedItem.unitPrice,
      isCustom: false,
    });
  });

  return formItems.length ? formItems : [createInventoryFormItem()];
};

const buildInventoryTypeFormItemsFromOrder = (
  order: Order,
  inventoryType: OrderInventoryType | null | undefined,
  inventoryList: InventoryItem[],
): OrderFormItem[] => {
  const baseItems = createFormItemsFromInventoryType(inventoryType, inventoryList);

  if (!order.items?.length || !baseItems.length) {
    return baseItems;
  }

  const orderItemsByInventoryId = new Map<
    string,
    { quantity: number; serialNumbers: string[]; unitPrice: number }
  >();

  order.items.forEach((item) => {
    const inventoryId = String(item.inventory_id ?? "").trim();
    if (!inventoryId) return;

    const existing = orderItemsByInventoryId.get(inventoryId) ?? {
      quantity: 0,
      serialNumbers: [],
      unitPrice: Number(item.inventory?.price ?? item.unit_price ?? 0),
    };

    existing.quantity += Number(item.quantity ?? 0);
    if (item.serial_number) {
      existing.serialNumbers.push(String(item.serial_number).trim());
    }
    existing.unitPrice = Number(item.inventory?.price ?? item.unit_price ?? existing.unitPrice ?? 0);
    orderItemsByInventoryId.set(inventoryId, existing);
  });

  return baseItems.map((baseItem) => {
    const savedItem = orderItemsByInventoryId.get(baseItem.inventory_id);
    if (!savedItem) return baseItem;

    const quantity = normalizeOrderItemQuantity(
      savedItem.quantity > 0 ? savedItem.quantity : baseItem.quantity,
      {
        min: 1,
        integer: true,
      },
    );
    const serialNumbers = syncSerialNumbersWithQuantity(
      savedItem.serialNumbers.length ? savedItem.serialNumbers : baseItem.serial_numbers,
      quantity,
    );

    return {
      ...baseItem,
      quantity,
      serial_numbers: serialNumbers,
      serial_number: serialNumbers[0] ?? "",
      unit_price: savedItem.unitPrice || baseItem.unit_price,
    };
  });
};

export const buildFormFromOrder = (
  order: Order,
  inventoryType?: OrderInventoryType | null,
  inventoryList: InventoryItem[] = [],
): OrderFormState =>
  buildInitialForm({
    company_id: order.company_id ?? "",
    project_id: order.project_id ?? "",
    sales_person_id: order.sales_person_id ?? "",
    inventory_type_id: order.inventory_type_id ?? "",
    po_number: order.po_number ?? "",
    so_code: order.so_code ?? "",
    docket_number: order.docket_number ?? "",
    status: order.status ?? "created",
    order_date: normalizeDateValue(order.order_date),
    expected_dispatch_date: normalizeDateValue(order.expected_dispatch_date),
    actual_dispatch_date: normalizeDateValue(order.actual_dispatch_date),
    files: order.files ?? [],
    cgst_percent: Number(order.cgst_percent ?? 0),
    sgst_percent: Number(order.sgst_percent ?? 0),
    items: order.inventory_type_id
      ? buildInventoryTypeFormItemsFromOrder(order, inventoryType, inventoryList)
      : buildManualFormItemsFromOrder(order),
  });

export const getItemUnitPrice = (
  item: OrderFormItem,
  inventoryList: InventoryItem[],
) => {
  if (item.isCustom) return item.unit_price;
  const inventory = inventoryList.find((inv) => inv.id === item.inventory_id);
  return inventory?.price ?? item.unit_price ?? 0;
};

export const calculateOrderTotals = (
  items: OrderFormItem[],
  inventoryList: InventoryItem[],
  cgstPercent: number,
  sgstPercent: number,
) => {
  const subtotal = items.reduce(
    (sum, item) => sum + getItemUnitPrice(item, inventoryList) * item.quantity,
    0,
  );
  const cgstAmount = subtotal * (cgstPercent / 100);
  const sgstAmount = subtotal * (sgstPercent / 100);
  return {
    subtotal,
    cgstAmount,
    sgstAmount,
    total: subtotal + cgstAmount + sgstAmount,
  };
};

export const mapFormItemsToPayload = (
  items: OrderFormItem[],
): CreateOrderItemInput[] =>
  items.map((item): CreateOrderItemInput => {
    if (item.isCustom) {
      return {
        inventory_id: undefined,
        custom_item_name: trimToUndefined(item.custom_item_name),
        quantity: normalizeOrderItemQuantity(item.quantity, {
          min: 1,
          integer: true,
        }),
        unit_price: Number(item.unit_price ?? 0),
      };
    }

    return {
      inventory_id: item.inventory_id || undefined,
      custom_item_name: undefined,
      quantity: normalizeOrderItemQuantity(item.quantity, {
        min: 1,
        integer: true,
      }),
      unit_price: undefined,
      serial_number:
        item.quantity === 1
          ? trimToUndefined(item.serial_numbers[0] ?? item.serial_number)
          : undefined,
      serial_numbers:
        item.quantity > 1
          ? item.serial_numbers.map((value) => value.trim()).filter(Boolean)
          : undefined,
    };
  });

export const mapFormItemsToInventoryTypePayload = (
  items: OrderFormItem[],
): InventoryTypeOrderItemInput[] =>
  items
    .filter((item) => !item.isCustom && item.inventory_id)
    .map((item) => ({
      inventory_id: item.inventory_id,
      quantity: normalizeOrderItemQuantity(item.quantity, {
        min: 1,
        integer: true,
      }),
      serial_number:
        item.quantity === 1
          ? trimToUndefined(item.serial_numbers[0] ?? item.serial_number)
          : undefined,
      serial_numbers:
        item.quantity > 1
          ? item.serial_numbers.map((value) => value.trim()).filter(Boolean)
          : undefined,
    }));

export const normalizeInventoryTypeItems = (
  items: OrderInventoryType["items"],
): InventoryTypeOrderItemInput[] => {
  if (!Array.isArray(items)) return [];

  const normalizedItems: InventoryTypeOrderItemInput[] = [];

  items.forEach((item) => {
    if (!item || typeof item !== "object") return;

    const candidate = item as unknown as {
      inventory_id?: unknown;
      quantity?: unknown;
      serial_number?: unknown;
      serial_numbers?: unknown;
    };
    const inventoryId = String(candidate.inventory_id ?? "").trim();
    if (!inventoryId) return;

    const parsedQuantity = Number(candidate.quantity ?? 1);
    const serialNumber = String(candidate.serial_number ?? "").trim();
    const serialNumbers = Array.isArray(candidate.serial_numbers)
      ? candidate.serial_numbers.map((value) => String(value ?? "").trim()).filter(Boolean)
      : [];

    normalizedItems.push({
      inventory_id: inventoryId,
      quantity: normalizeOrderItemQuantity(parsedQuantity),
      serial_number: serialNumber || undefined,
      serial_numbers: serialNumbers.length ? serialNumbers : undefined,
    });
  });

  return normalizedItems;
};

export const createFormItemsFromInventoryType = (
  inventoryType: OrderInventoryType | null | undefined,
  inventoryList: InventoryItem[],
): OrderFormItem[] => {
  const normalizedItems = normalizeInventoryTypeItems(inventoryType?.items ?? []);

  if (!normalizedItems.length) {
    return [createInventoryFormItem()];
  }

  return normalizedItems.map((item) => {
    const inventory = inventoryList.find((entry) => entry.id === item.inventory_id);
    return {
      inventory_id: item.inventory_id,
      custom_item_name: "",
      serial_number: item.serial_number ?? "",
      serial_numbers: syncSerialNumbersWithQuantity(
        item.serial_numbers ?? (item.serial_number ? [item.serial_number] : []),
        item.quantity ?? 1,
      ),
      quantity: normalizeOrderItemQuantity(item.quantity ?? 1),
      unit_price: inventory?.price ?? 0,
      isCustom: false,
    };
  });
};

export const isFormItemValid = (item: OrderFormItem) => {
  const hasValidQuantity =
    Number.isFinite(item.quantity) &&
    item.quantity > 0 &&
    item.quantity <= ORDER_ITEM_MAX_QUANTITY;

  if (item.isCustom) {
    return (
      Boolean(item.custom_item_name.trim()) &&
      hasValidQuantity &&
      Number.isFinite(item.unit_price) &&
      item.unit_price >= 0
    );
  }

  return Boolean(item.inventory_id) && hasValidQuantity;
};

export const getOrderFormDateError = (form: OrderFormState) => {
  if (form.actual_dispatch_date && !canSetActualDispatchDate(form.status)) {
    return "Actual dispatch date is allowed only for Dispatch or Client Received status.";
  }

  if (
    form.expected_dispatch_date &&
    form.actual_dispatch_date &&
    form.actual_dispatch_date < form.expected_dispatch_date
  ) {
    return "Actual dispatch date cannot be before expected dispatch date.";
  }

  return "";
};

export const formatCurrencyDetailed = (amount?: number) => {
  if (amount == null || Number.isNaN(amount)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
};

export const formatDate = (iso?: string | null) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export const formatAmount = (amount?: number) => {
  if (amount == null || Number.isNaN(amount)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
};

export const parseBooleanFilter = (value: unknown): boolean | undefined => {
  if (value === "true") return true;
  if (value === "false") return false;
  return undefined;
};

export const parseStatusFilter = (value: unknown): OrderStatus | undefined => {
  const candidate = String(value ?? "");
  return ORDER_STATUS_OPTIONS.some((option) => option.value === candidate)
    ? (candidate as OrderStatus)
    : undefined;
};

export const getOrderTableColumnsKey = (entityKey: string) =>
  `${entityKey}TableColumns`;
export const getOrderTableColumnOrderKey = (entityKey: string) =>
  `${entityKey}TableColumnOrder`;
export const getOrderTableColumnWidthKey = (entityKey: string) =>
  `${entityKey}TableColumnWidths`;

export const getStoredOrderPageSize = () => {
  try {
    const raw = localStorage.getItem(ORDER_TABLE_PAGE_SIZE_KEY);
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 50;
  } catch {
    return 10;
  }
};

export const restorePersistedColumns = (
  baseColumns: CommonColumnConfig[],
  entityKey: string,
) => {
  let columns = baseColumns.map((column) => ({ ...column }));

  try {
    const savedVisibility = localStorage.getItem(
      getOrderTableColumnsKey(entityKey),
    );
    if (savedVisibility) {
      const parsed: Array<{ field: string; visible: boolean }> =
        JSON.parse(savedVisibility);
      columns = columns.map((column) => {
        const savedColumn = parsed.find((item) => item.field === column.field);
        return savedColumn
          ? { ...column, visible: savedColumn.visible }
          : column;
      });
    }
  } catch {
    // ignore invalid saved visibility
  }

  try {
    const savedOrder = localStorage.getItem(
      getOrderTableColumnOrderKey(entityKey),
    );
    if (savedOrder) {
      const order: string[] = JSON.parse(savedOrder);
      columns = [...columns].sort((a, b) => {
        const aIndex = order.indexOf(a.field);
        const bIndex = order.indexOf(b.field);

        if (aIndex === -1 && bIndex === -1) return 0;
        if (aIndex === -1) return 1;
        if (bIndex === -1) return -1;
        return aIndex - bIndex;
      });
    }
  } catch {
    // ignore invalid saved order
  }

  return columns;
};

export const hasOrderPermission = (
  currentUserRole: string | null | undefined,
  permissions: string[] | null | undefined,
  permission: "order:create" | "order:read" | "order:update" | "order:delete",
) => {
  if (
    currentUserRole === "super_admin" ||
      currentUserRole === "admin" ||
      permissions?.includes("*") ||
      permissions?.includes(permission)
  ) {
    return true;
  }
  if (permission === "order:read" && permissions?.includes("order:read:own")) {
    return true;
  }
  if (permission === "order:update" && permissions?.includes("order:update:own")) {
    return true;
  }
  return false;
};

export const uploadOrderDocuments = async ({
  files,
  orderId,
  projectId,
}: UploadOrderDocumentsParams) => {
  if (!files.length) return [];

  return Promise.all(
    files.map((file) =>
      uploadDocumentFile({
        file,
        order_id: orderId,
        project_id: projectId ?? undefined,
      }),
    ),
  );
};
