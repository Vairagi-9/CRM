import {
  assertUuid,
  enforceDailyCategoryCap,
  ensureExpenseModuleAccess,
  ensureDraftStatus,
  isSalesDepartment,
  isAdminExpenseUser,
  ensureOwnerOrAdmin,
  normalizeCappedCategory,
  parseExpenseDate,
  validateExpenseDateWithinVisitRange,
  validateVisitRangeOrder,
} from "./helpers";
import { normalizeExpenseItemPayload } from "./payloadMapper";

const MAX_ITEM_AMOUNT = 9999999999.99;

const isTwoDecimalNumber = (value: number) =>
  Math.abs(value * 100 - Math.round(value * 100)) < 1e-8;

const parseJsonObject = (value: unknown): Record<string, unknown> | null => {
  if (!value) return null;
  if (value && typeof value === "object" && !Array.isArray(value)) return value as Record<string, unknown>;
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

const FOOD_SNACKS_AMOUNT_KEYS = ["snacks", "snack", "snack_amount", "snacks_amount", "snacksAmount", "snacksRs", "snacks_rs"];
const FOOD_LUNCH_AMOUNT_KEYS = ["lunch", "lunch_amount", "lunchAmount", "lunch_rs", "lunchRs", "lunch_dinner", "lunchDinner"];
const FOOD_DINNER_AMOUNT_KEYS = ["dinner", "dinner_amount", "dinnerAmount", "dinner_rs", "dinnerRs"];

const isWholeNumber = (value: number) => Math.abs(value - Math.round(value)) < 1e-8;

const addExpenseItemUsecase = ({
  expenseModel,
  NotFoundError,
  AuthorizationError,
  ValidationError,
}: any) => {
  return async (
    expenseIdParam: string,
    payload: any,
    userId: string,
    userRole: string,
    userPermissions: string[] = [],
    userDepartment: string,
  ) => {
    ensureExpenseModuleAccess(userRole, AuthorizationError);
    const itemPayload =
      Array.isArray(payload)
        ? payload[0]
        : Array.isArray(payload?.items)
          ? payload.items[0]
          : payload;

    const normalized = normalizeExpenseItemPayload(itemPayload);

    const expenseId = assertUuid(expenseIdParam, "expense id", ValidationError);
    const expense = await expenseModel.findById(expenseId);
    if (!expense) {
      throw new NotFoundError("Expense");
    }

    ensureOwnerOrAdmin(
      expense,
      userId,
      userRole,
      userPermissions,
      AuthorizationError,
    );

    const isAdmin = isAdminExpenseUser(userRole, userPermissions);

    const effectiveAmount = (() => {
      const rawAmount = Number(normalized.amount);
      const isFoodCategory = String(normalized.category ?? "").trim().toLowerCase();
      const metadata = parseJsonObject(normalized.description);
      if (isFoodCategory !== "food" && isFoodCategory !== "meals") return rawAmount;

      if (isSalesDepartment(userDepartment)) {
        // Sales food: Snacks/Lunch/Dinner are person counts. Always prefer the entered Total Amount
        // from metadata when present; otherwise fall back to payload amount.
        const metaTotal = pickFirstFiniteNumber(metadata, FOOD_TOTAL_AMOUNT_KEYS);
        return metaTotal !== undefined ? metaTotal : rawAmount;
      }

      // Non-sales food: compute amount as snacks + lunch (+lunch_dinner fallback) + dinner when present in metadata.
      const snacks = pickFirstFiniteNumber(metadata, FOOD_SNACKS_AMOUNT_KEYS) ?? 0;
      const lunch = pickFirstFiniteNumber(metadata, FOOD_LUNCH_AMOUNT_KEYS) ?? 0;
      const dinner = pickFirstFiniteNumber(metadata, FOOD_DINNER_AMOUNT_KEYS) ?? 0;
      const hasAnyAmounts = snacks !== 0 || lunch !== 0 || dinner !== 0;
      if (!hasAnyAmounts) return rawAmount;
      return snacks + lunch + dinner;
    })();

    const amount = Number(effectiveAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new ValidationError(
        "amount must be a positive number (send amount/amount_claimed/claimed_amount)",
      );
    }
    if (!isTwoDecimalNumber(amount)) {
      throw new ValidationError("amount can have at most 2 decimal places");
    }
    if (!isSalesDepartment(userDepartment) && amount > MAX_ITEM_AMOUNT) {
      throw new ValidationError(`amount cannot be greater than ${MAX_ITEM_AMOUNT}`);
    }
    const parsedExpenseDate = parseExpenseDate(
      normalized.expense_date,
      ValidationError,
      "expense_date",
    );
    validateVisitRangeOrder(expense, ValidationError);
    validateExpenseDateWithinVisitRange(expense, parsedExpenseDate.value, ValidationError);
    const cappedCategory = normalizeCappedCategory(normalized.category);
    await enforceDailyCategoryCap({
      expenseModel,
      createdBy: String(expense.created_by),
      expenseDateKey: parsedExpenseDate.key,
      category: cappedCategory,
      amount,
      ValidationError,
      userDepartment,
    });

    const receiptUrl =
      normalized.receipt_url === undefined || normalized.receipt_url === null
        ? ""
        : String(normalized.receipt_url ?? "").trim();
    if (!receiptUrl) {
      throw new ValidationError("receipt_url (receipt) is required");
    }

    try {
      return expenseModel.addItem(expenseId, {
        expense_date: parsedExpenseDate.key,
        amount,
        title:
          normalized.title === undefined
            ? null
            : String(normalized.title ?? "").trim() || null,
        description:
          normalized.description === undefined
            ? null
            : String(normalized.description ?? "").trim() || null,
        receipt_url:
          receiptUrl,
        category:
          normalized.category === undefined ? null : String(normalized.category).trim(),
        table_type:
          normalized.table_type === undefined
            ? null
            : String(normalized.table_type).trim(),
      });
    } catch (error: any) {
      if (error?.code === "22003") {
        throw new ValidationError("amount is too large");
      }
      throw error;
    }
  };
};

export default addExpenseItemUsecase;
