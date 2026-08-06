import {
  assertUuid,
  enforceDailyCategoryCap,
  ensureExpenseModuleAccess,
  ensureDraftStatus,
  isAdminExpenseUser,
  isSalesDepartment,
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

const updateExpenseItemUsecase = ({
  expenseModel,
  NotFoundError,
  AuthorizationError,
  ValidationError,
}: any) => {
  return async (
    expenseIdParam: string,
    itemIdParam: string,
    payload: any,
    userId: string,
    userRole: string,
    userPermissions: string[] = [],
    userDepartment: string = "other",
  ) => {
    ensureExpenseModuleAccess(userRole, AuthorizationError);
    const normalized = normalizeExpenseItemPayload(payload);

    const expenseId = assertUuid(expenseIdParam, "expense id", ValidationError);
    const itemId = assertUuid(itemIdParam, "item id", ValidationError);

    const expense = await expenseModel.findById(expenseId);
    if (!expense) {
      throw new NotFoundError("Expense");
    }
    const existingItem = Array.isArray(expense.items)
      ? expense.items.find((item: any) => String(item.id) === itemId)
      : null;
    if (!existingItem) {
      throw new NotFoundError("Expense item");
    }

    ensureOwnerOrAdmin(
      expense,
      userId,
      userRole,
      userPermissions,
      AuthorizationError,
    );

    const isAdmin = isAdminExpenseUser(userRole, userPermissions);
    const requestedStatus =
      normalized.status === undefined || normalized.status === null
        ? undefined
        : String(normalized.status ?? "").trim().toLowerCase();

    if (
      requestedStatus !== undefined &&
      !["pending", "approved", "rejected"].includes(requestedStatus)
    ) {
      throw new ValidationError("Invalid expense item status");
    }

    const hasReviewFields =
      requestedStatus !== undefined ||
      normalized.approved_amount !== undefined ||
      (normalized.rejection_reason !== undefined &&
        normalized.rejection_reason !== null);

    if (!isAdmin) {
      if (hasReviewFields) {
        throw new AuthorizationError("Only admin can review expense items");
      }
      if (existingItem.status !== "pending") {
        throw new ValidationError("Only pending expense items can be updated");
      }
    }

    if (isAdmin && hasReviewFields && expense.status === "draft") {
      throw new ValidationError("Submit expense before reviewing items");
    }

    if (requestedStatus === "rejected") {
      const reason =
        typeof normalized.rejection_reason === "string"
          ? normalized.rejection_reason.trim()
          : "";
      if (!reason) {
        throw new ValidationError("rejection_reason is required for rejected items");
      }
    }

    let approvedAmount =
      normalized.approved_amount === undefined
        ? undefined
        : Number(normalized.approved_amount);
    if (
      approvedAmount !== undefined &&
      (Number.isNaN(approvedAmount) || approvedAmount < 0)
    ) {
      throw new ValidationError("approved_amount must be 0 or greater");
    }

    if (requestedStatus === "rejected" && approvedAmount === undefined) {
      approvedAmount = 0;
    }
    if (approvedAmount !== undefined) {
      if (!Number.isFinite(approvedAmount) || approvedAmount > MAX_ITEM_AMOUNT) {
        throw new ValidationError(`approved_amount cannot be greater than ${MAX_ITEM_AMOUNT}`);
      }
      if (!isTwoDecimalNumber(approvedAmount)) {
        throw new ValidationError("approved_amount can have at most 2 decimal places");
      }
    }

    const amount =
      normalized.amount === undefined ? undefined : Number(normalized.amount);
    if (amount !== undefined) {
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new ValidationError("amount must be a positive number");
      }
      if (!isTwoDecimalNumber(amount)) {
        throw new ValidationError("amount can have at most 2 decimal places");
      }
      if (!isSalesDepartment(userDepartment) && amount > MAX_ITEM_AMOUNT) {
        throw new ValidationError(`amount cannot be greater than ${MAX_ITEM_AMOUNT}`);
      }
    }

    const effectiveAmount = (() => {
      const base =
        normalized.amount === undefined
          ? Number(existingItem.amount)
          : Number(normalized.amount);

      const effectiveCategory =
        normalized.category === undefined ? existingItem.category : normalized.category;
      const normalizedCategory = String(effectiveCategory ?? "").trim().toLowerCase();
      if (normalizedCategory !== "food" && normalizedCategory !== "meals") return base;

      const effectiveDescription =
        normalized.description === undefined ? existingItem.description : normalized.description;
      const metadata = parseJsonObject(effectiveDescription);

      if (isSalesDepartment(userDepartment)) {
        // Sales food: Snacks/Lunch/Dinner are person counts. Always prefer the entered Total Amount
        // from metadata when present; otherwise fall back to payload amount.
        const metaTotal = pickFirstFiniteNumber(metadata, FOOD_TOTAL_AMOUNT_KEYS);
        return metaTotal !== undefined ? metaTotal : base;
      }

      // Non-sales food: compute amount as snacks + lunch (+lunch_dinner fallback) + dinner when present in metadata.
      const snacks = pickFirstFiniteNumber(metadata, FOOD_SNACKS_AMOUNT_KEYS) ?? 0;
      const lunch = pickFirstFiniteNumber(metadata, FOOD_LUNCH_AMOUNT_KEYS) ?? 0;
      const dinner = pickFirstFiniteNumber(metadata, FOOD_DINNER_AMOUNT_KEYS) ?? 0;
      const hasAnyAmounts = snacks !== 0 || lunch !== 0 || dinner !== 0;
      if (!hasAnyAmounts) return base;
      return snacks + lunch + dinner;
    })();
    if (Number.isNaN(effectiveAmount) || effectiveAmount <= 0) {
      throw new ValidationError("amount must be greater than 0");
    }

    if (normalized.receipt_url === null) {
      throw new ValidationError("receipt_url (receipt) is required");
    }
    const incomingReceiptUrl =
      normalized.receipt_url === undefined ? undefined : String(normalized.receipt_url ?? "").trim();
    if (incomingReceiptUrl !== undefined && !incomingReceiptUrl) {
      throw new ValidationError("receipt_url (receipt) is required");
    }
    const effectiveReceiptUrl =
      incomingReceiptUrl === undefined
        ? String(existingItem.receipt_url ?? "").trim()
        : incomingReceiptUrl;
    if (!effectiveReceiptUrl) {
      throw new ValidationError("receipt_url (receipt) is required");
    }

    const effectiveDateInput =
      normalized.expense_date === undefined
        ? existingItem.expense_date
        : normalized.expense_date;
    const parsedExpenseDate = parseExpenseDate(
      effectiveDateInput,
      ValidationError,
      "expense_date",
    );
    validateVisitRangeOrder(expense, ValidationError);
    validateExpenseDateWithinVisitRange(expense, parsedExpenseDate.value, ValidationError);

    const effectiveCategory =
      normalized.category === undefined ? existingItem.category : normalized.category;
    const cappedCategory = normalizeCappedCategory(effectiveCategory);
    await enforceDailyCategoryCap({
      expenseModel,
      createdBy: String(expense.created_by),
      expenseDateKey: parsedExpenseDate.key,
      category: cappedCategory,
      amount: effectiveAmount,
      excludeItemId: itemId,
      ValidationError,
      userDepartment,
    });

    let updated = null;
    try {
      updated = await expenseModel.updateItem(expenseId, itemId, {
        expense_date: normalized.expense_date === undefined ? undefined : parsedExpenseDate.key,
        // For sales food count-mode, ensure stored amount is the entered total amount from metadata.
        amount: effectiveAmount,
        description:
          normalized.description === undefined
            ? undefined
            : normalized.description,
        receipt_url:
          normalized.receipt_url === undefined
            ? undefined
            : effectiveReceiptUrl,
        category:
          normalized.category === undefined
            ? undefined
            : normalized.category === null
              ? null
              : String(normalized.category).trim(),
        table_type:
          normalized.table_type === undefined
            ? undefined
            : normalized.table_type === null
              ? null
              : String(normalized.table_type).trim(),
        status: requestedStatus,
        approved_amount: approvedAmount,
        rejection_reason:
          normalized.rejection_reason === undefined ||
          normalized.rejection_reason === null
            ? undefined
            : String(normalized.rejection_reason).trim(),
        approved_by: hasReviewFields ? userId : undefined,
      });
    } catch (error: any) {
      if (error?.code === "22003") {
        throw new ValidationError("amount is too large");
      }
      throw error;
    }

    if (!updated) {
      throw new NotFoundError("Expense item");
    }

    if (isAdmin && requestedStatus && ["approved", "rejected"].includes(requestedStatus)) {
      const normalizedReason =
        normalized.rejection_reason === undefined
          ? null
          : normalized.rejection_reason === null
            ? null
            : String(normalized.rejection_reason).trim();

      try {
        const finalized = await expenseModel.finalize(expenseId, {
          approved_by: userId,
          rejection_reason: normalizedReason,
        });
        if (finalized) return finalized;
      } catch (error: any) {
        if (
          error?.code !== "EXPENSE_ITEMS_PENDING" &&
          error?.code !== "EXPENSE_NO_ITEMS"
        ) {
          throw error;
        }
      }
    }

    return updated;
  };
};

export default updateExpenseItemUsecase;
