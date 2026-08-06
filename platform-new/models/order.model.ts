import type {
  CreateOrderItemInput,
  Order,
  OrderFilters,
  OrderDispatchInsights,
  OrderItem,
  OrderSummary,
  UpdateOrderItemInput,
} from "../types";
import { OrderStatus } from "../enums/order.enum";
 
const ALLOWED_SORT_COLUMNS = new Set([
  "company_name",
  "project_name",
  "created_at",
  "updated_at",
  "order_date",
  "po_number",
  "so_code",
  "docket_number",
  "status",
  "expected_dispatch_date",
  "actual_dispatch_date",
  "total_order_amount",
]);
 
const ORDER_SELECT_COLUMNS = `
  o.id,
  o.company_id,
  c.name AS company_name,
  o.project_id,
  p.name AS project_name,
  o.sales_person_id,
  sp.full_name AS sales_person_name,
  o.po_number,
  o.so_code,
  o.docket_number,
  o.status,
  o.files,
  o.order_date,
  o.expected_dispatch_date,
  o.actual_dispatch_date,
  o.inventory_type_id,
  o.subtotal_amount,
  o.cgst_percent,
  o.sgst_percent,
  o.cgst_amount,
  o.sgst_amount,
  o.total_order_amount,
  o.created_at,
  o.created_by,
  cb.full_name AS created_by_name,
  o.updated_at,
  o.updated_by,
  ub.full_name AS updated_by_name
`;
 
const ORDER_JOINS = `
  LEFT JOIN companies c ON c.id = o.company_id
  LEFT JOIN projects p ON p.id = o.project_id
  LEFT JOIN users cb ON cb.id = o.created_by
  LEFT JOIN users ub ON ub.id = o.updated_by
  LEFT JOIN users sp ON sp.id = o.sales_person_id
`;

const ORDER_SERIAL_SORT_MAP: Record<string, string> = {
  created_at: 'oi.created_at',
  order_date: 'o.order_date',
  quantity: 'oi.quantity',
  unit_price: 'oi.unit_price',
  total_price: 'oi.total_price',
  po_number: 'o.po_number',
};
 
const ORDER_UPDATABLE_FIELDS = {
  company_id: "company_id",
  project_id: "project_id",
  sales_person_id: "sales_person_id",
  po_number: "po_number",
  so_code: "so_code",
  docket_number: "docket_number",
  status: "status",
  files: "files",
  order_date: "order_date",
  expected_dispatch_date: "expected_dispatch_date",
  actual_dispatch_date: "actual_dispatch_date",
  cgst_percent: "cgst_percent",
  sgst_percent: "sgst_percent",
  inventory_type_id: "inventory_type_id",
} as const;
 
const CACHE_TTL = 150;
 
type OrderUpdateData = {
  company_id?: string | null;
  project_id?: string | null;
  sales_person_id?: string | null;
  po_number?: string | null;
  so_code?: string | null;
  docket_number?: string | null;
  status?: OrderStatus;
  files?: string[];
  order_date?: string | null;
  expected_dispatch_date?: string | null;
  actual_dispatch_date?: string | null;
  inventory_type_id?: string | null;
  cgst_percent?: number;
  sgst_percent?: number;
  items?: CreateOrderItemInput[];
  updated_by: string;
  allow_negative_stock?: boolean;
};
 
type InventoryDelta = {
  inventory_id: string;
  quantity: number;
};
 
const makeOrderModel = ({ Database, uuidv7, cacheGet, cacheSet, cacheDel }: any) => {
  const toMoney = (value: number) => Number(value.toFixed(2));

  const toIsoDateOnly = (value: unknown) => {
    if (!value) return null;
    const raw = String(value).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
    const date = new Date(value as any);
    if (Number.isNaN(date.getTime())) return null;
    return date.toISOString().slice(0, 10);
  };

  const toLocalDateOnly = (value: unknown, timeZone: string) => {
    if (!value) return null;
    const raw = String(value).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
    const date =
      value instanceof Date
        ? value
        : (() => {
            const parsed = new Date(value as any);
            return Number.isNaN(parsed.getTime()) ? null : parsed;
          })();
    if (!date) return null;

    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: timeZone || "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    return formatter.format(date);
  };

  const parseIsoDateOnly = (value: unknown) => {
    const raw = String(value ?? "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
    const parsed = new Date(`${raw}T00:00:00.000Z`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  };
 
  const calculateItemTotal = (item: Pick<CreateOrderItemInput, "quantity" | "unit_price">) =>
    toMoney(Number(item.quantity) * Number(item.unit_price));
 
  const calculateSubtotal = (items: Array<Pick<OrderItem, "total_price"> | Pick<CreateOrderItemInput, "quantity" | "unit_price">>) =>
    toMoney(items.reduce((sum, item) => {
      if ("total_price" in item) {
        return sum + Number(item.total_price);
      }
      return sum + calculateItemTotal(item);
    }, 0));

  const calculateTaxAmount = (subtotal: number, percent = 0) =>
    toMoney(Number(subtotal) * (Number(percent) / 100));

  const calculateOrderTotal = (subtotal: number, cgstAmount = 0, sgstAmount = 0) =>
    toMoney(Number(subtotal) + Number(cgstAmount) + Number(sgstAmount));

  const buildWhereClause = (filters: OrderFilters = {}) => {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let index = 1;

    if (filters.company_id) {
      conditions.push(`o.company_id = $${index}`);
      values.push(filters.company_id);
      index++;
    }

    if (filters.company_name) {
      conditions.push(`COALESCE(c.name, '') ILIKE $${index}`);
      values.push(`%${filters.company_name}%`);
      index++;
    }

    if (filters.project_id) {
      if (Array.isArray(filters.project_id)) {
        conditions.push(`o.project_id = ANY($${index})`);
        values.push(filters.project_id);
      } else {
        conditions.push(`o.project_id = $${index}`);
        values.push(filters.project_id);
      }
      index++;
    }

    if (filters.project_name) {
      conditions.push(`COALESCE(p.name, '') ILIKE $${index}`);
      values.push(`%${filters.project_name}%`);
      index++;
    }

    if (filters.sales_person_name) {
      conditions.push(`COALESCE(sp.full_name, '') ILIKE $${index}`);
      values.push(`%${filters.sales_person_name}%`);
      index++;
    }

    if (filters.inventory_type_id) {
      conditions.push(`o.inventory_type_id = $${index}`);
      values.push(filters.inventory_type_id);
      index++;
    }

    if (filters.status) {
      conditions.push(`o.status = $${index}`);
      values.push(filters.status);
      index++;
    }

    if (filters.created_by) {
      conditions.push(`o.created_by = $${index}`);
      values.push(filters.created_by);
      index++;
    }

    if (typeof filters.has_expected_dispatch_date === "boolean") {
      conditions.push(
        filters.has_expected_dispatch_date
          ? "o.expected_dispatch_date IS NOT NULL"
          : "o.expected_dispatch_date IS NULL"
      );
    }

    if (typeof filters.has_actual_dispatch_date === "boolean") {
      conditions.push(
        filters.has_actual_dispatch_date
          ? "o.actual_dispatch_date IS NOT NULL"
          : "o.actual_dispatch_date IS NULL"
      );
    }

    if (filters.order_date_from) {
      conditions.push(`o.order_date >= $${index}`);
      values.push(filters.order_date_from);
      index++;
    }

    if (filters.order_date_to) {
      conditions.push(`o.order_date <= $${index}`);
      values.push(filters.order_date_to);
      index++;
    }

    if (filters.expected_dispatch_date_from) {
      conditions.push(`o.expected_dispatch_date >= $${index}`);
      values.push(filters.expected_dispatch_date_from);
      index++;
    }

    if (filters.expected_dispatch_date_to) {
      conditions.push(`o.expected_dispatch_date <= $${index}`);
      values.push(filters.expected_dispatch_date_to);
      index++;
    }

    if (filters.actual_dispatch_date_from) {
      conditions.push(`o.actual_dispatch_date >= $${index}`);
      values.push(filters.actual_dispatch_date_from);
      index++;
    }

    if (filters.actual_dispatch_date_to) {
      conditions.push(`o.actual_dispatch_date <= $${index}`);
      values.push(filters.actual_dispatch_date_to);
      index++;
    }

    if (filters.search) {
      conditions.push(`(
        COALESCE(o.po_number, '') ILIKE $${index}
        OR COALESCE(o.so_code, '') ILIKE $${index}
        OR COALESCE(o.docket_number, '') ILIKE $${index}
        OR COALESCE(o.status::text, '') ILIKE $${index}
        OR COALESCE(p.name, '') ILIKE $${index}
        OR COALESCE(c.name, '') ILIKE $${index}
      )`);
      values.push(`%${filters.search}%`);
      index++;
    }

    if (filters.own_user_id) {
      conditions.push(`(o.created_by = $${index} OR o.sales_person_id = $${index})`);
      values.push(filters.own_user_id);
      index++;
    }

    return {
      whereClause: conditions.length ? `WHERE ${conditions.join(" AND ")}` : "",
      values,
      nextIndex: index,
    };
  };
 
  const mapOrderRow = (row: Record<string, unknown>): Order => row as any;
 
  const mapItemRow = (row: Record<string, unknown>): OrderItem => row as any;
 
  const toInventoryDeltas = (
    items: Array<{ inventory_id?: string | null; quantity: number }>,
    multiplier: 1 | -1
  ): InventoryDelta[] =>
    items
      .filter((item) => typeof item.inventory_id === "string" && item.inventory_id)
      .map((item) => ({
        inventory_id: item.inventory_id as string,
        quantity: Number(item.quantity) * multiplier,
      }));
 
  const applyInventoryDeltas = async (
    deltas: InventoryDelta[],
    updatedBy?: string | null,
    transaction?: any,
    options?: { allowNegativeStock?: boolean }
  ) => {
    if (!deltas.length) return;
 
    const aggregatedDeltas = new Map<string, number>();
    for (const delta of deltas) {
      aggregatedDeltas.set(
        delta.inventory_id,
        (aggregatedDeltas.get(delta.inventory_id) ?? 0) + Number(delta.quantity)
      );
    }
 
    const inventoryIds = Array.from(aggregatedDeltas.keys());
    const stockResult = await Database.query(
      `SELECT id, stock
       FROM inventory
       WHERE id = ANY($1::uuid[])
       FOR UPDATE`,
      [inventoryIds],
      transaction
    );
 
    const stockMap = new Map<string, number>(
      stockResult.rows.map((row: Record<string, unknown>) => [
        row.id as string,
        Number(row.stock ?? 0),
      ])
    );
 
    if (stockMap.size !== inventoryIds.length) {
      const missingId = inventoryIds.find((inventoryId) => !stockMap.has(inventoryId));
      const error = new Error(`Inventory item not found: ${missingId ?? "unknown"}`);
      (error as any).code = "23503";
      (error as any).constraint = "order_items_inventory_id_fkey";
      throw error;
    }
 
    const now = new Date();
 
    for (const inventoryId of inventoryIds) {
      const currentStock = stockMap.get(inventoryId) ?? 0;
      const delta = aggregatedDeltas.get(inventoryId) ?? 0;
      const nextStock = currentStock + delta;

 
      await Database.query(
        `UPDATE inventory
         SET stock = $1,
             updated_at = $2,
             updated_by = $3
         WHERE id = $4`,
        [nextStock, now, updatedBy ?? null, inventoryId],
        transaction
      );
    }
  };
 
  const getItemsByOrderId = async (orderId: string, transaction?: any): Promise<OrderItem[]> => {
    const result = await Database.query(
      `SELECT
         oi.id,
         oi.order_id,
         oi.inventory_id,
         oi.custom_item_name,
         oi.serial_number,
         oi.quantity,
         oi.unit_price,
         oi.total_price,
         oi.created_at,
         CASE WHEN i.id IS NULL THEN NULL ELSE to_jsonb(i) END AS inventory
       FROM order_items oi
       LEFT JOIN inventory i ON i.id = oi.inventory_id
       WHERE oi.order_id = $1
       ORDER BY oi.created_at ASC`,
      [orderId],
      transaction
    );
 
    return result.rows.map((row: Record<string, unknown>) => mapItemRow(row));
  };
 
  const getItemsByOrderIds = async (
    orderIds: string[],
    transaction?: any
  ): Promise<Map<string, OrderItem[]>> => {
    const itemsByOrderId = new Map<string, OrderItem[]>();
 
    if (!orderIds.length) {
      return itemsByOrderId;
    }
 
    const result = await Database.query(
      `SELECT
         oi.id,
         oi.order_id,
         oi.inventory_id,
         oi.custom_item_name,
         oi.serial_number,
         oi.quantity,
         oi.unit_price,
         oi.total_price,
         oi.created_at,
         CASE WHEN i.id IS NULL THEN NULL ELSE to_jsonb(i) END AS inventory
       FROM order_items oi
       LEFT JOIN inventory i ON i.id = oi.inventory_id
       WHERE oi.order_id = ANY($1::uuid[])
       ORDER BY oi.created_at ASC`,
      [orderIds],
      transaction
    );
 
    for (const row of result.rows) {
      const item = mapItemRow(row as Record<string, unknown>);
      const existingItems = itemsByOrderId.get(item.order_id) ?? [];
      existingItems.push(item);
      itemsByOrderId.set(item.order_id, existingItems);
    }
 
    return itemsByOrderId;
  };
 
  const syncOrderTotal = async (orderId: string, updatedBy?: string | null, transaction?: any) => {
    const items = await getItemsByOrderId(orderId, transaction);
    const subtotal = calculateSubtotal(items);
    const taxResult = await Database.query(
      `SELECT cgst_percent, sgst_percent
       FROM orders
       WHERE id = $1
       FOR UPDATE`,
      [orderId],
      transaction
    );
    const cgstPercent = Number(taxResult.rows[0]?.cgst_percent ?? 0);
    const sgstPercent = Number(taxResult.rows[0]?.sgst_percent ?? 0);
    const cgstAmount = calculateTaxAmount(subtotal, cgstPercent);
    const sgstAmount = calculateTaxAmount(subtotal, sgstPercent);
    const total = calculateOrderTotal(subtotal, cgstAmount, sgstAmount);
    const now = new Date();
 
    await Database.query(
      `UPDATE orders
       SET subtotal_amount = $1,
           cgst_amount = $2,
           sgst_amount = $3,
           total_order_amount = $4,
           updated_at = $5,
           updated_by = COALESCE($6, updated_by)
       WHERE id = $7`,
      [subtotal, cgstAmount, sgstAmount, total, now, updatedBy ?? null, orderId],
      transaction
    );
 
    return total;
  };
 
  const findById = async (id: string): Promise<Order | null> => {
    const cacheKey = `order:${id}`;
    const cached = await cacheGet(cacheKey);
    if (cached) {
      return cached as Order;
    }
 
    const result = await Database.query(
      `SELECT ${ORDER_SELECT_COLUMNS}
       FROM orders o
       ${ORDER_JOINS}
       WHERE o.id = $1`,
      [id]
    );
 
    if (!result.rows[0]) return null;
 
    const order = mapOrderRow(result.rows[0]);
    order.items = await getItemsByOrderId(id);
 
    await cacheSet(cacheKey, order, CACHE_TTL);
    return order;
  };

  const hasOrdersByProjectId = async (projectId: string): Promise<boolean> => {
    const result = await Database.query(
      `SELECT EXISTS(
         SELECT 1
         FROM orders
         WHERE project_id = $1
       ) AS has_orders`,
      [projectId]
    );

    return Boolean(result.rows[0]?.has_orders);
  };
 
  const create = async (data: {
    company_id?: string | null;
    project_id?: string | null;
    sales_person_id?: string | null;
    po_number?: string | null;
    so_code?: string | null;
    docket_number?: string | null;
    status?: OrderStatus;
    files?: string[];
    order_date?: string | null;
    expected_dispatch_date?: string | null;
    actual_dispatch_date?: string | null;
    inventory_type_id?: string | null;
    allow_negative_stock?: boolean;
    cgst_percent?: number;
    sgst_percent?: number;
    items: CreateOrderItemInput[];
    created_by: string;
  }): Promise<Order | null> => {
    const transaction = await Database.beginTransaction();
 
    try {
      const now = new Date();
      const id = uuidv7();
      const subtotalAmount = calculateSubtotal(data.items);
      const cgstPercent = toMoney(Number(data.cgst_percent ?? 0));
      const sgstPercent = toMoney(Number(data.sgst_percent ?? 0));
      const cgstAmount = calculateTaxAmount(subtotalAmount, cgstPercent);
      const sgstAmount = calculateTaxAmount(subtotalAmount, sgstPercent);
      const totalOrderAmount = calculateOrderTotal(subtotalAmount, cgstAmount, sgstAmount);
      await applyInventoryDeltas(
        toInventoryDeltas(data.items, -1),
        data.created_by,
        transaction,
        { allowNegativeStock: data.allow_negative_stock === true }
      );
 
      await Database.query(
        `INSERT INTO orders (
          id,
          company_id,
          project_id,
          sales_person_id,
          po_number,
          so_code,
          docket_number,
          status,
          files,
          order_date,
          expected_dispatch_date,
          actual_dispatch_date,
          inventory_type_id,
          subtotal_amount,
          cgst_percent,
          sgst_percent,
          cgst_amount,
          sgst_amount,
          total_order_amount,
          created_at,
          created_by,
          updated_at,
          updated_by
        )
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23)`,
        [
          id,
          data.company_id ?? null,
          data.project_id ?? null,
          data.sales_person_id ?? null,
          data.po_number ?? null,
          data.so_code ?? null,
          data.docket_number ?? null,
          data.status ?? OrderStatus.CREATED,
          data.files ?? [],
          data.order_date ?? null,
          data.expected_dispatch_date ?? null,
          data.actual_dispatch_date ?? null,
          data.inventory_type_id ?? null,
          subtotalAmount,
          cgstPercent,
          sgstPercent,
          cgstAmount,
          sgstAmount,
          totalOrderAmount,
          now,
          data.created_by,
          null,
          null,
        ],
        transaction
      );
 
      for (const item of data.items) {
        await Database.query(
          `INSERT INTO order_items (
            id,
            order_id,
            inventory_id,
            custom_item_name,
            serial_number,
            quantity,
            unit_price,
            total_price,
            created_at
          )
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          [
            uuidv7(),
            id,
            item.inventory_id ?? null,
            item.custom_item_name ?? null,
            item.serial_number ?? null,
            item.quantity,
            toMoney(Number(item.unit_price)),
            calculateItemTotal(item),
            now,
          ],
          transaction
        );
      }
 
      await Database.commitTransaction(transaction);
      await cacheDel(`order:${id}`);
      return findById(id);
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }
  };
 
  const update = async (
    id: string,
    data: OrderUpdateData
  ): Promise<Order | null> => {
    const transaction = await Database.beginTransaction();
 
    try {
      const fields: string[] = [];
      const values: unknown[] = [];
      let index = 1;
      const updatableKeys = Object.keys(ORDER_UPDATABLE_FIELDS) as Array<keyof typeof ORDER_UPDATABLE_FIELDS>;
 
      for (const key of updatableKeys) {
        if (data[key] !== undefined) {
          fields.push(`${ORDER_UPDATABLE_FIELDS[key]} = $${index}`);
          values.push(data[key] ?? null);
          index++;
        }
      }
 
      fields.push(`updated_at = $${index}`);
      values.push(new Date());
      index++;
 
      fields.push(`updated_by = $${index}`);
      values.push(data.updated_by);
      index++;
 
      if (fields.length) {
        values.push(id);
        await Database.query(
          `UPDATE orders
           SET ${fields.join(", ")}
           WHERE id = $${index}`,
          values,
          transaction
        );
      }
 
      if (Array.isArray(data.items)) {
        const existingItems = await getItemsByOrderId(id, transaction);
        await applyInventoryDeltas(toInventoryDeltas(existingItems, 1), data.updated_by, transaction);
        await applyInventoryDeltas(
          toInventoryDeltas(data.items, -1),
          data.updated_by,
          transaction,
          { allowNegativeStock: data.allow_negative_stock === true }
        );
 
        await Database.query(
          `DELETE FROM order_items
           WHERE order_id = $1`,
          [id],
          transaction
        );
 
        const now = new Date();
        for (const item of data.items) {
          await Database.query(
            `INSERT INTO order_items (
              id,
              order_id,
              inventory_id,
              custom_item_name,
              serial_number,
              quantity,
              unit_price,
              total_price,
              created_at
            )
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
            [
              uuidv7(),
              id,
              item.inventory_id ?? null,
              item.custom_item_name ?? null,
              item.serial_number ?? null,
              item.quantity,
              toMoney(Number(item.unit_price)),
              calculateItemTotal(item),
              now,
            ],
            transaction
          );
        }
      }
 
      await syncOrderTotal(id, data.updated_by, transaction);
      await Database.commitTransaction(transaction);
      await cacheDel(`order:${id}`);
      return findById(id);
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }
  };
 
  const addItems = async (
    orderId: string,
    items: CreateOrderItemInput[],
    updatedBy?: string,
    allowNegativeStock?: boolean
  ): Promise<Order | null> => {
    const transaction = await Database.beginTransaction();
 
    try {
      const now = new Date();
      await applyInventoryDeltas(
        toInventoryDeltas(items, -1),
        updatedBy ?? null,
        transaction,
        { allowNegativeStock: allowNegativeStock === true }
      );
      for (const item of items) {
        await Database.query(
          `INSERT INTO order_items (
            id,
            order_id,
            inventory_id,
            custom_item_name,
            serial_number,
            quantity,
            unit_price,
            total_price,
            created_at
          )
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          [
            uuidv7(),
            orderId,
            item.inventory_id ?? null,
            item.custom_item_name ?? null,
            item.serial_number ?? null,
            item.quantity,
            toMoney(Number(item.unit_price)),
            calculateItemTotal(item),
            now,
          ],
          transaction
        );
      }
 
      await syncOrderTotal(orderId, updatedBy ?? null, transaction);
      await Database.commitTransaction(transaction);
      await cacheDel(`order:${orderId}`);
      return findById(orderId);
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }
  };
 
  const findItemById = async (orderId: string, itemId: string, transaction?: any): Promise<OrderItem | null> => {
    const result = await Database.query(
      `SELECT
         oi.id,
         oi.order_id,
         oi.inventory_id,
         oi.custom_item_name,
         oi.serial_number,
         oi.quantity,
         oi.unit_price,
         oi.total_price,
         oi.created_at,
         CASE WHEN i.id IS NULL THEN NULL ELSE to_jsonb(i) END AS inventory
       FROM order_items oi
       LEFT JOIN inventory i ON i.id = oi.inventory_id
       WHERE oi.order_id = $1
         AND oi.id = $2`,
      [orderId, itemId],
      transaction
    );
 
    if (!result.rows[0]) return null;
    return mapItemRow(result.rows[0]);
  };
 
  const updateItem = async (
    orderId: string,
    itemId: string,
    data: UpdateOrderItemInput,
    updatedBy?: string,
    allowNegativeStock?: boolean
  ): Promise<Order | null> => {
    const transaction = await Database.beginTransaction();
 
    try {
      const existing = await findItemById(orderId, itemId, transaction);
      if (!existing) {
        await Database.rollbackTransaction(transaction);
        return null;
      }
 
      const nextQuantity = data.quantity ?? existing.quantity;
      const nextUnitPrice = data.unit_price ?? existing.unit_price;
      const nextInventoryId = data.inventory_id ?? existing.inventory_id ?? null;
      const nextCustomItemName = data.custom_item_name ?? existing.custom_item_name ?? null;
      const nextSerialNumber = data.serial_number ?? existing.serial_number ?? null;
      const inventoryDeltas: InventoryDelta[] = [];
 
      if (existing.inventory_id) {
        inventoryDeltas.push({
          inventory_id: existing.inventory_id,
          quantity: existing.quantity,
        });
      }
 
      if (nextInventoryId) {
        inventoryDeltas.push({
          inventory_id: nextInventoryId,
          quantity: -nextQuantity,
        });
      }
 
      await applyInventoryDeltas(
        inventoryDeltas,
        updatedBy ?? null,
        transaction,
        { allowNegativeStock: allowNegativeStock === true }
      );
 
      await Database.query(
        `UPDATE order_items
         SET inventory_id = $1,
             custom_item_name = $2,
             serial_number = $3,
             quantity = $4,
             unit_price = $5,
             total_price = $6
         WHERE id = $7
           AND order_id = $8`,
        [
          nextInventoryId,
          nextCustomItemName,
          nextSerialNumber,
          nextQuantity,
          toMoney(Number(nextUnitPrice)),
          calculateItemTotal({ quantity: nextQuantity, unit_price: nextUnitPrice }),
          itemId,
          orderId,
        ],
        transaction
      );
 
      await syncOrderTotal(orderId, updatedBy ?? null, transaction);
      await Database.commitTransaction(transaction);
      await cacheDel(`order:${orderId}`);
      return findById(orderId);
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }
  };
 
  const deleteItem = async (
    orderId: string,
    itemId: string,
    updatedBy?: string | null
  ): Promise<Order | null> => {
    const transaction = await Database.beginTransaction();
 
    try {
      const existing = await findItemById(orderId, itemId, transaction);
      if (!existing) {
        await Database.rollbackTransaction(transaction);
        return null;
      }
 
      await applyInventoryDeltas(
        toInventoryDeltas([{ inventory_id: existing.inventory_id, quantity: existing.quantity }], 1),
        updatedBy ?? null,
        transaction
      );
 
      await Database.query(
        `DELETE FROM order_items
         WHERE id = $1
           AND order_id = $2`,
        [itemId, orderId],
        transaction
      );
 
      await syncOrderTotal(orderId, updatedBy ?? null, transaction);
      await Database.commitTransaction(transaction);
      await cacheDel(`order:${orderId}`);
      return findById(orderId);
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }
  };
 
  const deleteById = async (id: string, updatedBy?: string | null): Promise<boolean> => {
    const transaction = await Database.beginTransaction();
 
    try {
      const existingItems = await getItemsByOrderId(id, transaction);
      await applyInventoryDeltas(toInventoryDeltas(existingItems, 1), updatedBy ?? null, transaction);
 
      const result = await Database.query(
        `DELETE FROM orders
         WHERE id = $1
         RETURNING id`,
        [id],
        transaction
      );
 
      if (!result.rows[0]) {
        await Database.rollbackTransaction(transaction);
        return false;
      }
 
      await Database.commitTransaction(transaction);
      await cacheDel(`order:${id}`);
      return true;
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }
  };
 
  const findAll = async (filters: OrderFilters): Promise<{ orders: Order[]; total: number }> => {
    const { whereClause, values, nextIndex } = buildWhereClause(filters);
    const requestedSortBy = typeof filters.sortBy === "string" ? filters.sortBy : "created_at";
    const sortBy = ALLOWED_SORT_COLUMNS.has(requestedSortBy) ? requestedSortBy : "created_at";
    const sortOrder = filters.sortOrder === "asc" ? "asc" : "desc";
    const limit = Math.min(filters.limit ?? 20, 100);
    const page = Math.max(filters.page ?? 1, 1);
    const offset = (page - 1) * limit;
 
    const [countResult, dataResult] = await Promise.all([
      Database.query(
        `SELECT COUNT(o.id)::int AS total
         FROM orders o
         ${ORDER_JOINS}
         ${whereClause}`,
        values
      ),
      Database.query(
        `SELECT ${ORDER_SELECT_COLUMNS}
         FROM orders o
         ${ORDER_JOINS}
         ${whereClause}
         ORDER BY ${sortBy === "company_name" || sortBy === "project_name" ? sortBy : `o.${sortBy}`} ${sortOrder}
         LIMIT $${nextIndex}
         OFFSET $${nextIndex + 1}`,
        [...values, limit, offset]
      ),
    ]);
 
    const orders: Order[] = dataResult.rows.map((row: Record<string, unknown>) => mapOrderRow(row));
    const orderIds = orders.map((order: Order) => order.id);
    const itemsByOrderId = await getItemsByOrderIds(orderIds);
 
    for (const order of orders) {
      order.items = itemsByOrderId.get(order.id) ?? [];
    }
 
    return {
      orders,
      total: Number(countResult.rows[0]?.total ?? 0),
    };
  };

  const getSummary = async (
    filters: OrderFilters = {},
  ): Promise<OrderSummary> => {
    const { whereClause, values } = buildWhereClause(filters);

    const [summaryResult, statusResult, projectResult] = await Promise.all([
      Database.query(
        `SELECT
           COUNT(*)::int AS total,
           COALESCE(SUM(o.total_order_amount), 0)::numeric AS total_amount,
           COUNT(*) FILTER (WHERE NULLIF(BTRIM(COALESCE(o.po_number, '')), '') IS NOT NULL)::int AS with_po_number,
           COUNT(*) FILTER (WHERE o.expected_dispatch_date IS NOT NULL)::int AS with_expected_dispatch_date,
           COUNT(*) FILTER (WHERE o.actual_dispatch_date IS NOT NULL OR o.status IN ('dispatch', 'client_received'))::int AS with_actual_dispatch_date,
           COUNT(*) FILTER (WHERE o.actual_dispatch_date IS NULL AND o.status NOT IN ('dispatch', 'client_received'))::int AS pending_dispatch_count,
           COALESCE(SUM(o.total_order_amount) FILTER (WHERE o.actual_dispatch_date IS NULL AND o.status NOT IN ('dispatch', 'client_received')), 0)::numeric AS pending_dispatch_amount,
           COALESCE(SUM(o.total_order_amount) FILTER (WHERE o.actual_dispatch_date IS NOT NULL OR o.status IN ('dispatch', 'client_received')), 0)::numeric AS dispatched_amount
         FROM orders o
         LEFT JOIN companies c ON c.id = o.company_id
         LEFT JOIN projects p ON p.id = o.project_id
         LEFT JOIN users sp ON sp.id = o.sales_person_id
         ${whereClause}`,
        values
      ),
      Database.query(
        `SELECT
           o.status,
           COUNT(*)::int AS total
         FROM orders o
         LEFT JOIN companies c ON c.id = o.company_id
         LEFT JOIN projects p ON p.id = o.project_id
         LEFT JOIN users sp ON sp.id = o.sales_person_id
         ${whereClause}
         GROUP BY o.status`,
        values
      ),
      Database.query(
        `SELECT
           o.project_id,
           COALESCE(p.name, 'Unassigned') AS project_name,
           COUNT(*)::int AS total,
           COALESCE(SUM(o.total_order_amount), 0)::numeric AS total_amount
         FROM orders o
         LEFT JOIN companies c ON c.id = o.company_id
         LEFT JOIN projects p ON p.id = o.project_id
         LEFT JOIN users sp ON sp.id = o.sales_person_id
         ${whereClause}
         GROUP BY o.project_id, p.name
         ORDER BY total_amount DESC, total DESC, project_name ASC`,
        values
      ),
    ]);

    const summary = summaryResult.rows[0] ?? {
      total: 0,
      total_amount: 0,
      with_po_number: 0,
      with_expected_dispatch_date: 0,
      with_actual_dispatch_date: 0,
      pending_dispatch_count: 0,
      pending_dispatch_amount: 0,
      dispatched_amount: 0,
    };

    return {
      total: Number(summary.total ?? 0),
      total_amount: Number(summary.total_amount ?? 0),
      with_po_number: Number(summary.with_po_number ?? 0),
      with_expected_dispatch_date: Number(summary.with_expected_dispatch_date ?? 0),
      with_actual_dispatch_date: Number(summary.with_actual_dispatch_date ?? 0),
      pending_dispatch_count: Number(summary.pending_dispatch_count ?? 0),
      pending_dispatch_amount: Number(summary.pending_dispatch_amount ?? 0),
      dispatched_amount: Number(summary.dispatched_amount ?? 0),
      by_status: statusResult.rows.reduce((acc: Record<string, number>, row: Record<string, unknown>) => {
        const status = String(row.status ?? "");
        if (status) {
          acc[status] = Number(row.total ?? 0);
        }
        return acc;
      }, {}),
      by_project: projectResult.rows.map((row: Record<string, unknown>) => ({
        project_id: (row.project_id as string | null) ?? null,
        project_name: (row.project_name as string | null) ?? null,
        total: Number(row.total ?? 0),
        total_amount: Number(row.total_amount ?? 0),
      })),
    };
  };

	  const getDispatchInsights = async (
	    dashboardFilters: Record<string, any> = {},
	    options: { localDate?: string; timeZone?: string; limit?: number } = {},
	  ): Promise<OrderDispatchInsights> => {
    const limit = Math.min(Number(options.limit ?? 20), 50);
    const localDate = String(options.localDate ?? "").trim();
    const localDateParsed = parseIsoDateOnly(localDate) ?? new Date();
    const localDateKey = toIsoDateOnly(localDateParsed) ?? new Date().toISOString().slice(0, 10);
    const last7StartDate = new Date(localDateParsed);
    last7StartDate.setUTCDate(last7StartDate.getUTCDate() - 6);
    const last7StartKey = toIsoDateOnly(last7StartDate) ?? localDateKey;

	    const oneMonthAhead = new Date(localDateParsed);
	    oneMonthAhead.setUTCDate(oneMonthAhead.getUTCDate() + 30);
	    const oneMonthAheadKey = toIsoDateOnly(oneMonthAhead) ?? localDateKey;

    const orderFilters: OrderFilters = {};
    if (dashboardFilters?.project_id) {
      orderFilters.project_id = String(dashboardFilters.project_id);
    }
    if (dashboardFilters?.company_id) {
      orderFilters.company_id = String(dashboardFilters.company_id);
    }
    if (dashboardFilters?.status) {
      orderFilters.status = dashboardFilters.status;
    }
    if (dashboardFilters?.own_user_id) {
      orderFilters.own_user_id = String(dashboardFilters.own_user_id);
    }

    const { whereClause, values } = buildWhereClause(orderFilters);
	    const scopedWhereClause = whereClause || "WHERE TRUE";
	    const localIdx = values.length + 1;
	    const oneMonthIdx = values.length + 2;
	    const last7StartIdx = values.length + 3;
	    const baseParams = [...values];

	    const countsResult = await Database.query(
	      `SELECT
	         COUNT(*) FILTER (WHERE o.actual_dispatch_date IS NOT NULL)::int AS dispatched_count,
	         COUNT(*) FILTER (
	           WHERE o.actual_dispatch_date IS NULL
	             AND o.expected_dispatch_date IS NOT NULL
		             AND o.expected_dispatch_date::date >= $${localIdx}
		             AND o.expected_dispatch_date::date <= $${oneMonthIdx}
	        )::int AS expected_within_1_month_count
	         ,
	         COUNT(*) FILTER (
	           WHERE o.actual_dispatch_date IS NULL
	             AND o.expected_dispatch_date IS NOT NULL
             AND o.order_date IS NOT NULL
             AND o.order_date::date >= $${last7StartIdx}
             AND o.order_date::date <= $${localIdx}
         )::int AS last7days_pending_with_expected_count
	       FROM orders o
	       ${ORDER_JOINS}
	       ${scopedWhereClause}`,
	      [...baseParams, localDateKey, oneMonthAheadKey, last7StartKey],
	    );

    const countsRow = countsResult.rows[0] ?? {};

    const itemSelect = `
      SELECT
        o.id,
        o.po_number,
        o.actual_dispatch_date,
        o.expected_dispatch_date,
        o.order_date
      FROM orders o
      ${ORDER_JOINS}
      ${scopedWhereClause}
    `;

	    const expectedWithin1MonthResult = await Database.query(
	      `${itemSelect}
	       AND o.actual_dispatch_date IS NULL
	       AND o.expected_dispatch_date IS NOT NULL
		       AND o.expected_dispatch_date::date >= $${localIdx}
		       AND o.expected_dispatch_date::date <= $${oneMonthIdx}
	       ORDER BY o.expected_dispatch_date ASC NULLS LAST
	       LIMIT ${limit}`,
	      [...baseParams, localDateKey, oneMonthAheadKey],
	    );

    const last7StartIdx2 = values.length + 1;
    const localIdx2 = values.length + 2;
    const last7DaysPendingWithExpectedResult = await Database.query(
      `${itemSelect}
       AND o.actual_dispatch_date IS NULL
       AND o.expected_dispatch_date IS NOT NULL
       AND o.order_date IS NOT NULL
       AND o.order_date::date >= $${last7StartIdx2}
       AND o.order_date::date <= $${localIdx2}
       ORDER BY o.order_date DESC NULLS LAST
       LIMIT ${limit}`,
      [...baseParams, last7StartKey, localDateKey],
    );

	    const mapInsightItem = (row: any) => ({
	      id: String(row.id ?? ""),
	      po_number: row.po_number ? String(row.po_number) : null,
	      actual_dispatch_date: toLocalDateOnly(row.actual_dispatch_date, String(options.timeZone ?? "")),
	      expected_dispatch_date: toLocalDateOnly(row.expected_dispatch_date, String(options.timeZone ?? "")),
	    });

	    return {
	      dispatched_count: Number(countsRow.dispatched_count ?? 0),
	      expected_within_1_month_count: Number(countsRow.expected_within_1_month_count ?? 0),
	      expected_within_1_month: expectedWithin1MonthResult.rows.map(mapInsightItem),
	      last7days_pending_with_expected_count: Number(
	        countsRow.last7days_pending_with_expected_count ?? 0,
	      ),
	      last7days_pending_with_expected: last7DaysPendingWithExpectedResult.rows.map(mapInsightItem),
	    };
	  };

  const listItemsBySerial = async (serialNumber: string, filters: Record<string, any> = {}) => {
    const conditions: string[] = ["oi.serial_number = $1"];
    const values: unknown[] = [serialNumber];
    let i = 2;

    if (filters.project_id) {
      conditions.push(`o.project_id = $${i}`);
      values.push(filters.project_id);
      i++;
    }

    if (filters.po_number) {
      conditions.push(`COALESCE(o.po_number, '') ILIKE $${i}`);
      values.push(`%${filters.po_number}%`);
      i++;
    }

    if (filters.order_date_from) {
      conditions.push(`o.order_date >= $${i}`);
      values.push(filters.order_date_from);
      i++;
    }

    if (filters.order_date_to) {
      conditions.push(`o.order_date <= $${i}`);
      values.push(filters.order_date_to);
      i++;
    }

    if (filters.own_user_id) {
      conditions.push(`(o.created_by = $${i} OR o.sales_person_id = $${i})`);
      values.push(filters.own_user_id);
      i++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const requestedSortBy = typeof filters.sortBy === 'string' ? filters.sortBy : undefined;
    const sortColumn = requestedSortBy && ORDER_SERIAL_SORT_MAP[requestedSortBy]
      ? ORDER_SERIAL_SORT_MAP[requestedSortBy]
      : 'oi.created_at';
    const sortOrder = filters.sortOrder === 'asc' ? 'asc' : 'desc';

    const limit = Math.min(Number(filters.limit ?? 20), 100);
    const page = Math.max(Number(filters.page ?? 1), 1);
    const offset = (page - 1) * limit;
    const paginationSql = ` LIMIT ${limit} OFFSET ${offset}`;

    const countResult = await Database.query(
      `SELECT COUNT(*)::int AS total
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       LEFT JOIN inventory i ON i.id = oi.inventory_id
       LEFT JOIN projects p ON p.id = o.project_id
       ${where}`,
      values
    );

    const result = await Database.query(
      `SELECT
         oi.id AS order_item_id,
         oi.order_id,
         oi.inventory_id,
         oi.custom_item_name,
         oi.serial_number,
         oi.quantity,
         oi.unit_price,
         oi.total_price,
         oi.created_at AS order_item_created_at,
         o.po_number,
         o.order_date,
         o.company_id,
         o.project_id,
         p.name AS project_name,
         i.name AS inventory_name,
         i.category AS inventory_category,
         i.model_number AS inventory_model_number,
         i.uom AS inventory_uom
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       LEFT JOIN inventory i ON i.id = oi.inventory_id
       LEFT JOIN projects p ON p.id = o.project_id
       ${where}
       ORDER BY ${sortColumn} ${sortOrder}
       ${paginationSql}`,
      values
    );

    return {
      items: result.rows.map((row: any) => ({
        order_item_id: row.order_item_id as string,
        order_id: row.order_id as string,
        inventory_id: row.inventory_id as string | null,
        custom_item_name: row.custom_item_name as string | null,
        serial_number: row.serial_number as string | null,
        quantity: Number(row.quantity),
        unit_price: Number(row.unit_price),
        total_price: Number(row.total_price),
        order_item_created_at: row.order_item_created_at as Date,
        po_number: row.po_number as string | null,
        order_date: row.order_date as Date | null,
        company_id: row.company_id as string | null,
        project_id: row.project_id as string | null,
        project_name: row.project_name as string | null,
        inventory_name: row.inventory_name as string | null,
        inventory_category: row.inventory_category as string | null,
        inventory_model_number: row.inventory_model_number as string | null,
        inventory_uom: row.inventory_uom as string | null,
      })),
      pagination: {
        page,
        limit,
        total: countResult.rows[0]?.total ?? 0,
      },
    };
  };
 
  const listProjects = async () => {
    const result = await Database.query(
      `SELECT
         p.id,
         p.name,
         p.company_id,
         c.name AS company_name,
         s.name AS stage_name
       FROM projects p
       LEFT JOIN companies c ON c.id = p.company_id
       LEFT JOIN stages s ON s.id = p.stage_id
       WHERE p.is_active = true
       ORDER BY p.name ASC`
    );
 
    return result.rows;
  };
 
  const listInventory = async (search?: string) => {
    const values: unknown[] = [];
    let whereClause = "";
 
    if (search) {
      whereClause = `WHERE CAST(to_jsonb(i) AS text) ILIKE $1`;
      values.push(`%${search}%`);
    }
 
    const result = await Database.query(
      `SELECT
         i.id,
         to_jsonb(i) AS inventory
       FROM inventory i
       ${whereClause}
       ORDER BY i.id ASC
       LIMIT 100`,
      values
    );
 
    return result.rows.map((row: Record<string, unknown>) => ({
      id: row.id as string,
      ...(row.inventory as Record<string, unknown>),
    }));
  };
 
  const getInventoryRecords = async (inventoryIds: string[]) => {
    if (!inventoryIds.length) return [];
 
    const result = await Database.query(
      `SELECT
         i.id,
         to_jsonb(i) AS inventory
       FROM inventory i
       WHERE i.id = ANY($1::uuid[])`,
      [inventoryIds]
    );
 
    return result.rows.map((row: Record<string, unknown>) => ({
      id: row.id as string,
      inventory: row.inventory as Record<string, unknown>,
    }));
  };
 
  return {
    calculateItemTotal,
    calculateSubtotal,
    calculateTaxAmount,
    calculateOrderTotal,
    create,
    update,
    addItems,
    updateItem,
    findById,
    hasOrdersByProjectId,
    findItemById,
    findAll,
    getDispatchInsights,
    getSummary,
    listProjects,
    listInventory,
    listItemsBySerial,
    getInventoryRecords,
    deleteItem,
    deleteById,
  };
};
 
export default makeOrderModel;
