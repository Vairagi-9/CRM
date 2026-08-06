import { ExpenseItemStatus, ExpenseStatus } from "../enums/expense.enum";

const ALLOWED_SORT_COLUMNS = new Set([
  "created_at",
  "updated_at",
  "submitted_at",
  "status",
  "total_amount",
  "total_approved_amount",
  "amount_claimed",
  "amount_passed",
]);

const EXPENSE_TITLE_SQL = `COALESCE(
  NULLIF(to_jsonb(e)->>'title', ''),
  NULLIF(to_jsonb(e)->>'expense_title', ''),
  NULLIF(to_jsonb(e)->>'name', ''),
  'Untitled Expense'
)`;

const EXPENSE_DESCRIPTION_SQL = `NULLIF(
  COALESCE(
    to_jsonb(e)->>'description',
    to_jsonb(e)->>'expense_description',
    to_jsonb(e)->>'notes'
  ),
  ''
)`;

const EXPENSE_SELECT_COLUMNS = `
  e.id,
  e.project_id,
  e.amount_claimed AS total_amount,
  e.amount_passed AS total_approved_amount,
  e.so_code,
  e.visit_purpose,
  NULLIF(
    COALESCE(
      to_jsonb(e)->>'phone_number',
      to_jsonb(e)->>'contact_no',
      to_jsonb(e)->>'phone',
      to_jsonb(e)->>'mobile'
    ),
    ''
  ) AS phone_number,
  e.locations,
  e.visit_duration,
  e.amount_claimed,
  e.amount_passed,
  e.status,
  e.submitted_at,
  e.approved_by,
  e.approved_at,
  e.rejection_reason,
  e.created_by,
  e.created_at,
  e.updated_by,
  e.updated_at,
  COALESCE(
    (
      SELECT ARRAY_AGG(p.name ORDER BY p.name)
      FROM projects p
      WHERE e.project_id IS NOT NULL
        AND p.id = ANY(e.project_id)
    ),
    ARRAY[]::text[]
  ) AS project_names,
  creator.full_name AS created_by_name,
  creator.designation AS created_by_designation,
  creator.phone_numbers AS created_by_phone_numbers,
  NULLIF(creator.employee_id::text, '') AS created_by_employee_id,
  approver.full_name AS approved_by_name,
  COALESCE(NULLIF(updater.full_name, ''), NULLIF(creator.full_name, '')) AS updated_by_name
`;

const getItemSelectColumns = (
  dateColumn: string,
  includeTableType: boolean,
  includeTitle: boolean,
  includeDescription: boolean,
) => `
  i.id,
  i.expense_id,
  ${includeTitle ? "i.title" : "NULL::text"} AS title,
  ${includeDescription ? "i.description" : "NULL::text"} AS description,
  i.${dateColumn} AS expense_date,
  i.amount,
  i.approved_amount,
  i.receipt_url,
  i.category,
  ${includeTableType ? "i.table_type" : "NULL::text"} AS table_type,
  i.status,
  i.approved_by,
  i.approved_at,
  i.rejection_reason,
  i.created_at,
  i.updated_at,
  approver.full_name AS approved_by_name
`;

const EXPENSE_JOINS = `
  LEFT JOIN users creator ON creator.id = e.created_by
  LEFT JOIN users approver ON approver.id = e.approved_by
  LEFT JOIN users updater ON updater.id = e.updated_by
`;

const EFFECTIVE_EXPENSE_TOTAL_AMOUNT_SQL = `COALESCE((
  SELECT SUM(COALESCE(ti.amount, 0))
  FROM expense_items ti
  WHERE ti.expense_id = e.id
), 0)`;

const EFFECTIVE_EXPENSE_APPROVED_AMOUNT_SQL = `COALESCE((
  SELECT SUM(
    CASE
      WHEN ai.status = '${ExpenseItemStatus.APPROVED}'
        THEN COALESCE(ai.approved_amount, ai.amount, 0)
      ELSE 0
    END
  )
  FROM expense_items ai
  WHERE ai.expense_id = e.id
), 0)`;

const EFFECTIVE_EXPENSE_STATUS_SQL = `CASE
  WHEN e.status = '${ExpenseStatus.DRAFT}' THEN '${ExpenseStatus.DRAFT}'::text
  WHEN NOT EXISTS (
    SELECT 1
    FROM expense_items si
    WHERE si.expense_id = e.id
  ) THEN e.status::text
  WHEN EXISTS (
    SELECT 1
    FROM expense_items pi
    WHERE pi.expense_id = e.id
      AND pi.status = '${ExpenseItemStatus.PENDING}'
  ) THEN
    CASE
      WHEN EXISTS (
        SELECT 1
        FROM expense_items ri
        WHERE ri.expense_id = e.id
          AND ri.status IN ('${ExpenseItemStatus.APPROVED}', '${ExpenseItemStatus.REJECTED}')
      ) THEN '${ExpenseStatus.PARTIALLY_APPROVED}'::text
      ELSE '${ExpenseStatus.SUBMITTED}'::text
    END
  WHEN NOT EXISTS (
    SELECT 1
    FROM expense_items nri
    WHERE nri.expense_id = e.id
      AND nri.status <> '${ExpenseItemStatus.REJECTED}'
  ) OR ${EFFECTIVE_EXPENSE_APPROVED_AMOUNT_SQL} <= 0 THEN '${ExpenseStatus.REJECTED}'::text
  WHEN NOT EXISTS (
    SELECT 1
    FROM expense_items fai
    WHERE fai.expense_id = e.id
      AND (
        fai.status <> '${ExpenseItemStatus.APPROVED}'
        OR COALESCE(fai.approved_amount, fai.amount, 0) < COALESCE(fai.amount, 0)
      )
  ) AND ${EFFECTIVE_EXPENSE_APPROVED_AMOUNT_SQL} >= ${EFFECTIVE_EXPENSE_TOTAL_AMOUNT_SQL}
    THEN '${ExpenseStatus.APPROVED}'::text
  WHEN ${EFFECTIVE_EXPENSE_APPROVED_AMOUNT_SQL} > 0
    AND ${EFFECTIVE_EXPENSE_APPROVED_AMOUNT_SQL} < ${EFFECTIVE_EXPENSE_TOTAL_AMOUNT_SQL}
    THEN '${ExpenseStatus.PARTIALLY_APPROVED}'::text
  ELSE e.status::text
END`;

const toNumber = (value: unknown): number => {
  const num = Number(value ?? 0);
  return Number.isFinite(num) ? Number(num.toFixed(2)) : 0;
};

const parseJsonObject = (value: unknown): Record<string, unknown> | null => {
  if (!value) return null;
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (!text) return null;
  try {
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
};

const hasAnyKey = (obj: Record<string, unknown> | null, keys: string[]) => {
  if (!obj) return false;
  return keys.some((key) => (obj as any)[key] !== undefined && (obj as any)[key] !== null);
};

const pickFirstFiniteNumber = (obj: Record<string, unknown> | null, keys: string[]) => {
  if (!obj) return undefined;
  for (const key of keys) {
    const raw = (obj as any)[key];
    if (raw === undefined || raw === null || raw === "") continue;
    const num = Number(raw);
    if (Number.isFinite(num)) return num;
  }
  return undefined;
};

const FOOD_COUNT_KEYS = [
  "snacks_count",
  "snacksCount",
  "snack_count",
  "snackCount",
  "lunch_count",
  "lunchCount",
  "dinner_count",
  "dinnerCount",
];

const FOOD_TOTAL_AMOUNT_KEYS = [
  "total_amount",
  "totalAmount",
  "food_total",
  "foodTotal",
  "total",
];

const FOOD_LEGACY_AMOUNT_KEYS = [
  "snacks",
  "snack",
  "snack_amount",
  "snacks_amount",
  "snacksAmount",
  "lunch",
  "lunch_amount",
  "lunchAmount",
  "lunch_dinner",
  "lunchDinner",
  "dinner",
  "dinner_amount",
  "dinnerAmount",
];

const isWholeNumber = (value: number) => Math.abs(value - Math.round(value)) < 1e-8;

const resolveSalesFoodAmountFromDescription = (
  description: unknown,
  fallbackAmount: unknown,
) => {
  const metadata = parseJsonObject(description);
  const metaTotal = pickFirstFiniteNumber(metadata, FOOD_TOTAL_AMOUNT_KEYS);

  const hasExplicitCountKeys = hasAnyKey(metadata, FOOD_COUNT_KEYS);
  const legacySnacks = pickFirstFiniteNumber(metadata, ["snacks", "snack", "snacksAmount", "snacks_amount", "snack_amount"]);
  const legacyLunch = pickFirstFiniteNumber(metadata, ["lunch", "lunchAmount", "lunch_amount", "lunch_dinner", "lunchDinner"]);
  const legacyDinner = pickFirstFiniteNumber(metadata, ["dinner", "dinnerAmount", "dinner_amount"]);
  const legacySum = (legacySnacks ?? 0) + (legacyLunch ?? 0) + (legacyDinner ?? 0);
  const hasLegacyMealFields = legacySnacks != null || legacyLunch != null || legacyDinner != null;
  const legacyLooksLikeCounts =
    metaTotal !== undefined &&
    hasLegacyMealFields &&
    Number.isFinite(legacySum) &&
    Math.abs(metaTotal - legacySum) > 0.01 &&
    [legacySnacks, legacyLunch, legacyDinner].filter((v) => v != null).every((v) => isWholeNumber(Number(v)));

  const isCountMode = hasExplicitCountKeys || legacyLooksLikeCounts;
  if (!isCountMode) return toNumber(fallbackAmount);

  // Prefer explicit totals stored in metadata; otherwise fall back to the stored item amount.
  if (metaTotal !== undefined) return toNumber(metaTotal);
  return toNumber(fallbackAmount);
};

const normalizeBoolean = (value: unknown): boolean | undefined => {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value === "boolean") return value;

  const normalized = String(value).trim().toLowerCase();
  if (["true", "1", "yes", "y"].includes(normalized)) return true;
  if (["false", "0", "no", "n"].includes(normalized)) return false;
  return undefined;
};

const makeExpenseModel = ({ Database, uuidv7 }: any) => {
  let expenseItemColumnsCache: Set<string> | null = null;
  let expenseItemDateColumnCache: string | null = null;

  const getExpenseItemColumns = async (): Promise<Set<string>> => {
    if (expenseItemColumnsCache) return expenseItemColumnsCache;

    const result = await Database.query(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_name = 'expense_items'
         AND table_schema = ANY (current_schemas(true))`,
    );

    const columns: Set<string> = new Set(
      result.rows
        .map((row: Record<string, unknown>) => String(row.column_name ?? "").trim().toLowerCase())
        .filter((name: string) => /^[a-z_][a-z0-9_]*$/i.test(name)),
    );

    expenseItemColumnsCache = columns;
    return columns;
  };

  const resolveExpenseItemDateColumn = async (): Promise<string> => {
    if (expenseItemDateColumnCache) return expenseItemDateColumnCache;
    const columns = Array.from(await getExpenseItemColumns());

    const preferred = ["date", "expense_date", "transaction_date", "item_date"];
    const byPreference = preferred.find((name) => columns.includes(name));

    if (byPreference) {
      expenseItemDateColumnCache = byPreference;
      return byPreference;
    }

    const anyDateLike = columns.find(
      (name) =>
        name.endsWith("_date") &&
        !["created_at", "updated_at", "approved_at"].includes(name),
    );

    const resolved = anyDateLike ?? "expense_date";
    expenseItemDateColumnCache = resolved;
    return resolved;
  };

  const findExistingProjectIds = async (projectIds: string[] = []) => {
    if (!projectIds.length) return [];

    const result = await Database.query(
      `SELECT id
       FROM projects
       WHERE id = ANY($1::uuid[])`,
      [projectIds],
    );

    return result.rows.map((row: Record<string, unknown>) => row.id as string);
  };

  const getCreatorCategoryDailyTotal = async ({
    created_by,
    expense_date,
    category,
    exclude_item_id,
  }: {
    created_by: string;
    expense_date: string;
    category: "food" | "stay";
    exclude_item_id?: string;
  }) => {
    const dateColumn = await resolveExpenseItemDateColumn();
    const categoryAliases =
      category === "food"
        ? ["food", "meals"]
        : ["stay", "hotel", "lodging", "accommodation"];

    const params: unknown[] = [created_by, expense_date, categoryAliases];
    let excludeSql = "";
    if (exclude_item_id) {
      params.push(exclude_item_id);
      excludeSql = ` AND i.id <> $${params.length}::uuid`;
    }

    const result = await Database.query(
      `SELECT COALESCE(SUM(i.amount), 0)::numeric(12,2) AS total
       FROM expense_items i
       JOIN expenses e ON e.id = i.expense_id
       WHERE e.created_by = $1
         AND i.${dateColumn}::date = $2::date
         AND LOWER(COALESCE(i.category, '')) = ANY($3::text[])
         ${excludeSql}`,
      params,
    );

    return toNumber(result.rows[0]?.total);
  };

  const mapExpenseRow = (row: Record<string, unknown>) => row as any;

  const mapItemRow = (row: Record<string, unknown>) => {
    // Back-compat / sales-food fix:
    // If food counts are stored in description JSON and total amount is stored as `total_amount`/`totalAmount`/etc,
    // ensure API returns `amount` as the money value (not the snacks/lunch/dinner person counts).
    const resolvedAmount = resolveSalesFoodAmountFromDescription(
      row.description,
      row.amount,
    );
    return {
      ...row,
      amount: resolvedAmount,
    } as any;
  };

  const refreshTotals = async (expenseId: string, transaction?: any) => {
    // Compute totals in JS so sales-food (count-mode) items can contribute their real total amount
    // stored inside the description metadata.
    const itemsResult = await Database.query(
      `SELECT amount, approved_amount, description
       FROM expense_items
       WHERE expense_id = $1`,
      [expenseId],
      transaction,
    );

    const totals = (itemsResult.rows ?? []).reduce(
      (acc: { total_amount: number; total_approved_amount: number }, row: any) => {
        acc.total_amount += resolveSalesFoodAmountFromDescription(row.description, row.amount);
        acc.total_approved_amount += toNumber(row.approved_amount);
        return acc;
      },
      { total_amount: 0, total_approved_amount: 0 },
    );

    await Database.query(
      `UPDATE expenses
       SET amount_claimed = $2,
           amount_passed = $3
       WHERE id = $1`,
      [expenseId, totals.total_amount, totals.total_approved_amount],
      transaction,
    );
  };

  const getItemsByExpenseId = async (expenseId: string, transaction?: any) => {
    const dateColumn = await resolveExpenseItemDateColumn();
    const columns = await getExpenseItemColumns();
    const includeTableType = columns.has("table_type");
    const includeTitle = columns.has("title");
    const includeDescription = columns.has("description");
    const result = await Database.query(
      `SELECT ${getItemSelectColumns(dateColumn, includeTableType, includeTitle, includeDescription)}
       FROM expense_items i
       LEFT JOIN users approver ON approver.id = i.approved_by
       WHERE i.expense_id = $1
       ORDER BY i.${dateColumn} DESC, i.created_at DESC`,
      [expenseId],
      transaction,
    );

    return result.rows.map((row: Record<string, unknown>) => mapItemRow(row));
  };

  const findById = async (id: string) => {
    const result = await Database.query(
      `SELECT ${EXPENSE_SELECT_COLUMNS}
       FROM expenses e
       ${EXPENSE_JOINS}
       WHERE e.id = $1`,
      [id],
    );

    if (!result.rows[0]) return null;

    const expense = mapExpenseRow(result.rows[0]);
    const items = await getItemsByExpenseId(id);

    return {
      ...expense,
      items,
    };
  };

  const create = async (data: {
    project_id?: string[] | null;
    so_code?: string | null;
    visit_purpose?: string | null;
    phone_number?: string | null;
    locations?: string[] | null;
    visit_duration?: Record<string, unknown> | null;
    amount_claimed?: number;
    amount_passed?: number;
    created_by: string;
  }) => {
    const newId = uuidv7();

    try {
      const result = await Database.query(
        `INSERT INTO expenses (
           id, project_id, so_code, visit_purpose, phone_number, locations, visit_duration,
           amount_claimed, amount_passed, status, created_by, created_at, updated_by, updated_at
         )
         VALUES ($1, $2::uuid[], $3, $4, $5, $6::text[], $7::jsonb, $8, $9, $10, $11, CURRENT_TIMESTAMP, $11, CURRENT_TIMESTAMP)
         RETURNING id`,
        [
          newId,
          data.project_id ?? null,
          data.so_code ?? null,
          data.visit_purpose ?? null,
          data.phone_number ?? null,
          data.locations ?? null,
          data.visit_duration ?? null,
          Number.isFinite(Number(data.amount_claimed)) ? Number(data.amount_claimed) : 0,
          Number.isFinite(Number(data.amount_passed)) ? Number(data.amount_passed) : 0,
          ExpenseStatus.DRAFT,
          data.created_by,
        ],
      );

      if (!result.rows[0]) return null;
      try {
        return await findById(result.rows[0].id as string);
      } catch {
        return { id: result.rows[0].id as string };
      }
    } catch (error: any) {
      throw error;
    }
  };

  const update = async (
    id: string,
    data: {
      project_id?: string[] | null;
      so_code?: string | null;
      visit_purpose?: string | null;
      phone_number?: string | null;
      locations?: string[] | null;
      visit_duration?: Record<string, unknown> | null;
      updated_by: string;
    },
  ) => {
    const fields: string[] = [];
    const values: unknown[] = [];
    let i = 1;

    if (data.project_id !== undefined) {
      fields.push(`project_id = $${i}::uuid[]`);
      values.push(data.project_id);
      i++;
    }

    if (data.so_code !== undefined) {
      fields.push(`so_code = $${i}`);
      values.push(data.so_code);
      i++;
    }

    if (data.visit_purpose !== undefined) {
      fields.push(`visit_purpose = $${i}`);
      values.push(data.visit_purpose);
      i++;
    }

    if (data.phone_number !== undefined) {
      fields.push(`phone_number = $${i}`);
      values.push(data.phone_number);
      i++;
    }

    if (data.locations !== undefined) {
      fields.push(`locations = $${i}::text[]`);
      values.push(data.locations);
      i++;
    }

    if (data.visit_duration !== undefined) {
      fields.push(`visit_duration = $${i}::jsonb`);
      values.push(data.visit_duration);
      i++;
    }

    if (!fields.length) return findById(id);

    fields.push(`updated_by = $${i}`);
    values.push(data.updated_by);
    i++;

    fields.push(`updated_at = CURRENT_TIMESTAMP`);

    values.push(id);

    const result = await Database.query(
      `UPDATE expenses
       SET ${fields.join(", ")}
       WHERE id = $${i}
       RETURNING id`,
      values,
    );

    if (!result.rows[0]) return null;
    return findById(id);
  };

  const deleteById = async (id: string) => {
    const result = await Database.query(
      `DELETE FROM expenses
       WHERE id = $1
       RETURNING id`,
      [id],
    );

    return Boolean(result.rows[0]);
  };

  const bulkDeleteByIds = async (ids: string[]) => {
    if (!ids.length) return [];

    const result = await Database.query(
      `DELETE FROM expenses
       WHERE id = ANY($1::uuid[])
       RETURNING id`,
      [ids],
    );

    return result.rows.map((row: Record<string, unknown>) => row.id as string);
  };

  const submit = async (id: string, userId: string) => {
    const itemCountResult = await Database.query(
      `SELECT COUNT(*)::int AS total
       FROM expense_items
       WHERE expense_id = $1`,
      [id],
    );

    const count = Number(itemCountResult.rows[0]?.total ?? 0);
    if (count === 0) {
      const err: any = new Error("Expense must have at least one item before submit");
      err.code = "EXPENSE_NO_ITEMS";
      throw err;
    }

    const result = await Database.query(
      `UPDATE expenses
       SET status = $2,
           submitted_at = CURRENT_TIMESTAMP,
           updated_by = $3,
           updated_at = CURRENT_TIMESTAMP,
           rejection_reason = NULL
       WHERE id = $1
         AND status = $4
       RETURNING id`,
      [id, ExpenseStatus.SUBMITTED, userId, ExpenseStatus.DRAFT],
    );

    if (!result.rows[0]) return null;
    return findById(id);
  };

  const addItem = async (
    expenseId: string,
    data: {
      expense_date: string;
      amount: number;
      title?: string | null;
      description?: string | null;
      receipt_url?: string | null;
      category?: string | null;
      table_type?: string | null;
    },
  ) => {
    const transaction = await Database.beginTransaction();

    try {
      const dateColumn = await resolveExpenseItemDateColumn();
      const columns = await getExpenseItemColumns();
      const includeTableType = columns.has("table_type");
      const includeTitle = columns.has("title");
      const includeDescription = columns.has("description");

      const insertColumns = [
        "id",
        "expense_id",
        dateColumn,
        "amount",
        "approved_amount",
        "receipt_url",
        "category",
        "status",
      ];
      const insertValuesSql = ["$1", "$2", "$3", "$4", "0", "$5", "$6", "$7"];
      const params: unknown[] = [
        uuidv7(),
        expenseId,
        data.expense_date,
        data.amount,
        data.receipt_url ?? null,
        data.category ?? null,
        ExpenseItemStatus.PENDING,
      ];
      let paramIndex = 8;

      if (includeTitle) {
        insertColumns.push("title");
        insertValuesSql.push(`$${paramIndex}`);
        params.push(data.title?.trim() || data.category?.trim() || "Expense Item");
        paramIndex++;
      }

      if (includeDescription) {
        insertColumns.push("description");
        insertValuesSql.push(`$${paramIndex}`);
        params.push(data.description?.trim() || null);
        paramIndex++;
      }

      if (includeTableType) {
        insertColumns.push("table_type");
        insertValuesSql.push(`$${paramIndex}`);
        params.push(data.table_type?.trim() || null);
      }

      insertColumns.push("created_at", "updated_at");
      insertValuesSql.push("CURRENT_TIMESTAMP", "CURRENT_TIMESTAMP");

      const insertResult = await Database.query(
        `INSERT INTO expense_items (
           ${insertColumns.join(", ")}
         )
         VALUES (${insertValuesSql.join(", ")})
         RETURNING id`,
        params,
        transaction,
      );

      await refreshTotals(expenseId, transaction);
      await Database.commitTransaction(transaction);

      if (!insertResult.rows[0]) return null;
      return findById(expenseId);
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }
  };

  const updateItem = async (
    expenseId: string,
    itemId: string,
    data: {
      expense_date?: string;
      amount?: number;
      title?: string | null;
      description?: string | null;
      receipt_url?: string | null;
      category?: string | null;
      table_type?: string | null;
      status?: string;
      approved_amount?: number;
      rejection_reason?: string | null;
      approved_by?: string;
    },
  ) => {
    const transaction = await Database.beginTransaction();

    try {
      const dateColumn = await resolveExpenseItemDateColumn();
      const columns = await getExpenseItemColumns();
      const fields: string[] = [];
      const values: unknown[] = [];
      let i = 1;

      if (data.expense_date !== undefined) {
        fields.push(`${dateColumn} = $${i}`);
        values.push(data.expense_date);
        i++;
      }

      if (data.amount !== undefined) {
        fields.push(`amount = $${i}`);
        values.push(data.amount);
        i++;
      }

      if (columns.has("title") && data.title !== undefined) {
        fields.push(`title = $${i}`);
        values.push(data.title);
        i++;
      }

      if (columns.has("description") && data.description !== undefined) {
        fields.push(`description = $${i}`);
        values.push(data.description);
        i++;
      }

      if (data.receipt_url !== undefined) {
        fields.push(`receipt_url = $${i}`);
        values.push(data.receipt_url);
        i++;
      }

      if (data.category !== undefined) {
        fields.push(`category = $${i}`);
        values.push(data.category);
        i++;
      }

      if (columns.has("table_type") && data.table_type !== undefined) {
        fields.push(`table_type = $${i}`);
        values.push(data.table_type);
        i++;
      }

      if (data.status !== undefined) {
        fields.push(`status = $${i}`);
        values.push(data.status);
        i++;
      }

      if (data.approved_amount !== undefined) {
        fields.push(`approved_amount = $${i}`);
        values.push(data.approved_amount);
        i++;
      }

      if (data.rejection_reason !== undefined) {
        fields.push(`rejection_reason = $${i}`);
        values.push(data.rejection_reason);
        i++;
      }

      if (data.approved_by !== undefined) {
        fields.push(`approved_by = $${i}`);
        values.push(data.approved_by);
        i++;
        fields.push(`approved_at = CURRENT_TIMESTAMP`);
      }

      if (!fields.length) {
        await Database.rollbackTransaction(transaction);
        return findById(expenseId);
      }

      fields.push(`updated_at = CURRENT_TIMESTAMP`);

      values.push(expenseId, itemId);

      const result = await Database.query(
        `UPDATE expense_items
         SET ${fields.join(", ")}
         WHERE expense_id = $${i}
           AND id = $${i + 1}
         RETURNING id`,
        values,
        transaction,
      );

      if (!result.rows[0]) {
        await Database.rollbackTransaction(transaction);
        return null;
      }

      await refreshTotals(expenseId, transaction);
      await Database.commitTransaction(transaction);
      return findById(expenseId);
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }
  };

  const deleteItem = async (expenseId: string, itemId: string) => {
    const transaction = await Database.beginTransaction();

    try {
      const result = await Database.query(
        `DELETE FROM expense_items
         WHERE expense_id = $1
           AND id = $2
         RETURNING id`,
        [expenseId, itemId],
        transaction,
      );

      if (!result.rows[0]) {
        await Database.rollbackTransaction(transaction);
        return false;
      }

      await refreshTotals(expenseId, transaction);
      await Database.commitTransaction(transaction);
      return true;
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }
  };

  const setItemDecision = async (
    expenseId: string,
    itemId: string,
    data: {
      status: "approved" | "rejected";
      approved_amount?: number;
      rejection_reason?: string | null;
      approved_by: string;
    },
  ) => {
    const transaction = await Database.beginTransaction();

    try {
      const itemResult = await Database.query(
        `SELECT amount
         FROM expense_items
         WHERE expense_id = $1
           AND id = $2`,
        [expenseId, itemId],
        transaction,
      );

      if (!itemResult.rows[0]) {
        await Database.rollbackTransaction(transaction);
        return null;
      }

      const claimedAmount = toNumber(itemResult.rows[0].amount);
      const approvedAmount =
        data.status === ExpenseItemStatus.APPROVED
          ? toNumber(data.approved_amount ?? claimedAmount)
          : 0;

      await Database.query(
        `UPDATE expense_items
         SET status = $3,
             approved_amount = $4,
             approved_by = $5,
             approved_at = CURRENT_TIMESTAMP,
             rejection_reason = $6,
             updated_at = CURRENT_TIMESTAMP
         WHERE expense_id = $1
           AND id = $2`,
        [
          expenseId,
          itemId,
          data.status,
          approvedAmount,
          data.approved_by,
          data.status === ExpenseItemStatus.REJECTED ? (data.rejection_reason ?? null) : null,
        ],
        transaction,
      );

      await refreshTotals(expenseId, transaction);
      await Database.commitTransaction(transaction);
      return findById(expenseId);
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }
  };

  const finalize = async (
    expenseId: string,
    data: { approved_by: string; rejection_reason?: string | null },
  ) => {
    const transaction = await Database.beginTransaction();

    try {
      const statsResult = await Database.query(
        `SELECT
           COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE status = 'approved')::int AS approved_count,
           COUNT(*) FILTER (WHERE status = 'rejected')::int AS rejected_count,
           COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_count
         FROM expense_items
         WHERE expense_id = $1`,
        [expenseId],
        transaction,
      );

      const stats = statsResult.rows[0] ?? {
        total: 0,
        approved_count: 0,
        rejected_count: 0,
        pending_count: 0,
      };

      const pendingCount = Number(stats.pending_count ?? 0);
      const total = Number(stats.total ?? 0);
      const approvedCount = Number(stats.approved_count ?? 0);
      const rejectedCount = Number(stats.rejected_count ?? 0);

      if (total === 0) {
        const err: any = new Error("Cannot finalize expense without items");
        err.code = "EXPENSE_NO_ITEMS";
        throw err;
      }

      if (pendingCount > 0) {
        const err: any = new Error("All expense items must be reviewed before finalizing");
        err.code = "EXPENSE_ITEMS_PENDING";
        throw err;
      }

      let nextStatus: string = ExpenseStatus.PARTIALLY_APPROVED;
      if (rejectedCount === total) {
        nextStatus = ExpenseStatus.REJECTED;
      } else if (approvedCount === total) {
        // Check if all approved amounts equal the claimed amounts (full approval)
        const amountsResult = await Database.query(
          `SELECT COALESCE(SUM(amount), 0)::numeric AS total_claimed,
                  COALESCE(SUM(approved_amount), 0)::numeric AS total_approved
           FROM expense_items
           WHERE expense_id = $1`,
          [expenseId],
          transaction,
        );
        const totalClaimed = Number(amountsResult.rows[0]?.total_claimed ?? 0);
        const totalApproved = Number(amountsResult.rows[0]?.total_approved ?? 0);
        nextStatus =
          totalApproved >= totalClaimed
            ? ExpenseStatus.APPROVED
            : ExpenseStatus.PARTIALLY_APPROVED;
      }

      await refreshTotals(expenseId, transaction);

      await Database.query(
        `UPDATE expenses
         SET status = $2,
             approved_by = $3,
             approved_at = CURRENT_TIMESTAMP,
             rejection_reason = $4,
             updated_by = $3,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [
          expenseId,
          nextStatus,
          data.approved_by,
          (
            nextStatus === ExpenseStatus.REJECTED ||
            nextStatus === ExpenseStatus.PARTIALLY_APPROVED
          )
            ? (data.rejection_reason ?? null)
            : null,
        ],
        transaction,
      );

      await Database.commitTransaction(transaction);
      return findById(expenseId);
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }
  };

  const findAll = async (filters: Record<string, any> = {}) => {
    const dateColumn = await resolveExpenseItemDateColumn();
    const columns = await getExpenseItemColumns();
    const conditions: string[] = [];
    const values: unknown[] = [];
    let i = 1;
    const normalizeBoolean = (value: unknown): boolean | undefined => {
      if (typeof value === "boolean") return value;
      if (typeof value === "string") {
        const normalized = value.trim().toLowerCase();
        if (normalized === "true") return true;
        if (normalized === "false") return false;
      }
      return undefined;
    };

    if (filters.created_by) {
      conditions.push(`e.created_by = $${i}`);
      values.push(filters.created_by);
      i++;
    }

    if (filters.team_access_user_id) {
      conditions.push(`(
        e.created_by = $${i}
        OR e.created_by IN (
          WITH RECURSIVE subordinate_chain AS (
            SELECT id FROM users WHERE manager_id = $${i}::uuid
            UNION ALL
            SELECT u.id
            FROM users u
            INNER JOIN subordinate_chain sc ON u.manager_id = sc.id
          )
          SELECT id FROM subordinate_chain
        )
      )`);
      values.push(filters.team_access_user_id);
      i++;
    }

    if (filters.exclude_other_draft_expenses && filters.current_user_id) {
      conditions.push(`(e.status <> $${i} OR e.created_by = $${i + 1})`);
      values.push(ExpenseStatus.DRAFT, filters.current_user_id);
      i += 2;
    }

    if (filters.updated_by) {
      conditions.push(`e.updated_by = $${i}`);
      values.push(filters.updated_by);
      i++;
    }

    if (filters.approved_by) {
      conditions.push(`e.approved_by = $${i}`);
      values.push(filters.approved_by);
      i++;
    }

    if (filters.project_id) {
      conditions.push(`$${i}::uuid = ANY(COALESCE(e.project_id, ARRAY[]::uuid[]))`);
      values.push(filters.project_id);
      i++;
    }

    if (Array.isArray(filters.project_ids) && filters.project_ids.length) {
      conditions.push(`COALESCE(e.project_id, ARRAY[]::uuid[]) && $${i}::uuid[]`);
      values.push(filters.project_ids);
      i++;
    }

    if (filters.status) {
      conditions.push(`${EFFECTIVE_EXPENSE_STATUS_SQL} = $${i}`);
      values.push(String(filters.status).toLowerCase());
      i++;
    }

    if (filters.so_code) {
      conditions.push(`COALESCE(e.so_code, '') ILIKE $${i}`);
      values.push(`%${String(filters.so_code).trim()}%`);
      i++;
    }

    if (filters.location) {
      conditions.push(`EXISTS (
        SELECT 1
        FROM UNNEST(COALESCE(e.locations, ARRAY[]::text[])) AS loc
        WHERE loc ILIKE $${i}
      )`);
      values.push(`%${String(filters.location).trim()}%`);
      i++;
    }

    if (filters.start_date) {
      conditions.push(`e.created_at >= $${i}`);
      values.push(filters.start_date);
      i++;
    }

    if (filters.end_date) {
      conditions.push(`e.created_at <= $${i}`);
      values.push(filters.end_date);
      i++;
    }

    if (filters.submitted_start_date) {
      conditions.push(`e.submitted_at >= $${i}`);
      values.push(filters.submitted_start_date);
      i++;
    }

    if (filters.submitted_end_date) {
      conditions.push(`e.submitted_at <= $${i}`);
      values.push(filters.submitted_end_date);
      i++;
    }

    if (filters.approved_start_date) {
      conditions.push(`e.approved_at >= $${i}`);
      values.push(filters.approved_start_date);
      i++;
    }

    if (filters.approved_end_date) {
      conditions.push(`e.approved_at <= $${i}`);
      values.push(filters.approved_end_date);
      i++;
    }

    if (filters.updated_start_date) {
      conditions.push(`e.updated_at >= $${i}`);
      values.push(filters.updated_start_date);
      i++;
    }

    if (filters.updated_end_date) {
      conditions.push(`e.updated_at <= $${i}`);
      values.push(filters.updated_end_date);
      i++;
    }

    if (filters.min_total_amount !== undefined) {
      conditions.push(`e.amount_claimed >= $${i}`);
      values.push(Number(filters.min_total_amount));
      i++;
    }

    if (filters.max_total_amount !== undefined) {
      conditions.push(`e.amount_claimed <= $${i}`);
      values.push(Number(filters.max_total_amount));
      i++;
    }

    if (filters.min_approved_amount !== undefined) {
      conditions.push(`e.amount_passed >= $${i}`);
      values.push(Number(filters.min_approved_amount));
      i++;
    }

    if (filters.max_approved_amount !== undefined) {
      conditions.push(`e.amount_passed <= $${i}`);
      values.push(Number(filters.max_approved_amount));
      i++;
    }

    const hasPendingItems = normalizeBoolean(filters.has_pending_items);
    if (hasPendingItems !== undefined) {
      conditions.push(
        hasPendingItems
          ? `EXISTS (SELECT 1 FROM expense_items pi WHERE pi.expense_id = e.id AND pi.status = 'pending')`
          : `NOT EXISTS (SELECT 1 FROM expense_items pi WHERE pi.expense_id = e.id AND pi.status = 'pending')`,
      );
    }

    const hasRejectedItems = normalizeBoolean(filters.has_rejected_items);
    if (hasRejectedItems !== undefined) {
      conditions.push(
        hasRejectedItems
          ? `EXISTS (SELECT 1 FROM expense_items ri WHERE ri.expense_id = e.id AND ri.status = 'rejected')`
          : `NOT EXISTS (SELECT 1 FROM expense_items ri WHERE ri.expense_id = e.id AND ri.status = 'rejected')`,
      );
    }

    const itemConditions: string[] = [];

    if (filters.item_status) {
      itemConditions.push(`fi.status = $${i}`);
      values.push(String(filters.item_status).toLowerCase());
      i++;
    }

    if (filters.item_category) {
      itemConditions.push(`LOWER(COALESCE(fi.category, '')) = LOWER($${i})`);
      values.push(String(filters.item_category).trim());
      i++;
    }

    if (columns.has("table_type") && filters.table_type) {
      itemConditions.push(`UPPER(COALESCE(fi.table_type, '')) = UPPER($${i})`);
      values.push(String(filters.table_type).trim());
      i++;
    }

    if (filters.item_start_date) {
      itemConditions.push(`fi.${dateColumn} >= $${i}`);
      values.push(filters.item_start_date);
      i++;
    }

    if (filters.item_end_date) {
      itemConditions.push(`fi.${dateColumn} <= $${i}`);
      values.push(filters.item_end_date);
      i++;
    }

    if (filters.min_item_amount !== undefined) {
      itemConditions.push(`fi.amount >= $${i}`);
      values.push(Number(filters.min_item_amount));
      i++;
    }

    if (filters.max_item_amount !== undefined) {
      itemConditions.push(`fi.amount <= $${i}`);
      values.push(Number(filters.max_item_amount));
      i++;
    }

    if (itemConditions.length) {
      conditions.push(
        `EXISTS (
          SELECT 1
          FROM expense_items fi
          WHERE fi.expense_id = e.id
            AND ${itemConditions.join(" AND ")}
        )`,
      );
    }

    if (filters.search) {
      conditions.push(`(
        COALESCE(e.so_code, '') ILIKE $${i}
        OR COALESCE(e.visit_purpose, '') ILIKE $${i}
        OR COALESCE(creator.full_name, '') ILIKE $${i}
        OR EXISTS (
          SELECT 1
          FROM projects sp
          WHERE e.project_id IS NOT NULL
            AND sp.id = ANY(e.project_id)
            AND sp.name ILIKE $${i}
        )
      )`);
      values.push(`%${filters.search}%`);
      i++;
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const rawSortBy = ALLOWED_SORT_COLUMNS.has(filters.sortBy) ? filters.sortBy : "created_at";
    const sortBy =
      rawSortBy === "total_amount"
        ? "amount_claimed"
        : rawSortBy === "total_approved_amount"
          ? "amount_passed"
          : rawSortBy;
    const sortOrder = filters.sortOrder === "asc" ? "ASC" : "DESC";
    const sortColumnSql = sortBy === "title" ? EXPENSE_TITLE_SQL : `e.${sortBy}`;
    const limit = Math.min(Number(filters.limit ?? 10), 100);
    const page = Math.max(Number(filters.page ?? 1), 1);
    const offset = (page - 1) * limit;

    const [countResult, dataResult] = await Promise.all([
      Database.query(
        `SELECT COUNT(e.id)::int AS total
         FROM expenses e
         ${EXPENSE_JOINS}
         ${whereClause}`,
        values,
      ),
      Database.query(
        `SELECT ${EXPENSE_SELECT_COLUMNS}
         FROM expenses e
         ${EXPENSE_JOINS}
         ${whereClause}
         ORDER BY ${sortColumnSql} ${sortOrder}, e.id ${sortOrder}
         LIMIT $${i} OFFSET $${i + 1}`,
        [...values, limit, offset],
      ),
    ]);

    const expenses = dataResult.rows.map((row: Record<string, unknown>) => mapExpenseRow(row));

    if (!expenses.length) {
      return {
        expenses,
        total: Number(countResult.rows[0]?.total ?? 0),
      };
    }

    const expenseIds = expenses.map((expense: any) => expense.id);
    const includeTableType = columns.has("table_type");
    const includeTitle = columns.has("title");
    const includeDescription = columns.has("description");
    const itemsResult = await Database.query(
      `SELECT ${getItemSelectColumns(dateColumn, includeTableType, includeTitle, includeDescription)}
       FROM expense_items i
       LEFT JOIN users approver ON approver.id = i.approved_by
       WHERE i.expense_id = ANY($1::uuid[])
       ORDER BY i.${dateColumn} DESC, i.created_at DESC`,
      [expenseIds],
    );

    const itemsByExpenseId = new Map<string, Array<Record<string, unknown>>>();

    for (const row of itemsResult.rows) {
      const mappedItem = mapItemRow(row as Record<string, unknown>);
      const existing = itemsByExpenseId.get(mappedItem.expense_id) ?? [];
      existing.push(mappedItem);
      itemsByExpenseId.set(mappedItem.expense_id, existing);
    }

    return {
      expenses: expenses.map((expense: any) => ({
        ...expense,
        items: itemsByExpenseId.get(expense.id) ?? [],
      })),
      total: Number(countResult.rows[0]?.total ?? 0),
    };
  };

  const isUserInManagerChain = async (managerId: string, subordinateId: string): Promise<boolean> => {
    if (!subordinateId || !managerId) return false;
    try {
      const result = await Database.query(`
        WITH RECURSIVE subordinate_chain AS (
          SELECT id FROM users WHERE manager_id = $1::uuid
          UNION ALL
          SELECT u.id
          FROM users u
          INNER JOIN subordinate_chain sc ON u.manager_id = sc.id
        )
        SELECT 1 FROM subordinate_chain WHERE id = $2::uuid LIMIT 1
      `, [managerId, subordinateId]);
      return (result.rowCount ?? 0) > 0;
    } catch {
      return false;
    }
  };

  return {
    findExistingProjectIds,
    getCreatorCategoryDailyTotal,
    create,
    findById,
    findAll,
    update,
    deleteById,
    bulkDeleteByIds,
    submit,
    addItem,
    updateItem,
    deleteItem,
    setItemDecision,
    finalize,
    isUserInManagerChain,
    setStatus: async (expenseId: string, data: { status: string; updated_by: string; rejection_reason?: string | null }) => {
      const values: unknown[] = [expenseId, data.status, data.updated_by, data.rejection_reason ?? null];
      await Database.query(
        `UPDATE expenses
         SET status = $2,
             rejection_reason = $4,
             updated_by = $3,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        values,
      );

      return findById(expenseId);
    },
  };
};

export default makeExpenseModel;
