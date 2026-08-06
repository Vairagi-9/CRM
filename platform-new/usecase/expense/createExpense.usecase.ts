import { ExpenseStatus } from "../../enums/expense.enum";
import {
  assertUuidArray,
  enforceDailyCategoryCap,
  ensureExpenseModuleAccess,
  isSalesDepartment,
  mergeAndComputeVisitDuration,
  normalizeCappedCategory,
  parseExpenseDate,
  validateExpensePhoneNumber,
  validateExpenseDateWithinVisitRange,
  validateVisitRangeOrder,
} from "./helpers";
import { normalizeExpenseItemPayload, normalizeExpensePayload } from "./payloadMapper";

const MAX_ITEM_AMOUNT = 9999999999.99;
const isTwoDecimalNumber = (value: number) =>
  Math.abs(value * 100 - Math.round(value * 100)) < 1e-8;

const createExpenseUsecase = ({
  expenseModel,
  ValidationError,
  AuthorizationError,
}: any) => {
  return async (
    payload: any,
    userId: string,
    userRole: string,
    userDepartment: string = "other",
  ) => {
    ensureExpenseModuleAccess(userRole, AuthorizationError);
    const sourcePayload =
      payload && typeof payload === "object"
        ? payload?.data && typeof payload.data === "object"
          ? { ...payload, ...payload.data }
          : payload?.expense && typeof payload.expense === "object"
            ? { ...payload, ...payload.expense }
            : payload
        : payload;
    const normalized = normalizeExpensePayload(sourcePayload);

    const status =
      normalized.status === null || normalized.status === undefined
        ? ExpenseStatus.DRAFT
        : String(normalized.status).trim().toLowerCase();

    if (![ExpenseStatus.DRAFT, ExpenseStatus.SUBMITTED].includes(status as ExpenseStatus)) {
      throw new ValidationError("status must be either draft or submitted");
    }

    const normalizeKey = (value: string) =>
      String(value ?? "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
    const source = sourcePayload && typeof sourcePayload === "object" ? sourcePayload : {};
    const getByAliases = (keys: string[]) => {
      for (const [rawKey, rawValue] of Object.entries(source)) {
        const normalizedKey = normalizeKey(rawKey);
        if (keys.some((key) => normalizedKey === normalizeKey(key))) {
          return rawValue;
        }
      }
      return undefined;
    };
    const rawPhone =
      getByAliases([
        "phone_number",
        "phoneNumber",
        "phone number",
        "phone",
        "mobile",
        "mobileNumber",
        "contact_no",
        "contactNo",
        "contact number",
        "contactNumber",
      ]) ?? normalized.phone_number;

    validateExpensePhoneNumber(rawPhone, ValidationError, "phone_number");

    const items = Array.isArray(normalized.items) ? normalized.items : [];
    const projectIds = assertUuidArray(
      normalized.project_id,
      "project_id",
      ValidationError,
    );

    if (Array.isArray(projectIds) && projectIds.length > 20) {
      throw new ValidationError("project_id can contain at most 20 projects");
    }

    if (Array.isArray(projectIds) && projectIds.length) {
      const existingIds = await expenseModel.findExistingProjectIds(projectIds);
      const existingSet = new Set(existingIds);
      const missing = projectIds.filter((id) => !existingSet.has(id));
      if (missing.length) {
        throw new ValidationError(`Invalid project_id(s): ${missing.join(", ")}`);
      }
    }

    const computedVisitDuration = mergeAndComputeVisitDuration({
      incoming:
        normalized.visit_duration && typeof normalized.visit_duration === "object"
          ? (normalized.visit_duration as Record<string, unknown>)
          : normalized.visit_duration === null
            ? null
            : undefined,
      existing: null,
      ValidationError,
    });

    validateVisitRangeOrder({ visit_duration: computedVisitDuration }, ValidationError);

    try {
      const created = await expenseModel.create({
        project_id: projectIds ?? null,
        so_code: normalized.so_code ?? null,
        visit_purpose: normalized.visit_purpose ?? null,
        phone_number: normalized.phone_number ?? null,
        locations: Array.isArray(normalized.locations)
          ? normalized.locations.map((loc: unknown) => String(loc ?? "").trim()).filter(Boolean)
          : null,
        visit_duration: computedVisitDuration ?? null,
        amount_claimed: normalized.amount_claimed === undefined ? 0 : Number(normalized.amount_claimed),
        amount_passed: normalized.amount_passed === undefined ? 0 : Number(normalized.amount_passed),
        created_by: userId,
      });

      if (!created) {
        return null;
      }

      validateVisitRangeOrder(created, ValidationError);

      let expense = created;

      for (const rawItem of items) {
        const item = normalizeExpenseItemPayload(rawItem);
        const amount = Number(item?.amount);

        if (!Number.isFinite(amount) || amount <= 0) {
          throw new ValidationError("Each item amount must be greater than 0");
        }
        if (!isTwoDecimalNumber(amount)) {
          throw new ValidationError("Each item amount can have at most 2 decimal places");
        }
        if (!isSalesDepartment(userDepartment) && amount > MAX_ITEM_AMOUNT) {
          throw new ValidationError(`Each item amount cannot be greater than ${MAX_ITEM_AMOUNT}`);
        }

        const receiptUrl =
          item?.receipt_url === undefined || item?.receipt_url === null
            ? ""
            : String(item.receipt_url ?? "").trim();
        if (!receiptUrl) {
          throw new ValidationError("receipt_url (receipt) is required for each item");
        }

        const parsedExpenseDate = parseExpenseDate(
          item?.expense_date,
          ValidationError,
          "expense_date",
        );
        validateExpenseDateWithinVisitRange(
          created,
          parsedExpenseDate.value,
          ValidationError,
        );

        const cappedCategory = normalizeCappedCategory(item?.category);
        await enforceDailyCategoryCap({
          expenseModel,
          createdBy: userId,
          expenseDateKey: parsedExpenseDate.key,
          category: cappedCategory,
          amount,
          ValidationError,
          userDepartment,
        });

        expense = await expenseModel.addItem(created.id, {
          expense_date: parsedExpenseDate.key,
          amount,
          receipt_url: receiptUrl,
          category:
            item?.category === undefined ? null : String(item.category).trim(),
          table_type:
            item?.table_type === undefined ? null : String(item.table_type).trim(),
        });
      }

      if (status === ExpenseStatus.SUBMITTED) {
        expense = await expenseModel.submit(created.id, userId);
      }

      return expense;
    } catch (error: any) {
      if (error?.code === "EXPENSE_NO_ITEMS") {
        throw new ValidationError(error.message);
      }
      if (error?.code === "22003") {
        throw new ValidationError("amount is too large");
      }
      throw error;
    }
  };
};

export default createExpenseUsecase;
