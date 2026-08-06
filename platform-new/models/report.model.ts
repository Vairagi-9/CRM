const ROOT_PERIOD_TYPE = "year";
const QUARTER_PERIOD_TYPE = "quarter";
const MONTH_PERIOD_TYPE = "month";
const WEEK_PERIOD_TYPE = "week";
const WEEKLY_EMAIL_PERIOD_TYPES = [
  WEEK_PERIOD_TYPE,
  MONTH_PERIOD_TYPE,
  QUARTER_PERIOD_TYPE,
] as const;
const ALLOWED_TARGET_SORT_COLUMNS = new Set([
  "created_at",
  "updated_at",
  "start_date",
  "end_date",
  "target_amount",
  "report_name",
  "report_year",
]);

const ALLOWED_PROJECT_SORT_COLUMNS = new Set([
  "project_name",
  "order_total",
  "invoice_total",
  "remaining_amount",
  "remaining_percent",
  "achievement_percent",
  "status",
]);

const ALLOWED_SALES_TARGET_SORT_COLUMNS = new Set([
  "created_at",
  "updated_at",
  "start_date",
  "end_date",
  "target_amount",
  "report_name",
  "report_year",
  "period_type",
  "week_number",
]);

const ALLOWED_SALES_TARGET_SUMMARY_SORT_COLUMNS = new Set([
  ...ALLOWED_SALES_TARGET_SORT_COLUMNS,
  "achieved_amount",
  "remaining_amount",
  "achievement_percent",
  "variance_amount",
  "status",
]);

const REPORT_TARGET_SELECT_COLUMNS = `
  id,
  report_name,
  report_year,
  period_type,
  quarter_number,
  month_number,
  month_name,
  week_number,
  start_date::text AS start_date,
  end_date::text AS end_date,
  target_amount,
  parent_id,
  assigned_to_user_id,
  assigned_by_user_id,
  is_active,
  CASE
    WHEN end_date IS NOT NULL AND end_date < CURRENT_DATE THEN true
    ELSE false
  END AS is_expired,
  CASE
    WHEN start_date IS NOT NULL AND end_date IS NOT NULL
      AND CURRENT_DATE BETWEEN start_date AND end_date
      THEN true
    ELSE false
  END AS is_current_period,
  created_by,
  created_at,
  updated_at
`;

const REPORT_TARGET_SELECT_COLUMNS_RT = `
  rt.id,
  rt.report_name,
  rt.report_year,
  rt.period_type,
  rt.quarter_number,
  rt.month_number,
  rt.month_name,
  rt.week_number,
  rt.start_date::text AS start_date,
  rt.end_date::text AS end_date,
  rt.target_amount,
  rt.parent_id,
  rt.assigned_to_user_id,
  rt.assigned_by_user_id,
  rt.is_active,
  CASE
    WHEN rt.end_date IS NOT NULL AND rt.end_date < CURRENT_DATE THEN true
    ELSE false
  END AS is_expired,
  CASE
    WHEN rt.start_date IS NOT NULL AND rt.end_date IS NOT NULL
      AND CURRENT_DATE BETWEEN rt.start_date AND rt.end_date
      THEN true
    ELSE false
  END AS is_current_period,
  rt.created_by,
  rt.created_at,
  rt.updated_at
`;

const SALES_TARGET_SUMMARY_SELECT_COLUMNS = `
  ${REPORT_TARGET_SELECT_COLUMNS_RT},
  assigned_to.full_name AS assigned_to_name,
  assigned_to.email AS assigned_to_email,
  assigned_by.full_name AS assigned_by_name,
  assigned_by.email AS assigned_by_email,
  COALESCE(achieved.achieved_amount, 0)::numeric(14,2) AS achieved_amount,
  COALESCE(achieved.order_count, 0)::int AS order_count,
  COALESCE(billed.billed_amount, 0)::numeric(14,2) AS billed_amount,
  COALESCE(billed.invoice_count, 0)::int AS invoice_count,
  GREATEST(rt.target_amount - COALESCE(achieved.achieved_amount, 0), 0)::numeric(14,2) AS remaining_amount,
  (COALESCE(achieved.achieved_amount, 0) - rt.target_amount)::numeric(14,2) AS variance_amount,
  CASE
    WHEN rt.target_amount > 0
      THEN ROUND(((COALESCE(achieved.achieved_amount, 0) / rt.target_amount) * 100)::numeric, 2)
    ELSE 0::numeric
  END AS achievement_percent,
  CASE
    WHEN COALESCE(achieved.achieved_amount, 0) > rt.target_amount THEN 'ahead'
    WHEN COALESCE(achieved.achieved_amount, 0) < rt.target_amount THEN 'behind'
    ELSE 'achieved'
  END AS status
`;

type ReportTargetFilters = {
  search?: string;
  report_name?: string;
  report_year?: string;
  is_active?: boolean;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  period_type?: string;
  week_number?: number;
  quarter_number?: number;
  month_number?: number;
  assigned_to_user_id?: string;
  assigned_by_user_id?: string;
  related_user_id?: string;
  start_date_from?: string;
  start_date_to?: string;
  status?: string;
};

type ProjectSummaryFilters = {
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  status?: "not_started" | "in_progress" | "completed";
  minAchievementPercent?: number;
  maxAchievementPercent?: number;
  paginate?: boolean;
};

type InvoiceRecord = {
  invoice_date: Date;
  advance_amount: number;
  paid_amount: number;
  due_amount: number;
  total_amount: number;
  advance_percent?: number;
  status?: string | null;
  project_id?: string | null;
  project_name?: string | null;
  order_id?: string | null;
  po_number?: string | null;
  pi_number?: string | null;
  invoice_id?: string;
};

type OrderRecord = {
  order_date: Date;
  total_order_amount: number;
  project_id?: string | null;
  project_name?: string | null;
  order_id?: string;
  po_number?: string | null;
};

type ReportTargetPayload = {
  report_name: string;
  report_year: string;
  start_date: string;
  end_date: string;
  target_amount: number;
  is_active?: boolean;
  created_by?: string | null;
};

type SalesReportTargetPayload = {
  report_name: string;
  report_year: string;
  period_type: "year" | "quarter" | "month" | "week";
  quarter_number?: number | null;
  month_number?: number | null;
  month_name?: string | null;
  start_date: string;
  end_date: string;
  target_amount: number;
  week_number?: number | null;
  parent_id?: string | null;
  assigned_to_user_id: string;
  assigned_by_user_id: string;
  is_active?: boolean;
  created_by?: string | null;
};

type UpdateReportTargetPayload = Partial<{
  report_name: string;
  report_year: string;
  start_date: string;
  end_date: string;
  target_amount: number;
  is_active: boolean;
}>;

type ReplacePeriodsPayload = {
  quarters: Array<{
    quarter_number: number;
    start_date: string;
    end_date: string;
    target_amount: number;
  }>;
  months: Array<{
    quarter_number: number;
    month_number: number;
    month_name: string;
    start_date: string;
    end_date: string;
    target_amount: number;
  }>;
};

type RawReportTargetRow = {
  id: string;
  report_name: string;
  report_year: string;
  period_type: "year" | "quarter" | "month" | "week";
  quarter_number: number | null;
  month_number: number | null;
  month_name: string | null;
  week_number: number | null;
  start_date: Date | string;
  end_date: Date | string;
  target_amount: string | number;
  parent_id: string | null;
  assigned_to_user_id: string | null;
  assigned_by_user_id: string | null;
  is_active: boolean;
  is_expired?: boolean | null;
  is_current_period?: boolean | null;
  created_by: string | null;
  created_at: Date | string;
  updated_at: Date | string | null;
  assigned_to_name?: string | null;
  assigned_to_email?: string | null;
  assigned_by_name?: string | null;
  assigned_by_email?: string | null;
  achieved_amount?: string | number | null;
  billed_amount?: string | number | null;
  order_count?: number | null;
  invoice_count?: number | null;
  remaining_amount?: string | number | null;
  achievement_percent?: string | number | null;
  variance_amount?: string | number | null;
  status?: string | null;
};

const formatDateOnly = (value: Date | string | null | undefined) => {
  if (!value) return value ?? null;
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }

  const normalized = String(value);
  return normalized.length >= 10 ? normalized.slice(0, 10) : normalized;
};

type ReportTargetRow = ReturnType<typeof mapReportRow>;

function mapReportRow(row: RawReportTargetRow) {
  return row as any;
}

const makeReportModel = ({ Database, uuidv7 }: any) => {
  const getInvoicesForRange = async (startDate: string, endDate: string) => {
    const invoiceResult = await Database.query(
      `SELECT
         i.id AS invoice_id,
         i.project_id,
         p.name AS project_name,
         i.order_id,
         i.po_number,
         i.pi_number,
         i.status,
         COALESCE(i.pi_date, i.created_at::date) AS invoice_date,
         COALESCE(i.advance_amount, 0)::text AS advance_amount,
         COALESCE(i.paid_amount, 0)::text AS paid_amount,
         COALESCE(i.due_amount, i.total_amount - COALESCE(i.paid_amount, 0))::text AS due_amount,
         COALESCE(i.total_amount, 0)::text AS total_amount,
         COALESCE(i.advance_percent, 0)::text AS advance_percent
       FROM invoices i
       LEFT JOIN projects p ON p.id = i.project_id
       WHERE COALESCE(i.pi_date, i.created_at::date) BETWEEN $1 AND $2`,
      [startDate, endDate],
    );

    return (invoiceResult.rows as Array<{
      invoice_id: string;
      project_id: string | null;
      project_name: string | null;
      order_id: string | null;
      po_number: string | null;
      pi_number: string | null;
      status: string | null;
      invoice_date: string | Date;
      advance_amount: string;
      paid_amount: string;
      due_amount: string;
      total_amount: string;
      advance_percent: string;
    }>).map((row) => ({
      invoice_id: row.invoice_id,
      project_id: row.project_id,
      project_name: row.project_name,
      order_id: row.order_id,
      po_number: row.po_number,
      pi_number: row.pi_number,
      status: row.status,
      invoice_date: new Date(row.invoice_date),
      advance_amount: Number(row.advance_amount ?? 0),
      paid_amount: Number(row.paid_amount ?? 0),
      due_amount: Number(row.due_amount ?? 0),
      total_amount: Number(row.total_amount ?? 0),
      advance_percent: Number(row.advance_percent ?? 0),
    })) as InvoiceRecord[];
  };

  const getOrdersForRange = async (startDate: string, endDate: string) => {
    const orderResult = await Database.query(
      `SELECT
         o.id AS order_id,
         o.project_id,
         p.name AS project_name,
         o.po_number,
         COALESCE(o.order_date, o.created_at::date) AS order_date,
         COALESCE(o.total_order_amount, 0)::text AS total_order_amount
       FROM orders o
       LEFT JOIN projects p ON p.id = o.project_id
       WHERE COALESCE(o.order_date, o.created_at::date) BETWEEN $1 AND $2`,
      [startDate, endDate],
    );

    return (orderResult.rows as Array<{
      order_id: string;
      project_id: string | null;
      project_name: string | null;
      po_number: string | null;
      order_date: string | Date;
      total_order_amount: string;
    }>).map((row) => ({
      order_id: row.order_id,
      project_id: row.project_id,
      project_name: row.project_name,
      po_number: row.po_number,
      order_date: new Date(row.order_date),
      total_order_amount: Number(row.total_order_amount ?? 0),
    })) as OrderRecord[];
  };

  const buildOrderInvoiceCards = (orders: OrderRecord[], invoices: InvoiceRecord[]) => {
    const orderMap = new Map<string, any>();
    const makeFallbackOrderId = (invoice: InvoiceRecord) =>
      invoice.order_id ?? invoice.project_id ?? invoice.invoice_id ?? "unknown";

    orders.forEach((order) => {
      const key = order.order_id ?? order.project_id ?? "unknown";
      orderMap.set(key, {
        order_id: order.order_id ?? null,
        po_number: order.po_number ?? null,
        project_id: order.project_id ?? null,
        project_name: order.project_name ?? null,
        order_date: formatDateOnly(order.order_date),
        total_order_amount: Number(order.total_order_amount.toFixed(2)),
        invoices: [],
      });
    });

    invoices.forEach((invoice) => {
      const key = makeFallbackOrderId(invoice);
      if (!orderMap.has(key)) {
        orderMap.set(key, {
          order_id: invoice.order_id ?? null,
          po_number: invoice.po_number ?? null,
          project_id: invoice.project_id ?? null,
          project_name: invoice.project_name ?? null,
          order_date: null,
          total_order_amount: 0,
          invoices: [],
        });
      }

      const totalAmount = Number(invoice.total_amount ?? 0);
      const isPaid = invoice.status === "paid";
      const remainingPercent =
        isPaid
          ? 0
          : totalAmount > 0
            ? Number(((Number(invoice.advance_amount ?? 0) / totalAmount) * 100).toFixed(2))
            : Number(invoice.advance_percent ?? 0);

      orderMap.get(key).invoices.push({
        invoice_id: invoice.invoice_id ?? null,
        pi_number: invoice.pi_number ?? null,
        invoice_date: formatDateOnly(invoice.invoice_date),
        status: invoice.status ?? null,
        remaining_percent: remainingPercent,
      });
    });

    return Array.from(orderMap.values());
  };

  const summarizePeriod = (period: any, invoices: InvoiceRecord[], orders: OrderRecord[] = []) => {
    const start = formatDateOnly(period.start_date);
    const end = formatDateOnly(period.end_date);
    const periodInvoices = invoices.filter((invoice: InvoiceRecord) => {
      const invoiceDate = formatDateOnly(invoice.invoice_date);
      return Boolean(start && end && invoiceDate && invoiceDate >= start && invoiceDate <= end);
    });
    const periodOrders = orders.filter((order: OrderRecord) => {
      const orderDate = formatDateOnly(order.order_date);
      return Boolean(start && end && orderDate && orderDate >= start && orderDate <= end);
    });
    const achievedAmount = periodInvoices.reduce((sum: number, invoice: InvoiceRecord) => {
      return invoice.status === "paid" ? sum + invoice.paid_amount : sum;
    }, 0);
    const paidAmount = periodInvoices.reduce((sum: number, invoice: InvoiceRecord) => {
      return sum + invoice.paid_amount;
    }, 0);
    const collectionPendingAmount = periodInvoices.reduce((sum: number, invoice: InvoiceRecord) => {
      return invoice.status === "paid" ? sum : sum + invoice.advance_amount;
    }, 0);
    const orderTotalAmount = periodOrders.reduce((sum: number, order: OrderRecord) => {
      return sum + order.total_order_amount;
    }, 0);

    const varianceAmount = achievedAmount - Number(period.target_amount ?? 0);
    const achievementPercent =
      Number(period.target_amount) > 0
        ? Number(((achievedAmount / Number(period.target_amount)) * 100).toFixed(2))
        : 0;

    return {
      ...period,
      achieved_amount: Number(achievedAmount.toFixed(2)),
      order_count: periodOrders.length,
      order_total_amount: Number(orderTotalAmount.toFixed(2)),
      invoice_count: periodInvoices.length,
      paid_amount: Number(paidAmount.toFixed(2)),
      due_amount: Number(collectionPendingAmount.toFixed(2)),
      remaining_amount: Number(collectionPendingAmount.toFixed(2)),
      remaining_percent:
        orderTotalAmount > 0
          ? Number(((collectionPendingAmount / orderTotalAmount) * 100).toFixed(2))
          : 0,
      order_invoices: buildOrderInvoiceCards(periodOrders, periodInvoices),
      variance_amount: Number(varianceAmount.toFixed(2)),
      achievement_percent: achievementPercent,
      status:
        achievedAmount <= 0
          ? "behind"
          : collectionPendingAmount > 0
            ? "in_progress"
            : varianceAmount > 0
          ? "ahead"
          : varianceAmount < 0
            ? "behind"
            : "achieved",
    };
  };

  const getTargetById = async (id: string, transaction?: any) => {
    const result = await Database.query(
      `SELECT ${REPORT_TARGET_SELECT_COLUMNS}
       FROM report_targets
       WHERE id = $1`,
      [id],
      transaction,
    );

    const rows = result.rows as RawReportTargetRow[];
    return rows[0] ? mapReportRow(rows[0]) : null;
  };

  const getRootTargetById = async (id: string, transaction?: any) => {
    const result = await Database.query(
      `SELECT ${REPORT_TARGET_SELECT_COLUMNS}
       FROM report_targets
       WHERE id = $1
         AND period_type = '${ROOT_PERIOD_TYPE}'`,
      [id],
      transaction,
    );

    const rows = result.rows as RawReportTargetRow[];
    return rows[0] ? mapReportRow(rows[0]) : null;
  };

  const findDuplicateSalesTarget = async (
    filters: {
      assigned_to_user_id: string;
      report_year: string;
      period_type: string;
      month_number?: number | null;
      quarter_number?: number | null;
      week_number?: number | null;
    },
    transaction?: any,
  ) => {
    const conditions: string[] = [
      "assigned_to_user_id = $1",
      "report_year = $2",
      "period_type = $3::report_period_type",
    ];
    const params: unknown[] = [
      filters.assigned_to_user_id,
      filters.report_year,
      filters.period_type,
    ];
    let i = 4;

    if (filters.month_number != null) {
      conditions.push(`month_number = $${i++}`);
      params.push(filters.month_number);
    }
    if (filters.quarter_number != null && filters.period_type === "quarter") {
      conditions.push(`quarter_number = $${i++}`);
      params.push(filters.quarter_number);
    }
    if (filters.week_number != null) {
      conditions.push(`week_number = $${i++}`);
      params.push(filters.week_number);
    }

    const result = await Database.query(
      `SELECT id FROM report_targets WHERE ${conditions.join(" AND ")} LIMIT 1`,
      params,
      transaction,
    );

    return result.rows[0] ?? null;
  };

  const findSalesTargetById = async (id: string, transaction?: any) => {
    const result = await Database.query(
      `SELECT ${REPORT_TARGET_SELECT_COLUMNS}
       FROM report_targets
       WHERE id = $1
         AND assigned_to_user_id IS NOT NULL`,
      [id],
      transaction,
    );

    const rows = result.rows as RawReportTargetRow[];
    return rows[0] ? mapReportRow(rows[0]) : null;
  };

  const getDirectChildrenTargetAmountTotal = async (
    parentId: string,
    excludeChildId?: string | null,
    transaction?: any,
  ) => {
    const result = await Database.query(
      `SELECT COALESCE(SUM(target_amount), 0)::numeric(14,2) AS total
       FROM report_targets
       WHERE parent_id = $1
         AND assigned_to_user_id IS NOT NULL
         AND ($2::uuid IS NULL OR id <> $2)`,
      [parentId, excludeChildId ?? null],
      transaction,
    );

    return Number((result.rows as Array<{ total: string | number }>)[0]?.total ?? 0);
  };

  const listCandidateSalesTargetParents = async (
    filters: {
      assigned_to_user_id: string;
      report_year: string;
      parent_period_type: "year" | "quarter" | "month";
      start_date: string;
      end_date: string;
      quarter_number?: number | null;
    },
    transaction?: any,
  ) => {
    const result = await Database.query(
      `SELECT ${REPORT_TARGET_SELECT_COLUMNS}
       FROM report_targets
       WHERE assigned_to_user_id = $1
         AND report_year = $2
         AND period_type = $3::report_period_type
         AND start_date <= $4::date
         AND end_date >= $5::date
         AND ($6::int IS NULL OR quarter_number = $6)
       ORDER BY start_date DESC, created_at DESC`,
      [
        filters.assigned_to_user_id,
        filters.report_year,
        filters.parent_period_type,
        filters.start_date,
        filters.end_date,
        filters.quarter_number ?? null,
      ],
      transaction,
    );

    return (result.rows as RawReportTargetRow[]).map(mapReportRow);
  };

  const attachChildSalesTargets = async (
    parent: {
      id: string;
      assigned_to_user_id: string;
      report_year: string;
      period_type: "year" | "quarter" | "month";
      start_date: string;
      end_date: string;
      quarter_number?: number | null;
    },
    childPeriodType: "quarter" | "month" | "week",
    transaction?: any,
  ) => {
    const params: Array<unknown> = [
      parent.id,
      parent.assigned_to_user_id,
      parent.report_year,
      childPeriodType,
      parent.start_date,
      parent.end_date,
    ];

    let quarterClause = "";
    if (childPeriodType === MONTH_PERIOD_TYPE && parent.period_type === QUARTER_PERIOD_TYPE) {
      quarterClause = " AND quarter_number = $7";
      params.push(parent.quarter_number ?? null);
    }

    const result = await Database.query(
      `UPDATE report_targets
       SET parent_id = $1
       WHERE parent_id IS NULL
         AND assigned_to_user_id = $2
         AND report_year = $3
         AND period_type = $4::report_period_type
         AND start_date >= $5::date
         AND end_date <= $6::date${quarterClause}
       RETURNING id`,
      params,
      transaction,
    );

    return Number((result.rows ?? []).length);
  };

  const getTargetTree = async (id: string, transaction?: any) => {
    const result = await Database.query(
      `WITH RECURSIVE report_tree AS (
         SELECT ${REPORT_TARGET_SELECT_COLUMNS}
         FROM report_targets
         WHERE id = $1
         UNION ALL
         SELECT
           child.id,
           child.report_name,
           child.report_year,
           child.period_type,
           child.quarter_number,
           child.month_number,
           child.month_name,
           child.week_number,
           child.start_date::text AS start_date,
           child.end_date::text AS end_date,
           child.target_amount,
           child.parent_id,
           child.assigned_to_user_id,
           child.assigned_by_user_id,
           child.is_active,
           CASE
             WHEN child.end_date IS NOT NULL AND child.end_date < CURRENT_DATE THEN true
             ELSE false
           END AS is_expired,
           CASE
             WHEN child.start_date IS NOT NULL AND child.end_date IS NOT NULL
               AND CURRENT_DATE BETWEEN child.start_date AND child.end_date
               THEN true
             ELSE false
           END AS is_current_period,
           child.created_by,
           child.created_at,
           child.updated_at
         FROM report_targets child
         INNER JOIN report_tree parent ON child.parent_id = parent.id
       )
       SELECT *
       FROM report_tree`,
      [id],
      transaction,
    );

    if (!result.rows.length) return null;

    const rows = (result.rows as RawReportTargetRow[]).map(mapReportRow);
    const root = rows.find((row: ReportTargetRow) => row.period_type === ROOT_PERIOD_TYPE);
    if (!root) return null;

    const quarters = rows
      .filter((row: ReportTargetRow) => row.period_type === QUARTER_PERIOD_TYPE)
      .sort((a: ReportTargetRow, b: ReportTargetRow) => Number(a.quarter_number ?? 0) - Number(b.quarter_number ?? 0))
      .map((quarter: ReportTargetRow) => ({
        ...quarter,
        months: rows
          .filter((row: ReportTargetRow) => row.period_type === MONTH_PERIOD_TYPE && row.parent_id === quarter.id)
          .sort((a: ReportTargetRow, b: ReportTargetRow) => Number(a.month_number ?? 0) - Number(b.month_number ?? 0)),
      }));

    return {
      ...root,
      quarters,
      months: quarters.flatMap((quarter: ReportTargetRow & { months: ReportTargetRow[] }) => quarter.months),
    };
  };

  const createTarget = async (payload: ReportTargetPayload) => {
    const now = new Date();
    const id = uuidv7();

    const result = await Database.query(
      `INSERT INTO report_targets (
         id,
         report_name,
         report_year,
         period_type,
         start_date,
         end_date,
         target_amount,
         parent_id,
         is_active,
         created_by,
         created_at,
         updated_at
       )
       VALUES ($1,$2,$3,'year',$4,$5,$6,NULL,$7,$8,$9,$10)
       RETURNING ${REPORT_TARGET_SELECT_COLUMNS}`,
      [
        id,
        payload.report_name.trim(),
        payload.report_year.trim(),
        payload.start_date,
        payload.end_date,
        Number(payload.target_amount),
        payload.is_active ?? true,
        payload.created_by ?? null,
        now,
        now,
      ],
    );

    return mapReportRow((result.rows as RawReportTargetRow[])[0]);
  };

  const createSalesTarget = async (payload: SalesReportTargetPayload, transaction?: any) => {
    const now = new Date();
    const id = uuidv7();

    await Database.query(
      `INSERT INTO report_targets (
         id,
         report_name,
         report_year,
         period_type,
         quarter_number,
         month_number,
         month_name,
         week_number,
         start_date,
         end_date,
         target_amount,
         parent_id,
         assigned_to_user_id,
         assigned_by_user_id,
         is_active,
         created_by,
         created_at,
         updated_at
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
       RETURNING ${REPORT_TARGET_SELECT_COLUMNS}`,
      [
        id,
        payload.report_name.trim(),
        payload.report_year.trim(),
        payload.period_type,
        payload.period_type === WEEK_PERIOD_TYPE ? null : payload.quarter_number ?? null,
        payload.period_type === MONTH_PERIOD_TYPE ? payload.month_number ?? null : null,
        payload.period_type === MONTH_PERIOD_TYPE ? payload.month_name?.trim() ?? null : null,
        payload.period_type === WEEK_PERIOD_TYPE ? payload.week_number ?? null : null,
        payload.start_date,
        payload.end_date,
        Number(payload.target_amount),
        payload.parent_id ?? null,
        payload.assigned_to_user_id,
        payload.assigned_by_user_id,
        payload.is_active ?? true,
        payload.created_by ?? null,
        now,
        now,
      ],
      transaction,
    );

    return findSalesTargetById(id, transaction);
  };

  const findAllTargets = async (filters: ReportTargetFilters = {}) => {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;
    const offset = (page - 1) * limit;
    const sortBy = ALLOWED_TARGET_SORT_COLUMNS.has(filters.sortBy ?? "")
      ? (filters.sortBy as string)
      : "created_at";
    const sortOrder = filters.sortOrder === "asc" ? "ASC" : "DESC";
    const search = filters.search?.trim() ? `%${filters.search.trim()}%` : null;
    const reportName = filters.report_name?.trim() || null;
    const reportYear = filters.report_year?.trim() || null;
    const isActive =
      typeof filters.is_active === "boolean" ? filters.is_active : null;

    const params = [search, reportName, reportYear, isActive, limit, offset];

    const whereClause = `
      period_type = '${ROOT_PERIOD_TYPE}'
      AND ($1::text IS NULL OR report_name ILIKE $1 OR report_year ILIKE $1)
      AND ($2::text IS NULL OR report_name = $2)
      AND ($3::text IS NULL OR report_year = $3)
      AND ($4::boolean IS NULL OR is_active = $4)
    `;

    const listResult = await Database.query(
      `SELECT ${REPORT_TARGET_SELECT_COLUMNS}
       FROM report_targets
       WHERE ${whereClause}
       ORDER BY ${sortBy} ${sortOrder}
       LIMIT $5 OFFSET $6`,
      params,
    );

    const countResult = await Database.query(
      `SELECT COUNT(*)::text AS count
       FROM report_targets
       WHERE ${whereClause}`,
      params.slice(0, 4),
    );

    return {
      targets: (listResult.rows as RawReportTargetRow[]).map(mapReportRow),
      total: Number((countResult.rows as Array<{ count: string }>)[0]?.count ?? 0),
    };
  };

  const listAllSalesTargets = async (filters: ReportTargetFilters = {}) => {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;
    const offset = (page - 1) * limit;
    const sortBy = ALLOWED_SALES_TARGET_SORT_COLUMNS.has(filters.sortBy ?? "")
      ? (filters.sortBy as string)
      : "start_date";
    const sortOrder = filters.sortOrder === "asc" ? "ASC" : "DESC";
    const reportYear = filters.report_year?.trim() || null;
    const periodType = filters.period_type?.trim() || null;
    const weekNumber =
      typeof filters.week_number === "number" ? filters.week_number : null;
    const quarterNumber =
      typeof filters.quarter_number === "number" ? filters.quarter_number : null;
    const monthNumber =
      typeof filters.month_number === "number" ? filters.month_number : null;
    const assignedToUserId = filters.assigned_to_user_id?.trim() || null;
    const assignedByUserId = filters.assigned_by_user_id?.trim() || null;
    const relatedUserId = filters.related_user_id?.trim() || null;
    const startDateFrom = filters.start_date_from?.trim() || null;
    const startDateTo = filters.start_date_to?.trim() || null;

    const params = [
      reportYear,
      periodType,
      weekNumber,
      assignedToUserId,
      assignedByUserId,
      quarterNumber,
      monthNumber,
      startDateFrom,
      startDateTo,
      relatedUserId,
      limit,
      offset,
    ];

    const whereClause = `
      rt.assigned_to_user_id IS NOT NULL
      AND ($1::text IS NULL OR rt.report_year = $1)
      AND ($2::text IS NULL OR rt.period_type = $2::report_period_type)
      AND ($3::int IS NULL OR rt.week_number = $3)
      AND ($4::uuid IS NULL OR rt.assigned_to_user_id = $4)
      AND ($5::uuid IS NULL OR rt.assigned_by_user_id = $5)
      AND ($6::int IS NULL OR rt.quarter_number = $6)
      AND ($7::int IS NULL OR rt.month_number = $7)
      AND ($8::date IS NULL OR rt.start_date >= $8::date)
      AND ($9::date IS NULL OR rt.start_date <= $9::date)
      AND ($10::uuid IS NULL OR (rt.assigned_to_user_id = $10 OR rt.assigned_by_user_id = $10))
    `;

    const listResult = await Database.query(
      `SELECT ${REPORT_TARGET_SELECT_COLUMNS_RT}
       FROM report_targets rt
       WHERE ${whereClause}
       ORDER BY rt.${sortBy} ${sortOrder}
       LIMIT $11 OFFSET $12`,
      params,
    );

    const countResult = await Database.query(
      `SELECT COUNT(*)::text AS count
       FROM report_targets rt
       WHERE ${whereClause}`,
      params.slice(0, 10),
    );

    return {
      targets: (listResult.rows as RawReportTargetRow[]).map(mapReportRow),
      total: Number((countResult.rows as Array<{ count: string }>)[0]?.count ?? 0),
    };
  };

  const listAllSalesTargetSummary = async (filters: ReportTargetFilters = {}) => {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;
    const offset = (page - 1) * limit;
    const sortBy = ALLOWED_SALES_TARGET_SUMMARY_SORT_COLUMNS.has(filters.sortBy ?? "")
      ? (filters.sortBy as string)
      : "start_date";
    const sortOrder = filters.sortOrder === "asc" ? "ASC" : "DESC";
    const reportYear = filters.report_year?.trim() || null;
    const periodType = filters.period_type?.trim() || null;
    const weekNumber =
      typeof filters.week_number === "number" ? filters.week_number : null;
    const quarterNumber =
      typeof filters.quarter_number === "number" ? filters.quarter_number : null;
    const monthNumber =
      typeof filters.month_number === "number" ? filters.month_number : null;
    const assignedToUserId = filters.assigned_to_user_id?.trim() || null;
    const assignedByUserId = filters.assigned_by_user_id?.trim() || null;
    const relatedUserId = filters.related_user_id?.trim() || null;
    const startDateFrom = filters.start_date_from?.trim() || null;
    const startDateTo = filters.start_date_to?.trim() || null;
    const statusFilter = filters.status?.trim() || null;

    const params = [
      reportYear,
      periodType,
      weekNumber,
      assignedToUserId,
      assignedByUserId,
      quarterNumber,
      monthNumber,
      startDateFrom,
      startDateTo,
      relatedUserId,
      statusFilter,
      limit,
      offset,
    ];

    const whereClause = `
      rt.assigned_to_user_id IS NOT NULL
      AND ($1::text IS NULL OR rt.report_year = $1)
      AND ($2::text IS NULL OR rt.period_type = $2::report_period_type)
      AND ($3::int IS NULL OR rt.week_number = $3)
      AND ($4::uuid IS NULL OR rt.assigned_to_user_id = $4)
      AND ($5::uuid IS NULL OR rt.assigned_by_user_id = $5)
      AND ($6::int IS NULL OR rt.quarter_number = $6)
      AND ($7::int IS NULL OR rt.month_number = $7)
      AND ($8::date IS NULL OR rt.start_date >= $8::date)
      AND ($9::date IS NULL OR rt.start_date <= $9::date)
      AND ($10::uuid IS NULL OR (rt.assigned_to_user_id = $10 OR rt.assigned_by_user_id = $10))
    `;

    const summarySortColumns = new Set([
      "achieved_amount",
      "remaining_amount",
      "achievement_percent",
      "variance_amount",
      "status",
    ]);
    const sortExpression = summarySortColumns.has(sortBy) ? sortBy : `rt.${sortBy}`;

    const listResult = await Database.query(
      `SELECT ${SALES_TARGET_SUMMARY_SELECT_COLUMNS}
       FROM report_targets rt
       LEFT JOIN users assigned_to ON assigned_to.id = rt.assigned_to_user_id
       LEFT JOIN users assigned_by ON assigned_by.id = rt.assigned_by_user_id
       LEFT JOIN LATERAL (
         SELECT COALESCE(SUM(o.total_order_amount), 0)::numeric(14,2) AS achieved_amount,
                COUNT(o.id)::int AS order_count
         FROM orders o
         WHERE o.sales_person_id = rt.assigned_to_user_id
           AND COALESCE(o.order_date, o.created_at::date) BETWEEN rt.start_date AND rt.end_date
       ) achieved ON true
       LEFT JOIN LATERAL (
         SELECT COALESCE(SUM(i.advance_amount), 0)::numeric(14,2) AS billed_amount,
                COUNT(i.id)::int AS invoice_count
         FROM invoices i
         WHERE i.sales_person_id = rt.assigned_to_user_id
           AND i.status IN ('paid', 'partially_paid')
           AND COALESCE(i.pi_date, i.created_at::date) BETWEEN rt.start_date AND rt.end_date
       ) billed ON true
       WHERE ${whereClause}
       AND ($11::text IS NULL OR CASE
         WHEN COALESCE(achieved.achieved_amount, 0) > rt.target_amount THEN 'ahead'
         WHEN COALESCE(achieved.achieved_amount, 0) < rt.target_amount THEN 'behind'
         ELSE 'achieved'
       END = $11)
       ORDER BY ${sortExpression} ${sortOrder}
       LIMIT $12 OFFSET $13`,
      params,
    );

    const countResult = await Database.query(
      `SELECT COUNT(*)::text AS count
       FROM report_targets rt
       LEFT JOIN LATERAL (
         SELECT COALESCE(SUM(o.total_order_amount), 0)::numeric(14,2) AS achieved_amount
         FROM orders o
         WHERE o.sales_person_id = rt.assigned_to_user_id
           AND COALESCE(o.order_date, o.created_at::date) BETWEEN rt.start_date AND rt.end_date
       ) achieved ON true
       WHERE ${whereClause}
       AND ($11::text IS NULL OR CASE
         WHEN COALESCE(achieved.achieved_amount, 0) > rt.target_amount THEN 'ahead'
         WHEN COALESCE(achieved.achieved_amount, 0) < rt.target_amount THEN 'behind'
         ELSE 'achieved'
       END = $11)`,
      params.slice(0, 11),
    );

    return {
      targets: (listResult.rows as RawReportTargetRow[]).map(mapReportRow),
      total: Number((countResult.rows as Array<{ count: string }>)[0]?.count ?? 0),
    };
  };

  const updateTarget = async (id: string, payload: UpdateReportTargetPayload) => {
    const entries = Object.entries(payload).filter(([, value]) => value !== undefined);
    if (!entries.length) {
      return getRootTargetById(id);
    }

    const now = new Date();
    const values: unknown[] = [];
    const assignments = entries.map(([key, value], index) => {
      values.push(value);
      return `${key} = $${index + 1}`;
    });

    values.push(now, id);

    const result = await Database.query(
      `UPDATE report_targets
       SET ${assignments.join(", ")},
           updated_at = $${values.length - 1}
       WHERE id = $${values.length}
         AND period_type = '${ROOT_PERIOD_TYPE}'
       RETURNING ${REPORT_TARGET_SELECT_COLUMNS}`,
      values,
    );

    const rows = result.rows as RawReportTargetRow[];
    return rows[0] ? mapReportRow(rows[0]) : null;
  };

  const deleteTarget = async (id: string) => {
    const result = await Database.query(
      `DELETE FROM report_targets
       WHERE id = $1
         AND period_type = '${ROOT_PERIOD_TYPE}'
       RETURNING id`,
      [id],
    );

    return Boolean((result.rows as Array<{ id: string }>)[0]);
  };

  const updateSalesTarget = async (id: string, payload: UpdateReportTargetPayload) => {
    const entries = Object.entries(payload).filter(([, value]) => value !== undefined);
    if (!entries.length) {
      return findSalesTargetById(id);
    }

    const now = new Date();
    const values: unknown[] = [];
    const assignments = entries.map(([key, value], index) => {
      values.push(value);
      return `${key} = $${index + 1}`;
    });

    values.push(now, id);

    const result = await Database.query(
      `UPDATE report_targets
       SET ${assignments.join(", ")},
           updated_at = $${values.length - 1}
       WHERE id = $${values.length}
         AND assigned_to_user_id IS NOT NULL
       RETURNING ${REPORT_TARGET_SELECT_COLUMNS}`,
      values,
    );

    const rows = result.rows as RawReportTargetRow[];
    return rows[0] ? mapReportRow(rows[0]) : null;
  };

  const deleteSalesTarget = async (id: string) => {
    const result = await Database.query(
      `DELETE FROM report_targets
       WHERE id = $1
         AND assigned_to_user_id IS NOT NULL
       RETURNING id`,
      [id],
    );

    return Boolean((result.rows as Array<{ id: string }>)[0]);
  };

  const replacePeriods = async (id: string, payload: ReplacePeriodsPayload, userId: string) => {
    const transaction = await Database.beginTransaction();

    try {
      const root = await getRootTargetById(id, transaction);
      if (!root) {
        await Database.rollbackTransaction(transaction);
        return null;
      }

      await Database.query(
        `WITH RECURSIVE descendants AS (
           SELECT id
           FROM report_targets
           WHERE parent_id = $1
           UNION ALL
           SELECT child.id
           FROM report_targets child
           INNER JOIN descendants parent ON child.parent_id = parent.id
         )
         DELETE FROM report_targets
         WHERE id IN (SELECT id FROM descendants)`,
        [id],
        transaction,
      );

      const quarterIdByNumber = new Map<number, string>();
      const now = new Date();

      for (const quarter of payload.quarters.sort((a, b) => a.quarter_number - b.quarter_number)) {
        const quarterId = uuidv7();
        quarterIdByNumber.set(quarter.quarter_number, quarterId);

        await Database.query(
          `INSERT INTO report_targets (
             id,
             report_name,
             report_year,
             period_type,
             quarter_number,
             start_date,
             end_date,
             target_amount,
             parent_id,
             is_active,
             created_by,
             created_at,
             updated_at
           )
           VALUES ($1,$2,$3,'quarter',$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
          [
            quarterId,
            root.report_name,
            root.report_year,
            quarter.quarter_number,
            quarter.start_date,
            quarter.end_date,
            quarter.target_amount,
            root.id,
            root.is_active,
            userId,
            now,
            now,
          ],
          transaction,
        );
      }

      for (const month of payload.months.sort((a, b) => a.month_number - b.month_number)) {
        const parentQuarterId = quarterIdByNumber.get(month.quarter_number);

        await Database.query(
          `INSERT INTO report_targets (
             id,
             report_name,
             report_year,
             period_type,
             quarter_number,
             month_number,
             month_name,
             start_date,
             end_date,
             target_amount,
             parent_id,
             is_active,
             created_by,
             created_at,
             updated_at
           )
           VALUES ($1,$2,$3,'month',$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
          [
            uuidv7(),
            root.report_name,
            root.report_year,
            month.quarter_number,
            month.month_number,
            month.month_name.trim(),
            month.start_date,
            month.end_date,
            month.target_amount,
            parentQuarterId,
            root.is_active,
            userId,
            now,
            now,
          ],
          transaction,
        );
      }

      await Database.query(
        `UPDATE report_targets
         SET updated_at = $1
         WHERE id = $2`,
        [now, id],
        transaction,
      );

      await Database.commitTransaction(transaction);
      return getTargetTree(id);
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }
  };

  const getAchievement = async (id: string) => {
    const tree = await getTargetTree(id);
    if (!tree) return null;
    if (!tree.start_date || !tree.end_date) return null;

    const invoices = await getInvoicesForRange(tree.start_date, tree.end_date);
    const orders = await getOrdersForRange(tree.start_date, tree.end_date);

    return {
      year: summarizePeriod(tree, invoices, orders),
      quarters: tree.quarters.map((quarter: any) => summarizePeriod(quarter, invoices, orders)),
      months: tree.months.map((month: any) => summarizePeriod(month, invoices, orders)),
    };
  };

  const getSalesTargetAchievement = async (id: string) => {
    const result = await Database.query(
      `SELECT
         ${SALES_TARGET_SUMMARY_SELECT_COLUMNS}
       FROM report_targets rt
       LEFT JOIN users assigned_to ON assigned_to.id = rt.assigned_to_user_id
       LEFT JOIN users assigned_by ON assigned_by.id = rt.assigned_by_user_id
       LEFT JOIN LATERAL (
         SELECT COALESCE(SUM(o.total_order_amount), 0)::numeric(14,2) AS achieved_amount,
                COUNT(o.id)::int AS order_count
         FROM orders o
         WHERE o.sales_person_id = rt.assigned_to_user_id
           AND COALESCE(o.order_date, o.created_at::date) BETWEEN rt.start_date AND rt.end_date
       ) achieved ON true
       LEFT JOIN LATERAL (
         SELECT COALESCE(SUM(i.advance_amount), 0)::numeric(14,2) AS billed_amount,
                COUNT(i.id)::int AS invoice_count
         FROM invoices i
         WHERE i.sales_person_id = rt.assigned_to_user_id
           AND i.status IN ('paid', 'partially_paid')
           AND COALESCE(i.pi_date, i.created_at::date) BETWEEN rt.start_date AND rt.end_date
       ) billed ON true
       WHERE rt.id = $1
         AND rt.assigned_to_user_id IS NOT NULL
      `,
      [id],
    );

    const row = (result.rows as Array<RawReportTargetRow>)[0];
    if (!row) return null;

    const target = mapReportRow(row);

    return {
      target: {
        id: target.id,
        report_name: target.report_name,
        report_year: target.report_year,
        period_type: target.period_type,
        quarter_number: target.quarter_number,
        month_number: target.month_number,
        month_name: target.month_name,
        week_number: target.week_number,
        start_date: target.start_date,
        end_date: target.end_date,
        target_amount: target.target_amount,
        parent_id: target.parent_id,
        assigned_to_user_id: target.assigned_to_user_id,
        assigned_by_user_id: target.assigned_by_user_id,
        is_active: target.is_active,
        created_by: target.created_by,
        created_at: target.created_at,
        updated_at: target.updated_at,
      },
      assignee: {
        assigned_to_name: target.assigned_to_name ?? null,
        assigned_to_email: target.assigned_to_email ?? null,
        assigned_by_name: target.assigned_by_name ?? null,
        assigned_by_email: target.assigned_by_email ?? null,
      },
      summary: {
        target_amount: target.target_amount,
        achieved_amount: target.achieved_amount ?? 0,
        order_count: target.order_count ?? 0,
        billed_amount: target.billed_amount ?? 0,
        invoice_count: target.invoice_count ?? 0,
        remaining_amount: target.remaining_amount ?? 0,
        variance_amount: target.variance_amount ?? 0,
        achievement_percent: target.achievement_percent ?? 0,
        status: target.status ?? "achieved",
      },
    };
  };

  const getSalesTargetInvoices = async (
    id: string,
    filters: {
      page?: number;
      limit?: number;
    } = {},
  ) => {
    const target = await findSalesTargetById(id);
    if (!target?.assigned_to_user_id) return null;
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;
    const offset = (page - 1) * limit;

    const result = await Database.query(
      `SELECT
         i.id,
         i.pi_number,
         i.customer_name,
         i.total_amount,
         i.advance_amount,
         i.paid_amount,
         i.due_amount,
         i.status,
         COALESCE(i.pi_date, i.created_at::date)::text AS invoice_date
       FROM invoices i
       WHERE i.sales_person_id = $1
         AND COALESCE(i.pi_date, i.created_at::date) BETWEEN $2 AND $3
       ORDER BY COALESCE(i.pi_date, i.created_at::date) DESC, i.created_at DESC
       LIMIT $4 OFFSET $5`,
      [target.assigned_to_user_id, target.start_date, target.end_date, limit, offset],
    );

    const countResult = await Database.query(
      `SELECT COUNT(*)::text AS count
       FROM invoices i
       WHERE i.sales_person_id = $1
         AND COALESCE(i.pi_date, i.created_at::date) BETWEEN $2 AND $3`,
      [target.assigned_to_user_id, target.start_date, target.end_date],
    );

    return {
      invoices: result.rows.map((row: any) => {
        const totalAmount = Number(row.total_amount ?? 0);
        const dueAmount = Number(row.due_amount ?? 0);
        const remainingPercent = totalAmount > 0
          ? Number(((dueAmount / totalAmount) * 100).toFixed(2))
          : 0;
        return {
          id: row.id,
          pi_number: row.pi_number,
          customer_name: row.customer_name,
          total_amount: totalAmount,
          advance_amount: Number(row.advance_amount ?? 0),
          paid_amount: Number(row.paid_amount ?? 0),
          due_amount: Number(row.due_amount ?? 0),
          status: row.status,
          remaining_percent: remainingPercent,
          invoice_date: formatDateOnly(row.invoice_date),
        };
      }),
      total: Number((countResult.rows as Array<{ count: string }>)[0]?.count ?? 0),
    };
  };

  const getSalesTargetOrders = async (
    id: string,
    filters: {
      page?: number;
      limit?: number;
    } = {},
  ) => {
    const target = await findSalesTargetById(id);
    if (!target?.assigned_to_user_id) return null;
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;
    const offset = (page - 1) * limit;

    const result = await Database.query(
      `SELECT
         o.id,
         o.po_number,
         o.project_id,
         p.name AS project_name,
         o.total_order_amount,
         COALESCE(o.order_date, o.created_at::date)::text AS order_date
       FROM orders o
       LEFT JOIN projects p ON p.id = o.project_id
       WHERE o.sales_person_id = $1
         AND COALESCE(o.order_date, o.created_at::date) BETWEEN $2 AND $3
       ORDER BY COALESCE(o.order_date, o.created_at::date) DESC, o.created_at DESC
       LIMIT $4 OFFSET $5`,
      [target.assigned_to_user_id, target.start_date, target.end_date, limit, offset],
    );

    const countResult = await Database.query(
      `SELECT COUNT(*)::text AS count
       FROM orders o
       WHERE o.sales_person_id = $1
         AND COALESCE(o.order_date, o.created_at::date) BETWEEN $2 AND $3`,
      [target.assigned_to_user_id, target.start_date, target.end_date],
    );

    return {
      orders: result.rows.map((row: any) => ({
        id: row.id,
        po_number: row.po_number,
        project_id: row.project_id,
        project_name: row.project_name,
        total_order_amount: Number(row.total_order_amount ?? 0),
        order_date: formatDateOnly(row.order_date),
      })),
      total: Number((countResult.rows as Array<{ count: string }>)[0]?.count ?? 0),
    };
  };

  const getWeeklySalesTargetSummaryForDate = async (localDate: string) => {
    const result = await Database.query(
      `SELECT ${SALES_TARGET_SUMMARY_SELECT_COLUMNS}
       FROM report_targets rt
       LEFT JOIN users assigned_to ON assigned_to.id = rt.assigned_to_user_id
       LEFT JOIN users assigned_by ON assigned_by.id = rt.assigned_by_user_id
       LEFT JOIN LATERAL (
         SELECT COALESCE(SUM(o.total_order_amount), 0)::numeric(14,2) AS achieved_amount,
                COUNT(o.id)::int AS order_count
         FROM orders o
         WHERE o.sales_person_id = rt.assigned_to_user_id
           AND COALESCE(o.order_date, o.created_at::date) BETWEEN rt.start_date AND rt.end_date
       ) achieved ON true
       LEFT JOIN LATERAL (
         SELECT COALESCE(SUM(i.advance_amount), 0)::numeric(14,2) AS billed_amount,
                COUNT(i.id)::int AS invoice_count
         FROM invoices i
         WHERE i.sales_person_id = rt.assigned_to_user_id
           AND i.status IN ('paid', 'partially_paid')
           AND COALESCE(i.pi_date, i.created_at::date) BETWEEN rt.start_date AND rt.end_date
       ) billed ON true
       WHERE rt.period_type::text = ANY($2::text[])
         AND rt.assigned_to_user_id IS NOT NULL
         AND rt.start_date <= $1::date
         AND rt.end_date >= $1::date
       ORDER BY rt.assigned_to_user_id ASC,
                CASE rt.period_type
                  WHEN 'quarter' THEN 1
                  WHEN 'month' THEN 2
                  WHEN 'week' THEN 3
                  ELSE 4
                END ASC,
                rt.start_date ASC,
                rt.end_date ASC`,
      [localDate, WEEKLY_EMAIL_PERIOD_TYPES],
    );

    return (result.rows as RawReportTargetRow[]).map(mapReportRow);
  };

  const hasWeeklySalesSummarySentForAssignee = async ({
    userId,
    localDate,
  }: {
    userId: string;
    localDate: string;
  }) => {
    const result = await Database.query(
      `
        SELECT 1
        FROM report_targets
        WHERE period_type::text = ANY($3::text[])
          AND assigned_to_user_id = $1
          AND start_date <= $2::date
          AND end_date >= $2::date
          AND weekly_summary_sent_date_assignee = $2::date
        LIMIT 1
      `,
      [userId, localDate, WEEKLY_EMAIL_PERIOD_TYPES],
    );

    return result.rowCount > 0;
  };

  const markWeeklySalesSummarySentForAssignee = async ({
    userId,
    localDate,
  }: {
    userId: string;
    localDate: string;
  }) => {
    await Database.query(
      `
        UPDATE report_targets
        SET weekly_summary_sent_date_assignee = $2::date,
            updated_at = CURRENT_TIMESTAMP
        WHERE period_type::text = ANY($3::text[])
          AND assigned_to_user_id = $1
          AND start_date <= $2::date
          AND end_date >= $2::date
      `,
      [userId, localDate, WEEKLY_EMAIL_PERIOD_TYPES],
    );
  };

  const hasWeeklySalesSummarySentForManager = async ({
    userId,
    localDate,
  }: {
    userId: string;
    localDate: string;
  }) => {
    const result = await Database.query(
      `
        SELECT 1
        FROM report_targets
        WHERE period_type::text = ANY($3::text[])
          AND assigned_by_user_id = $1
          AND start_date <= $2::date
          AND end_date >= $2::date
          AND weekly_summary_sent_date_manager = $2::date
        LIMIT 1
      `,
      [userId, localDate, WEEKLY_EMAIL_PERIOD_TYPES],
    );

    return result.rowCount > 0;
  };

  const markWeeklySalesSummarySentForManager = async ({
    userId,
    localDate,
  }: {
    userId: string;
    localDate: string;
  }) => {
    await Database.query(
      `
        UPDATE report_targets
        SET weekly_summary_sent_date_manager = $2::date,
            updated_at = CURRENT_TIMESTAMP
        WHERE period_type::text = ANY($3::text[])
          AND assigned_by_user_id = $1
          AND start_date <= $2::date
          AND end_date >= $2::date
      `,
      [userId, localDate, WEEKLY_EMAIL_PERIOD_TYPES],
    );
  };

  const getMonthSummaries = async (id: string) => {
    const achievement = await getAchievement(id);
    if (!achievement) return null;
    return achievement.months;
  };

  const getQuarterSummaries = async (id: string) => {
    const achievement = await getAchievement(id);
    if (!achievement) return null;
    return achievement.quarters;
  };

  const getProjectSummary = async (id: string, filters: ProjectSummaryFilters = {}) => {
    const root = await getRootTargetById(id);
    if (!root) return null;
    if (!root.start_date || !root.end_date) return null;

    const sortBy = ALLOWED_PROJECT_SORT_COLUMNS.has(filters.sortBy ?? "")
      ? (filters.sortBy as string)
      : "project_name";
    const sortOrder = filters.sortOrder === "desc" ? "DESC" : "ASC";
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;
    const offset = (page - 1) * limit;
    const paginate = filters.paginate !== false;
    const search = filters.search?.trim() ? `%${filters.search.trim()}%` : null;
    const status = filters.status ?? null;
    const minAchievementPercent =
      typeof filters.minAchievementPercent === "number" ? filters.minAchievementPercent : null;
    const maxAchievementPercent =
      typeof filters.maxAchievementPercent === "number" ? filters.maxAchievementPercent : null;

    const cte = `
      WITH order_totals AS (
        SELECT
          project_id,
          SUM(COALESCE(total_order_amount, 0))::numeric(14,2) AS order_total
        FROM orders
        WHERE project_id IS NOT NULL
          AND COALESCE(order_date, created_at::date) BETWEEN $5 AND $6
        GROUP BY project_id
      ),
      invoice_totals AS (
        SELECT
          project_id,
          SUM(COALESCE(advance_amount, 0))::numeric(14,2) AS invoice_total,
          SUM(
            CASE
              WHEN status = 'paid' THEN 0
              ELSE COALESCE(advance_amount, 0)
            END
          )::numeric(14,2) AS remaining_amount
        FROM invoices
        WHERE project_id IS NOT NULL
          AND COALESCE(pi_date, created_at::date) BETWEEN $5 AND $6
        GROUP BY project_id
      ),
      project_financials AS (
        SELECT
          ids.project_id,
          COALESCE(p.name, 'Unknown Project') AS project_name,
          COALESCE(ot.order_total, 0)::numeric(14,2) AS order_total,
          COALESCE(it.invoice_total, 0)::numeric(14,2) AS invoice_total,
          COALESCE(it.remaining_amount, 0)::numeric(14,2) AS remaining_amount,
          CASE
            WHEN COALESCE(ot.order_total, 0) > 0
              THEN ROUND((COALESCE(it.remaining_amount, 0) / ot.order_total) * 100, 2)
            ELSE 0
          END AS remaining_percent,
          CASE
            WHEN COALESCE(ot.order_total, 0) > 0
              THEN ROUND((COALESCE(it.invoice_total, 0) / ot.order_total) * 100, 2)
            ELSE 0
          END AS achievement_percent,
          CASE
            WHEN COALESCE(it.invoice_total, 0) <= 0 THEN 'not_started'
            WHEN COALESCE(it.remaining_amount, 0) > 0 THEN 'in_progress'
            WHEN COALESCE(ot.order_total, 0) > 0 AND COALESCE(it.invoice_total, 0) >= COALESCE(ot.order_total, 0) THEN 'completed'
            ELSE 'in_progress'
          END AS status
        FROM (
          SELECT project_id FROM order_totals
          UNION
          SELECT project_id FROM invoice_totals
        ) ids
        LEFT JOIN projects p ON p.id = ids.project_id
        LEFT JOIN order_totals ot ON ot.project_id = ids.project_id
        LEFT JOIN invoice_totals it ON it.project_id = ids.project_id
      )
    `;

    const listQuery = paginate
      ? `${cte}
         SELECT *
         FROM project_financials
         WHERE ($1::text IS NULL OR project_name ILIKE $1)
           AND ($2::text IS NULL OR status = $2)
           AND ($3::numeric IS NULL OR achievement_percent >= $3)
           AND ($4::numeric IS NULL OR achievement_percent <= $4)
         ORDER BY ${sortBy} ${sortOrder}
         LIMIT $7 OFFSET $8`
      : `${cte}
         SELECT *
         FROM project_financials
         WHERE ($1::text IS NULL OR project_name ILIKE $1)
           AND ($2::text IS NULL OR status = $2)
           AND ($3::numeric IS NULL OR achievement_percent >= $3)
           AND ($4::numeric IS NULL OR achievement_percent <= $4)
         ORDER BY ${sortBy} ${sortOrder}`;

    const listParams = paginate
      ? [search, status, minAchievementPercent, maxAchievementPercent, root.start_date, root.end_date, limit, offset]
      : [search, status, minAchievementPercent, maxAchievementPercent, root.start_date, root.end_date];

    const listResult = await Database.query(listQuery, listParams);

    const countResult = await Database.query(
      `${cte}
       SELECT COUNT(*)::text AS count
       FROM project_financials
       WHERE ($1::text IS NULL OR project_name ILIKE $1)
         AND ($2::text IS NULL OR status = $2)
         AND ($3::numeric IS NULL OR achievement_percent >= $3)
         AND ($4::numeric IS NULL OR achievement_percent <= $4)`,
      [search, status, minAchievementPercent, maxAchievementPercent, root.start_date, root.end_date],
    );

    return {
      rows: listResult.rows,
      total: Number((countResult.rows as Array<{ count: string }>)[0]?.count ?? 0),
      target: root,
    };
  };

  const getProjectDetails = async (id: string, projectId: string) => {
    const root = await getRootTargetById(id);
    if (!root) return null;
    if (!root.start_date || !root.end_date) return null;

    const result = await Database.query(
      `WITH order_totals AS (
         SELECT
           o.project_id,
           SUM(COALESCE(o.total_order_amount, 0))::numeric(14,2) AS order_total,
           COUNT(*)::int AS order_count
         FROM orders o
         WHERE o.project_id = $1
           AND COALESCE(o.order_date, o.created_at::date) BETWEEN $2 AND $3
         GROUP BY o.project_id
       ),
       invoice_totals AS (
         SELECT
           i.project_id,
           SUM(COALESCE(i.advance_amount, 0))::numeric(14,2) AS invoice_total,
           COUNT(*)::int AS invoice_count,
           SUM(
             CASE
               WHEN i.status = 'paid' THEN 0
               ELSE COALESCE(i.advance_amount, 0)
             END
           )::numeric(14,2) AS remaining_amount
         FROM invoices i
         WHERE i.project_id = $1
           AND COALESCE(i.pi_date, i.created_at::date) BETWEEN $2 AND $3
         GROUP BY i.project_id
       )
       SELECT
         p.id AS project_id,
         COALESCE(p.name, 'Unknown Project') AS project_name,
         COALESCE(ot.order_total, 0)::numeric(14,2) AS order_total,
         COALESCE(ot.order_count, 0)::int AS order_count,
         COALESCE(it.invoice_total, 0)::numeric(14,2) AS invoice_total,
         COALESCE(it.invoice_count, 0)::int AS invoice_count,
         COALESCE(it.remaining_amount, 0)::numeric(14,2) AS remaining_amount,
         CASE
           WHEN COALESCE(ot.order_total, 0) > 0
             THEN ROUND((COALESCE(it.remaining_amount, 0) / ot.order_total) * 100, 2)
           ELSE 0
         END AS remaining_percent,
         CASE
           WHEN COALESCE(ot.order_total, 0) > 0
             THEN ROUND((COALESCE(it.invoice_total, 0) / ot.order_total) * 100, 2)
           ELSE 0
         END AS achievement_percent,
         CASE
           WHEN COALESCE(it.invoice_total, 0) <= 0 THEN 'not_started'
           WHEN COALESCE(it.remaining_amount, 0) > 0 THEN 'in_progress'
           WHEN COALESCE(ot.order_total, 0) > 0 AND COALESCE(it.invoice_total, 0) >= COALESCE(ot.order_total, 0) THEN 'completed'
           ELSE 'in_progress'
         END AS status
       FROM projects p
       LEFT JOIN order_totals ot ON ot.project_id = p.id
       LEFT JOIN invoice_totals it ON it.project_id = p.id
       WHERE p.id = $1`,
      [projectId, root.start_date, root.end_date],
    );

    const project = result.rows[0];
    if (!project) return null;

    const revenueTrendResult = await Database.query(
      `SELECT
         DATE_TRUNC('month', COALESCE(i.pi_date, i.created_at::date))::date::text AS month_start,
         TO_CHAR(DATE_TRUNC('month', COALESCE(i.pi_date, i.created_at::date)), 'Mon YYYY') AS month_label,
         SUM(COALESCE(i.advance_amount, 0))::numeric(14,2) AS invoice_total
       FROM invoices i
       WHERE i.project_id = $1
         AND COALESCE(i.pi_date, i.created_at::date) BETWEEN $2 AND $3
       GROUP BY 1, 2
       ORDER BY 1 ASC`,
      [projectId, root.start_date, root.end_date],
    );

    return {
      target: root,
      project,
      monthly_revenue: revenueTrendResult.rows,
    };
  };

  const getDashboardSummary = async (id: string) => {
    const achievement = await getAchievement(id);
    if (!achievement) return null;
    if (!achievement.year.start_date || !achievement.year.end_date) return null;

    const invoices = await getInvoicesForRange(achievement.year.start_date, achievement.year.end_date);
    const now = new Date();
    const currentMonth = achievement.months.find((month: any) => {
      const start = new Date(month.start_date);
      const end = new Date(month.end_date);
      return now >= start && now <= end;
    }) ?? null;
    const currentQuarter = achievement.quarters.find((quarter: any) => {
      const start = new Date(quarter.start_date);
      const end = new Date(quarter.end_date);
      return now >= start && now <= end;
    }) ?? null;
    const bestMonth = [...achievement.months].sort((a: any, b: any) => b.achieved_amount - a.achieved_amount)[0] ?? null;
    const worstMonth = [...achievement.months].sort((a: any, b: any) => a.achieved_amount - b.achieved_amount)[0] ?? null;

    const monthlyRevenueMap = new Map<string, number>();
    achievement.months.forEach((month: any) => {
      monthlyRevenueMap.set(month.start_date, 0);
    });

    invoices.forEach((invoice) => {
      const key = formatDateOnly(
        new Date(Date.UTC(
          invoice.invoice_date.getUTCFullYear(),
          invoice.invoice_date.getUTCMonth(),
          1,
        )),
      ) as string;
      if (monthlyRevenueMap.has(key)) {
        monthlyRevenueMap.set(key, Number((monthlyRevenueMap.get(key)! + invoice.advance_amount).toFixed(2)));
      }
    });

    const monthlyRevenue = achievement.months.map((month: any) => ({
      month_number: month.month_number,
      month_name: month.month_name,
      month_start: month.start_date,
      revenue: Number(monthlyRevenueMap.get(month.start_date) ?? 0),
      target_amount: month.target_amount,
      achievement_percent: month.achievement_percent,
      status: month.status,
    }));

    return {
      target: achievement.year,
      kpis: {
        target_amount: achievement.year.target_amount,
        achieved_amount: achievement.year.achieved_amount,
        remaining_amount: achievement.year.remaining_amount,
        variance_amount: achievement.year.variance_amount,
        achievement_percent: achievement.year.achievement_percent,
        status: achievement.year.status,
      },
      current_month: currentMonth,
      current_quarter: currentQuarter,
      best_month: bestMonth,
      worst_month: worstMonth,
      monthwise_revenue: monthlyRevenue,
      quarterwise_summary: achievement.quarters,
    };
  };

  return {
    createTarget,
    createSalesTarget,
    findAllTargets,
    findDuplicateSalesTarget,
    findSalesTargetById,
    getDirectChildrenTargetAmountTotal,
    listCandidateSalesTargetParents,
    attachChildSalesTargets,
    listAllSalesTargets,
    listAllSalesTargetSummary,
    getTargetById,
    getRootTargetById,
    getTargetTree,
    updateTarget,
    deleteTarget,
    updateSalesTarget,
    deleteSalesTarget,
    replacePeriods,
    getAchievement,
    getSalesTargetAchievement,
    getSalesTargetOrders,
    getSalesTargetInvoices,
    getWeeklySalesTargetSummaryForDate,
    hasWeeklySalesSummarySentForAssignee,
    markWeeklySalesSummarySentForAssignee,
    hasWeeklySalesSummarySentForManager,
    markWeeklySalesSummarySentForManager,
    getMonthSummaries,
    getQuarterSummaries,
    getProjectSummary,
    getProjectDetails,
    getDashboardSummary,
  };
};

export default makeReportModel;
