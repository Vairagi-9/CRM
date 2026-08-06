import type {
  CreateInvoiceInput,
  Invoice,
  InvoiceFilters,
  InvoiceItem,
  InvoiceItemsPayload,
  OrderInvoiceHistorySummary,
  InvoiceProjectOrder,
  InvoiceSellerDetails,
  InvoiceSummary,
  InvoiceStatusValue,
  UpdateInvoiceInput,
} from "../types";

interface QueryResultRow {
  [key: string]: unknown;
}

interface DatabaseLike {
  query: <T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[],
    transaction?: any,
  ) => Promise<{ rows: T[]; rowCount?: number | null }>;
}

interface InvoiceModelDependencies {
  Database: DatabaseLike;
}

export interface OrderContextItem {
  id: string;
  inventory_id?: string | null;
  inventory_name?: string | null;
  custom_item_name?: string | null;
  inventory_description?: string | null;
  model_number?: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
}

export interface OrderContext {
  id: string;
  company_id: string;
  company_name?: string | null;
  company_address_line_1?: string | null;
  company_address_line_2?: string | null;
  company_city?: string | null;
  company_state?: string | null;
  company_pin_code?: string | null;
  project_id: string;
  project_name?: string | null;
  po_number?: string | null;
  order_date?: Date | string | null;
  total_order_amount?: number | null;
  cgst_percent?: number | null;
  sgst_percent?: number | null;
  files: string[];
  items: OrderContextItem[];
}

const BASE_SELECT = `
  SELECT
    i.id,
    i.company_id,
    c.name AS company_name,
    i.project_id,
    p.name AS project_name,
    i.order_id,
    i.sales_person_id,
    sp.full_name AS sales_person_name,
    o.total_order_amount AS order_total_amount,
    o.so_code,
    i.pi_number,
    i.pi_date,
    i.po_number,
    i.customer_name,
    i.customer_gstin,
    i.customer_address,
    i.payment_terms,
    i.subtotal_amount,
    i.tax_percent,
    i.tax_amount,
    i.total_amount,
    i.advance_percent,
    i.advance_amount,
    COALESCE(i.paid_amount, 0) AS paid_amount,
    COALESCE(i.due_amount, i.total_amount - COALESCE(i.paid_amount, 0)) AS due_amount,
    i.items,
    i.status,
    i.created_by,
    creator.full_name AS created_by_name,
    i.created_at,
    i.updated_at
  FROM invoices i
  LEFT JOIN projects p ON p.id = i.project_id
  LEFT JOIN companies c ON c.id = i.company_id
  LEFT JOIN users creator ON creator.id = i.created_by
  LEFT JOIN users sp ON sp.id = i.sales_person_id
  LEFT JOIN orders o ON o.id = i.order_id
`;

const SORTABLE_COLUMNS: Record<string, string> = {
  created_at: "i.created_at",
  updated_at: "i.updated_at",
  pi_date: "i.pi_date",
  pi_number: "i.pi_number",
  total_amount: "i.total_amount",
  paid_amount: "i.paid_amount",
  due_amount: "i.due_amount",
  status: "i.status",
};

const isInvoiceItemRow = (value: unknown): value is InvoiceItem => {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
};

const isInvoiceItemsPayload = (value: unknown): value is InvoiceItemsPayload => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return Array.isArray(candidate.rows);
};

const parseInvoiceItemsPayload = (value: unknown): InvoiceItemsPayload => {
  if (Array.isArray(value)) {
    return {
      rows: value.filter(isInvoiceItemRow),
      item_columns: [],
    };
  }

  if (isInvoiceItemsPayload(value)) {
    return {
      rows: value.rows.filter(isInvoiceItemRow),
      seller_details: value.seller_details,
      po_date: value.po_date ?? null,
      invoice_title: value.invoice_title ?? null,
      item_columns: Array.isArray(value.item_columns) ? value.item_columns : [],
    };
  }

  return {
    rows: [],
    item_columns: [],
  };
};

const buildInvoiceItemsPayload = ({
  items,
  seller_details,
  po_date,
  invoice_title,
  item_columns,
}: {
  items: InvoiceItem[];
  seller_details?: InvoiceSellerDetails;
  po_date?: Date | string | null;
  invoice_title?: string | null;
  item_columns?: any[];
}): InvoiceItemsPayload => ({
  rows: items,
  seller_details,
  po_date: po_date ?? null,
  invoice_title: invoice_title ?? null,
  item_columns: Array.isArray(item_columns) ? item_columns : [],
});

const mapInvoiceRow = (row: QueryResultRow): Invoice => {
  const payload = parseInvoiceItemsPayload(row.items);
  return {
    ...row,
    items: payload.rows,
    po_date: payload.po_date ?? null,
    invoice_title: payload.invoice_title ?? null,
    seller_details: payload.seller_details,
    item_columns: payload.item_columns ?? [],
  } as any;
};

const makeInvoiceModel = ({ Database }: InvoiceModelDependencies) => {
  const findOrderContext = async (orderId: string): Promise<OrderContext | null> => {
    const orderResult = await Database.query(
      `SELECT
         o.id,
         o.company_id,
         c.name AS company_name,
         c.address_line_1 AS company_address_line_1,
         c.address_line_2 AS company_address_line_2,
         c.city AS company_city,
         c.state AS company_state,
         c.pin_code AS company_pin_code,
         o.project_id,
         p.name AS project_name,
         o.po_number,
         o.order_date,
         o.total_order_amount,
         o.cgst_percent,
         o.sgst_percent,
         COALESCE(o.files, '{}'::text[]) AS files
       FROM orders o
       LEFT JOIN companies c ON c.id = o.company_id
       LEFT JOIN projects p ON p.id = o.project_id
       WHERE o.id = $1
       LIMIT 1`,
      [orderId],
    );

    if (!orderResult.rows[0]) {
      return null;
    }

    const itemResult = await Database.query(
      `SELECT
         oi.id,
         oi.inventory_id,
         oi.custom_item_name,
         oi.quantity,
         oi.unit_price,
         oi.total_price,
         i.name AS inventory_name,
         i.description AS inventory_description,
         i.model_number
       FROM order_items oi
       LEFT JOIN inventory i ON i.id = oi.inventory_id
       WHERE oi.order_id = $1
       ORDER BY oi.created_at ASC`,
      [orderId],
    );

    const order = orderResult.rows[0];

    return {
      id: order.id as string,
      company_id: order.company_id as string,
      company_name: order.company_name as string | null | undefined,
      company_address_line_1:
        order.company_address_line_1 as string | null | undefined,
      company_address_line_2:
        order.company_address_line_2 as string | null | undefined,
      company_city: order.company_city as string | null | undefined,
      company_state: order.company_state as string | null | undefined,
      company_pin_code: order.company_pin_code as string | null | undefined,
      project_id: order.project_id as string,
      project_name: order.project_name as string | null | undefined,
      po_number: order.po_number as string | null | undefined,
      order_date: order.order_date as Date | string | null | undefined,
      total_order_amount: Number(order.total_order_amount ?? 0),
      cgst_percent: Number(order.cgst_percent ?? 0),
      sgst_percent: Number(order.sgst_percent ?? 0),
      files: (order.files as string[] | undefined) ?? [],
      items: itemResult.rows.map((row) => ({
        id: row.id as string,
        inventory_id: row.inventory_id as string | null | undefined,
        inventory_name: row.inventory_name as string | null | undefined,
        custom_item_name: row.custom_item_name as string | null | undefined,
        inventory_description:
          row.inventory_description as string | null | undefined,
        model_number: row.model_number as string | null | undefined,
        quantity: Number(row.quantity ?? 0),
        unit_price: Number(row.unit_price ?? 0),
        total_price: Number(row.total_price ?? 0),
      })),
    };
  };

  const findFirstInvoiceCustomerDetailsByOrderId = async (
    orderId: string,
    transaction?: any,
  ): Promise<Pick<Invoice, "customer_name" | "customer_gstin" | "customer_address"> | null> => {
    const result = await Database.query(
      `SELECT
         customer_name,
         customer_gstin,
         customer_address
       FROM invoices
       WHERE order_id = $1
         AND (
           NULLIF(BTRIM(COALESCE(customer_name, '')), '') IS NOT NULL
           OR NULLIF(BTRIM(COALESCE(customer_gstin, '')), '') IS NOT NULL
           OR NULLIF(BTRIM(COALESCE(customer_address, '')), '') IS NOT NULL
         )
       ORDER BY created_at ASC, pi_date ASC NULLS LAST, id ASC
       LIMIT 1`,
      [orderId],
      transaction,
    );

    return result.rows[0]
      ? {
          customer_name: result.rows[0].customer_name as string,
          customer_gstin: result.rows[0].customer_gstin as string | null,
          customer_address: result.rows[0].customer_address as string,
        }
      : null;
  };

  const findOrdersByProjectId = async (
    projectId: string,
  ): Promise<InvoiceProjectOrder[]> => {
    const result = await Database.query(
      `SELECT
         o.id,
         o.project_id,
         o.company_id,
         c.name AS company_name,
         o.po_number,
         o.order_date,
         o.total_order_amount
       FROM orders o
       LEFT JOIN companies c ON c.id = o.company_id
       WHERE o.project_id = $1
       ORDER BY o.created_at DESC, o.order_date DESC NULLS LAST`,
      [projectId],
    );

    return result.rows.map((row) => ({
      id: row.id as string,
      project_id: row.project_id as string,
      company_id: row.company_id as string | null | undefined,
      company_name: row.company_name as string | null | undefined,
      po_number: row.po_number as string | null | undefined,
      order_date: row.order_date as Date | string | null | undefined,
      total_order_amount: Number(row.total_order_amount ?? 0),
    }));
  };

  const findById = async (id: string, transaction?: any): Promise<Invoice | null> => {
    const result = await Database.query(
      `${BASE_SELECT} WHERE i.id = $1 LIMIT 1`,
      [id],
      transaction,
    );
    return result.rows[0] ? mapInvoiceRow(result.rows[0]) : null;
  };

  const findByPiNumber = async (
    piNumber: string,
    excludeId?: string,
    transaction?: any,
  ): Promise<Invoice | null> => {
    const params: unknown[] = [piNumber.trim()];
    const conditions = ["LOWER(i.pi_number) = LOWER($1)"];

    if (excludeId) {
      params.push(excludeId);
      conditions.push(`i.id <> $${params.length}`);
    }

    const result = await Database.query(
      `${BASE_SELECT} WHERE ${conditions.join(" AND ")} LIMIT 1`,
      params,
      transaction,
    );

    return result.rows[0] ? mapInvoiceRow(result.rows[0]) : null;
  };

  const buildWhereClause = (filters: InvoiceFilters) => {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let requiresProjectJoin = false;

    const push = (value: unknown, conditionBuilder: (index: number) => string) => {
      values.push(value);
      conditions.push(conditionBuilder(values.length));
    };

    if (filters.project_id) {
      if (Array.isArray(filters.project_id)) {
        push(filters.project_id, (index) => `i.project_id = ANY($${index})`);
      } else {
        push(filters.project_id, (index) => `i.project_id = $${index}`);
      }
    }

    if (filters.company_id) {
      push(filters.company_id, (index) => `i.company_id = $${index}`);
    }

    if (filters.order_id) {
      if (Array.isArray(filters.order_id)) {
        push(filters.order_id, (index) => `i.order_id = ANY($${index})`);
      } else {
        push(filters.order_id, (index) => `i.order_id = $${index}`);
      }
    }

    if (filters.status) {
      push(filters.status, (index) => `i.status = $${index}`);
    }

    if (filters.project_name) {
      push(`%${filters.project_name}%`, (index) => `COALESCE(p.name, '') ILIKE $${index}`);
    }

    if (filters.so_code) {
      push(`%${filters.so_code}%`, (index) => `COALESCE(o.so_code, '') ILIKE $${index}`);
    }

    if (filters.po_number) {
      push(`%${filters.po_number}%`, (index) => `COALESCE(i.po_number, '') ILIKE $${index}`);
    }

    if (filters.sales_person_name) {
      push(`%${filters.sales_person_name}%`, (index) => `COALESCE(sp.full_name, '') ILIKE $${index}`);
    }

    if (filters.created_by) {
      push(filters.created_by, (index) => `i.created_by = $${index}`);
    }

    if (filters.search) {
      push(`%${filters.search.trim()}%`, (index) =>
        `(i.pi_number ILIKE $${index} OR i.po_number ILIKE $${index} OR i.customer_name ILIKE $${index})`,
      );
    }

    if (filters.pi_date_from) {
      push(filters.pi_date_from, (index) => `i.pi_date >= $${index}`);
    }

    if (filters.pi_date_to) {
      push(filters.pi_date_to, (index) => `i.pi_date <= $${index}`);
    }

    if (filters.created_at_from) {
      push(filters.created_at_from, (index) => `i.created_at::date >= $${index}::date`);
    }

    if (filters.created_at_to) {
      push(filters.created_at_to, (index) => `i.created_at::date <= $${index}::date`);
    }

    if (filters.updated_at_from) {
      push(
        filters.updated_at_from,
        (index) => `i.updated_at IS NOT NULL AND i.updated_at::date >= $${index}::date`,
      );
    }

    if (filters.updated_at_to) {
      push(
        filters.updated_at_to,
        (index) => `i.updated_at IS NOT NULL AND i.updated_at::date <= $${index}::date`,
      );
    }

    if (filters.visibility_user_id && filters.visibility_scope) {
      requiresProjectJoin = true;
      if (filters.visibility_scope === "assigned") {
        push(filters.visibility_user_id, (index) =>
          `COALESCE(p.assigned_to, '{}'::uuid[]) @> ARRAY[$${index}]::uuid[]`,
        );
      } else if (filters.visibility_scope === "own") {
        push(filters.visibility_user_id, (index) => `p.created_by = $${index}`);
      } else if (filters.visibility_scope === "assigned_or_own") {
        push(filters.visibility_user_id, (index) =>
          `(
            COALESCE(p.assigned_to, '{}'::uuid[]) @> ARRAY[$${index}]::uuid[]
            OR p.created_by = $${index}
          )`,
        );
      }
    }

    return {
      whereClause: conditions.length ? `WHERE ${conditions.join(" AND ")}` : "",
      values,
      requiresProjectJoin,
    };
  };

  const getOrderPaidAmountTotal = async (
    orderId: string,
    excludeInvoiceId?: string,
    transaction?: any,
  ): Promise<number> => {
    const params: unknown[] = [orderId];
    const conditions = ["order_id = $1"];

    if (excludeInvoiceId) {
      params.push(excludeInvoiceId);
      conditions.push(`id <> $${params.length}`);
    }

    const result = await Database.query(
      `SELECT COALESCE(SUM(paid_amount), 0)::numeric AS paid_total
       FROM invoices
       WHERE ${conditions.join(" AND ")}`,
      params,
      transaction,
    );

    return Number(result.rows[0]?.paid_total ?? 0);
  };

  const findAll = async (filters: InvoiceFilters) => {
    const page = Math.max(filters.page ?? 1, 1);
    const limit = Math.min(Math.max(filters.limit ?? 20, 1), 100);
    const offset = (page - 1) * limit;
    const sortBy = SORTABLE_COLUMNS[filters.sortBy ?? "created_at"]
      ? filters.sortBy ?? "created_at"
      : "created_at";
    const sortOrder = (filters.sortOrder ?? "desc").toLowerCase() === "asc" ? "ASC" : "DESC";

    const { whereClause, values, requiresProjectJoin } = buildWhereClause(filters);
    const projectJoinClause = requiresProjectJoin
      ? "LEFT JOIN projects p ON p.id = i.project_id"
      : "";

    const result = await Database.query(
      `${BASE_SELECT}
       ${whereClause}
       ORDER BY ${SORTABLE_COLUMNS[sortBy]} ${sortOrder}
       LIMIT $${values.length + 1}
       OFFSET $${values.length + 2}`,
      [...values, limit, offset],
    );

    const countResult = await Database.query(
      `SELECT COUNT(*)::int AS total
       FROM invoices i
       LEFT JOIN projects p ON p.id = i.project_id
       LEFT JOIN users sp ON sp.id = i.sales_person_id
       LEFT JOIN orders o ON o.id = i.order_id
       ${whereClause}`,
      values,
    );

    return {
      invoices: result.rows.map(mapInvoiceRow),
      total: Number(countResult.rows[0]?.total ?? 0),
    };
  };

  const getOrderInvoiceHistory = async ({
    orderId,
    excludeInvoiceId,
  }: {
    orderId: string;
    excludeInvoiceId?: string;
  }): Promise<OrderInvoiceHistorySummary> => {
    const params: unknown[] = [orderId];
    const conditions = ["i.order_id = $1"];

    if (excludeInvoiceId) {
      params.push(excludeInvoiceId);
      conditions.push(`i.id <> $${params.length}`);
    }

    const whereClause = `WHERE ${conditions.join(" AND ")}`;
    const result = await Database.query(
      `SELECT
         i.id,
         i.order_id,
         i.pi_number,
         i.pi_date,
         i.customer_name,
         i.total_amount,
         COALESCE(i.advance_amount, 0) AS advance_amount,
         COALESCE(i.paid_amount, 0) AS paid_amount,
         COALESCE(i.due_amount, i.total_amount - COALESCE(i.paid_amount, 0)) AS due_amount,
         i.status,
         i.created_at
       FROM invoices i
       ${whereClause}
       ORDER BY i.created_at DESC, i.pi_date DESC NULLS LAST, i.id DESC`,
      params,
    );

    return {
      order_id: orderId,
      invoice_count: result.rows.length,
      total_amount: result.rows.reduce(
        (sum, row) => sum + Number(row.total_amount ?? 0),
        0,
      ),
      advance_amount: result.rows.reduce(
        (sum, row) => sum + Number(row.advance_amount ?? 0),
        0,
      ),
      paid_amount: result.rows.reduce(
        (sum, row) => sum + Number(row.paid_amount ?? 0),
        0,
      ),
      due_amount: result.rows.reduce(
        (sum, row) => sum + Number(row.due_amount ?? 0),
        0,
      ),
      invoices: result.rows.map((row) => ({
        id: row.id as string,
        pi_number: row.pi_number as string,
        pi_date: row.pi_date as Date | string | null | undefined,
        customer_name: row.customer_name as string | null | undefined,
        total_amount: Number(row.total_amount ?? 0),
        advance_amount: Number(row.advance_amount ?? 0),
        paid_amount: Number(row.paid_amount ?? 0),
        due_amount: Number(row.due_amount ?? 0),
        status: row.status as InvoiceStatusValue,
        created_at: row.created_at as Date | string | null | undefined,
      })),
    };
  };

  const getSummary = async (filters: InvoiceFilters = {}): Promise<InvoiceSummary> => {
    const { whereClause, values } = buildWhereClause(filters);

    const [summaryResult, statusResult, projectResult] = await Promise.all([
      Database.query(
        `SELECT
           COUNT(*)::int AS total,
           COALESCE(SUM(i.total_amount), 0)::numeric AS total_amount,
           COALESCE(SUM(i.paid_amount), 0)::numeric AS paid_amount,
           COALESCE(SUM(COALESCE(i.due_amount, i.total_amount - COALESCE(i.paid_amount, 0))), 0)::numeric AS due_amount
         FROM invoices i
         LEFT JOIN projects p ON p.id = i.project_id
         LEFT JOIN users sp ON sp.id = i.sales_person_id
         LEFT JOIN orders o ON o.id = i.order_id
         ${whereClause}`,
        values,
      ),
      Database.query(
        `SELECT
           i.status,
           COUNT(*)::int AS total
         FROM invoices i
         LEFT JOIN projects p ON p.id = i.project_id
         LEFT JOIN users sp ON sp.id = i.sales_person_id
         LEFT JOIN orders o ON o.id = i.order_id
         ${whereClause}
         GROUP BY i.status`,
        values,
      ),
      Database.query(
        `SELECT
           i.project_id,
           COALESCE(p.name, 'Unassigned') AS project_name,
           COUNT(*)::int AS total,
           COALESCE(SUM(i.total_amount), 0)::numeric AS total_amount,
           COALESCE(SUM(i.paid_amount), 0)::numeric AS paid_amount,
           COALESCE(SUM(COALESCE(i.due_amount, i.total_amount - COALESCE(i.paid_amount, 0))), 0)::numeric AS due_amount
         FROM invoices i
         LEFT JOIN projects p ON p.id = i.project_id
         LEFT JOIN users sp ON sp.id = i.sales_person_id
         LEFT JOIN orders o ON o.id = i.order_id
         ${whereClause}
         GROUP BY i.project_id, p.name
         ORDER BY total_amount DESC, total DESC, project_name ASC`,
        values,
      ),
    ]);

    const summary = summaryResult.rows[0] ?? {
      total: 0,
      total_amount: 0,
      paid_amount: 0,
      due_amount: 0,
    };

    return {
      total: Number(summary.total ?? 0),
      total_amount: Number(summary.total_amount ?? 0),
      paid_amount: Number(summary.paid_amount ?? 0),
      due_amount: Number(summary.due_amount ?? 0),
      by_status: statusResult.rows.reduce<Record<string, number>>((acc, row) => {
        const status = String(row.status ?? "");
        if (status) {
          acc[status] = Number(row.total ?? 0);
        }
        return acc;
      }, {}),
      by_project: projectResult.rows.map((row) => ({
        project_id: (row.project_id as string | null) ?? null,
        project_name: (row.project_name as string | null) ?? null,
        total: Number(row.total ?? 0),
        total_amount: Number(row.total_amount ?? 0),
        paid_amount: Number(row.paid_amount ?? 0),
        due_amount: Number(row.due_amount ?? 0),
      })),
    };
  };

  const create = async (
    data: Omit<CreateInvoiceInput, "project_id" | "order_id"> & {
      company_id: string;
      project_id: string;
      order_id: string;
      sales_person_id?: string | null;
      po_number?: string | null;
      po_date?: string | null;
      invoice_title?: string | null;
      seller_details?: InvoiceSellerDetails;
      item_columns?: any[];
      subtotal_amount: number;
      tax_percent: number;
      tax_amount: number;
      total_amount: number;
      advance_percent: number;
      advance_amount: number;
      paid_amount: number;
      due_amount: number;
      status: InvoiceStatusValue;
      created_by: string;
    },
    transaction?: any,
  ): Promise<Invoice | null> => {
    const result = await Database.query(
      `INSERT INTO invoices (
         company_id, project_id, order_id, sales_person_id,
         pi_number, pi_date, po_number,
         customer_name, customer_gstin, customer_address,
         payment_terms, subtotal_amount, tax_percent, tax_amount, total_amount,
         advance_percent, advance_amount, paid_amount, due_amount,
         items, status, created_by, created_at, updated_at
       )
       VALUES (
         $1, $2, $3, $4,
         $5, $6, $7,
         $8, $9, $10,
         $11, $12, $13, $14, $15,
         $16, $17, $18, $19,
         $20::jsonb, $21, $22, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
       )
       RETURNING id`,
      [
        data.company_id,
        data.project_id,
        data.order_id,
        data.sales_person_id ?? null,
        data.pi_number,
        data.pi_date,
        data.po_number ?? null,
        data.customer_name,
        data.customer_gstin,
        data.customer_address,
        data.payment_terms,
        data.subtotal_amount,
        data.tax_percent,
        data.tax_amount,
        data.total_amount,
        data.advance_percent,
        data.advance_amount,
        data.paid_amount,
        data.due_amount,
        JSON.stringify(
          buildInvoiceItemsPayload({
            items: data.items,
            seller_details: data.seller_details,
            po_date: data.po_date,
            invoice_title: data.invoice_title,
            item_columns: data.item_columns,
          }),
        ),
        data.status,
        data.created_by,
      ],
      transaction,
    );

    return result.rows[0]
      ? findById(result.rows[0].id as string, transaction)
      : null;
  };

  const update = async (
    id: string,
    data: Partial<UpdateInvoiceInput> & {
      sales_person_id?: string | null;
      subtotal_amount?: number;
      tax_amount?: number;
      total_amount?: number;
      advance_amount?: number;
      po_date?: string | null;
      invoice_title?: string | null;
      seller_details?: InvoiceSellerDetails;
      item_columns?: any[];
      paid_amount?: number;
      due_amount?: number;
      status?: InvoiceStatusValue;
    },
    transaction?: any,
  ): Promise<Invoice | null> => {
    const updates: string[] = [];
    const values: unknown[] = [];

    const setField = (column: string, value: unknown) => {
      values.push(value);
      updates.push(`${column} = $${values.length}`);
    };

    if (data.project_id !== undefined) setField("project_id", data.project_id);
    if (data.company_id !== undefined) setField("company_id", data.company_id);
    if (data.pi_number !== undefined) setField("pi_number", data.pi_number);
    if (data.pi_date !== undefined) setField("pi_date", data.pi_date);
    if (data.sales_person_id !== undefined) setField("sales_person_id", data.sales_person_id);
    if (data.po_number !== undefined) setField("po_number", data.po_number);
    if (data.customer_name !== undefined) setField("customer_name", data.customer_name);
    if (data.customer_gstin !== undefined) setField("customer_gstin", data.customer_gstin);
    if (data.customer_address !== undefined) setField("customer_address", data.customer_address);
    if (data.payment_terms !== undefined) setField("payment_terms", data.payment_terms);
    if (data.tax_percent !== undefined) setField("tax_percent", data.tax_percent);
    if (data.tax_amount !== undefined) setField("tax_amount", data.tax_amount);
    if (data.total_amount !== undefined) setField("total_amount", data.total_amount);
    if (data.subtotal_amount !== undefined) setField("subtotal_amount", data.subtotal_amount);
    if (data.advance_percent !== undefined) setField("advance_percent", data.advance_percent);
    if (data.advance_amount !== undefined) setField("advance_amount", data.advance_amount);
    if (data.paid_amount !== undefined) setField("paid_amount", data.paid_amount);
    if (data.due_amount !== undefined) setField("due_amount", data.due_amount);
    if (
      data.items !== undefined ||
      data.po_date !== undefined ||
      data.invoice_title !== undefined ||
      data.seller_details !== undefined ||
      data.item_columns !== undefined
    ) {
      setField(
        "items",
        JSON.stringify(
          buildInvoiceItemsPayload({
            items: data.items ?? [],
            seller_details: data.seller_details,
            po_date: data.po_date,
            invoice_title: data.invoice_title,
            item_columns: data.item_columns,
          }),
        ),
      );
    }
    if (data.status !== undefined) setField("status", data.status);

    if (!updates.length) {
      return findById(id);
    }

    values.push(id);

    const result = await Database.query(
      `UPDATE invoices
       SET ${updates.join(", ")},
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $${values.length}
       RETURNING id`,
      values,
      transaction,
    );

    return result.rows[0]
      ? findById(result.rows[0].id as string, transaction)
      : null;
  };

  const getOutstandingByProjectId = async (projectId: string) => {
    const result = await Database.query(
      `SELECT
         i.id,
         i.project_id,
         i.order_id,
         COALESCE(i.po_number, o.po_number) AS po_number,
         o.so_code,
         i.pi_number,
         i.advance_percent,
         i.advance_amount,
         COALESCE(i.pi_date::text, i.created_at::date::text) AS pi_date,
         i.total_amount,
         COALESCE(i.paid_amount, 0) AS paid_amount,
         COALESCE(i.due_amount, i.total_amount - COALESCE(i.paid_amount, 0)) AS due_amount,
         i.status
       FROM invoices i
       LEFT JOIN orders o ON o.id = i.order_id
       WHERE i.project_id = $1
         AND i.status != 'paid'
       ORDER BY i.pi_date ASC, i.created_at ASC`,
      [projectId],
    );

    return result.rows.map((row) => ({
      id: row.id as string,
      project_id: row.project_id as string,
      order_id: row.order_id as string | null,
      po_number: row.po_number as string | null,
      so_code: row.so_code as string | null,
      pi_number: row.pi_number as string,
      advance_percent: Number(row.advance_percent ?? 0),
      advance_amount: Number(row.advance_amount ?? 0),
      pi_date: row.pi_date as string,
      total_amount: Number(row.total_amount ?? 0),
      paid_amount: Number(row.paid_amount ?? 0),
      due_amount: Number(row.due_amount ?? 0),
      status: row.status as string,
    }));
  };

  const getOutstandingCommissioningInvoices = async (
    filters: {
      project_id?: string | null;
      visibility_user_id?: string;
      visibility_scope?: "assigned" | "own" | "assigned_or_own";
    } = {},
  ) => {
    const values: unknown[] = [];
    const conditions = [
      `p.is_active = true`,
      `(
        p.commissioning_date IS NOT NULL
        OR LOWER(COALESCE(s.name, '')) = 'commissioning'
        OR (
          commissioning_stage.order_number IS NOT NULL
          AND COALESCE(s.order_number, 0) > commissioning_stage.order_number
        )
      )`,
      `EXISTS (
        SELECT 1
        FROM invoices pending_i
        WHERE pending_i.project_id = i.project_id
          AND pending_i.order_id IS NOT DISTINCT FROM i.order_id
          AND LOWER(COALESCE(pending_i.status::text, '')) <> 'paid'
      )`,
    ];

    if (filters.project_id) {
      values.push(filters.project_id);
      conditions.push(`i.project_id = $${values.length}`);
    }

    if (filters.visibility_user_id && filters.visibility_scope) {
      values.push(filters.visibility_user_id);
      if (filters.visibility_scope === "assigned") {
        conditions.push(`COALESCE(p.assigned_to, '{}'::uuid[]) @> ARRAY[$${values.length}]::uuid[]`);
      } else if (filters.visibility_scope === "own") {
        conditions.push(`p.created_by = $${values.length}`);
      } else if (filters.visibility_scope === "assigned_or_own") {
        conditions.push(`(
          COALESCE(p.assigned_to, '{}'::uuid[]) @> ARRAY[$${values.length}]::uuid[]
          OR p.created_by = $${values.length}
        )`);
      }
    }

    const result = await Database.query(
      `SELECT
         p.id AS project_id,
         p.name AS project_name,
         p.stage_id,
         s.name AS stage_name,
         p.commissioning_date,
         i.id,
         i.order_id,
         COALESCE(i.po_number, o.po_number) AS po_number,
         o.so_code,
         i.pi_number,
         i.advance_percent,
         i.advance_amount,
         COALESCE(i.pi_date::text, i.created_at::date::text) AS pi_date,
         i.total_amount,
         COALESCE(o.total_order_amount, i.total_amount, 0) AS order_total_amount,
         COALESCE(i.paid_amount, 0) AS paid_amount,
         GREATEST(
           COALESCE(i.due_amount, 0),
           COALESCE(i.total_amount, 0) - COALESCE(i.paid_amount, 0),
           0
         ) AS due_amount,
         i.status
       FROM invoices i
       INNER JOIN projects p ON p.id = i.project_id
       LEFT JOIN stages s ON s.id = p.stage_id AND s.is_active = true
       LEFT JOIN orders o ON o.id = i.order_id
       LEFT JOIN LATERAL (
         SELECT order_number
         FROM stages
         WHERE is_active = true
           AND LOWER(name) = 'commissioning'
         ORDER BY order_number ASC
         LIMIT 1
       ) commissioning_stage ON true
       WHERE ${conditions.join(" AND ")}
       ORDER BY p.name ASC, i.pi_date ASC, i.created_at ASC`,
      values,
    );

    return result.rows.map((row) => ({
      project_id: row.project_id as string,
      project_name: row.project_name as string,
      stage_id: row.stage_id as string | null,
      stage_name: row.stage_name as string | null,
      commissioning_date: row.commissioning_date as Date | string | null,
      id: row.id as string,
      order_id: row.order_id as string | null,
      po_number: row.po_number as string | null,
      so_code: row.so_code as string | null,
      pi_number: row.pi_number as string,
      advance_percent: Number(row.advance_percent ?? 0),
      advance_amount: Number(row.advance_amount ?? 0),
      pi_date: row.pi_date as string,
      total_amount: Number(row.total_amount ?? 0),
      order_total_amount: Number(row.order_total_amount ?? row.total_amount ?? 0),
      paid_amount: Number(row.paid_amount ?? 0),
      due_amount: Number(row.due_amount ?? 0),
      status: row.status as string,
    }));
  };

  const deleteById = async (id: string, transaction?: any): Promise<boolean> => {
    const result = await Database.query(
      `DELETE FROM invoices
       WHERE id = $1
       RETURNING id`,
      [id],
      transaction,
    );

    return Boolean(result.rows[0]?.id);
  };

  return {
    findOrderContext,
    findFirstInvoiceCustomerDetailsByOrderId,
    findOrdersByProjectId,
    findById,
    findByPiNumber,
    getOrderPaidAmountTotal,
    findAll,
    getOrderInvoiceHistory,
    getSummary,
    create,
    update,
    deleteById,
    getOutstandingByProjectId,
    getOutstandingCommissioningInvoices,
  };
};

export default makeInvoiceModel;
