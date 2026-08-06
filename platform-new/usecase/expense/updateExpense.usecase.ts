import { ExpenseStatus } from "../../enums/expense.enum";
import {
  assertUuid,
  assertUuidArray,
  ensureExpenseModuleAccess,
  ensureDraftStatus,
  isAdminExpenseUser,
  ensureOwnerOrAdmin,
  mergeAndComputeVisitDuration,
  validateExpensePhoneNumber,
  parseExpenseDate,
  validateExpenseDateWithinVisitRange,
  validateVisitRangeOrder,
} from "./helpers";
import { normalizeExpensePayload } from "./payloadMapper";

const updateExpenseUsecase = ({
  expenseModel,
  NotFoundError,
  AuthorizationError,
  ValidationError,
}: any) => {
  return async (
    id: string,
    payload: any,
    userId: string,
    userRole: string,
    userPermissions: string[] = [],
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

    const expenseId = assertUuid(id, "id", ValidationError);
    const existing = await expenseModel.findById(expenseId);
    if (!existing) {
      throw new NotFoundError("Expense");
    }

    ensureOwnerOrAdmin(
      existing,
      userId,
      userRole,
      userPermissions,
      AuthorizationError,
    );

    const isAdmin = isAdminExpenseUser(userRole, userPermissions);
    const normalizeKey = (value: string) =>
      String(value ?? "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
    const source = sourcePayload && typeof sourcePayload === "object" ? sourcePayload : {};
    const normalizedKeys = new Set(
      Object.keys(source).map((key) => normalizeKey(key)),
    );
    const hasAnyAlias = (keys: string[]) =>
      keys.some((key) => normalizedKeys.has(normalizeKey(key)));
    const getByAliases = (keys: string[]) => {
      for (const [rawKey, rawValue] of Object.entries(source)) {
        const normalizedKey = normalizeKey(rawKey);
        if (keys.some((key) => normalizedKey === normalizeKey(key))) {
          return rawValue;
        }
      }
      return undefined;
    };
    const hasAnyPrefix = (prefixes: string[]) => {
      const normalizedPrefixes = prefixes.map((prefix) => normalizeKey(prefix));
      for (const key of normalizedKeys) {
        if (normalizedPrefixes.some((prefix) => key.startsWith(prefix))) return true;
      }
      return false;
    };

    const hasSoCode = hasAnyAlias(["so_code", "soCode", "socode", "so code"]);
    const hasVisitPurpose = hasAnyAlias([
      "visit_purpose",
      "visitPurpose",
      "visit purpose",
      "purpose",
    ]);
    const hasPhoneNumber = hasAnyAlias([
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
    ]);
    const phoneNumberValue = hasPhoneNumber
      ? (() => {
          const raw =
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
          if (raw === undefined) return undefined;
          if (raw === null) return null;
          const trimmed = String(raw ?? "").trim();
          return trimmed ? trimmed : null;
        })()
      : undefined;

    validateExpensePhoneNumber(phoneNumberValue, ValidationError, "phone_number");

    const hasLocations =
      hasAnyAlias([
        "locations",
        "locations_visited",
        "locations visited",
        "location_visited",
        "locationVisited",
        "location",
      ]) ||
      hasAnyPrefix(["locations", "locations_visited", "location_visited"]);

    const hasProjectId = hasAnyAlias(["project_id", "project_ids", "projects"]);

    const hasVisitDuration =
      hasAnyAlias([
        "visit_duration",
        "visitDuration",
        "visitduration",
        "from_date",
        "fromDate",
        "from",
        "visit_from_date",
        "to_date",
        "toDate",
        "to",
        "visit_to_date",
        "days",
        "visit_days",
        "hours",
        "visit_hours",
      ]) ||
      normalized.visit_duration !== null;

    const mappedLocations =
      hasLocations
        ? Array.isArray(normalized.locations)
          ? normalized.locations.map((loc: unknown) => String(loc ?? "").trim()).filter(Boolean)
          : null
        : undefined;

    const mappedVisitDuration = hasVisitDuration
      ? normalized.visit_duration && typeof normalized.visit_duration === "object"
        ? (normalized.visit_duration as Record<string, unknown>)
        : normalized.visit_duration === null
          ? null
          : {}
      : undefined;

    const computedVisitDuration = mergeAndComputeVisitDuration({
      incoming: mappedVisitDuration,
      existing:
        existing.visit_duration && typeof existing.visit_duration === "object"
          ? (existing.visit_duration as Record<string, unknown>)
          : null,
      ValidationError,
    });

    const projectIds = hasProjectId
      ? assertUuidArray(normalized.project_id, "project_id", ValidationError)
      : undefined;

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

    const requestedStatus =
      normalized.status === null || normalized.status === undefined
        ? undefined
        : String(normalized.status ?? "").trim().toLowerCase();

    if (
      requestedStatus !== undefined &&
      !Object.values(ExpenseStatus).includes(requestedStatus as ExpenseStatus)
    ) {
      throw new ValidationError("Invalid status value");
    }

    if (!isAdmin) {
      ensureDraftStatus(existing, ValidationError);

      if (
        requestedStatus !== undefined &&
        ![ExpenseStatus.DRAFT, ExpenseStatus.SUBMITTED].includes(
          requestedStatus as ExpenseStatus,
        )
      ) {
        throw new AuthorizationError(
          "You are not allowed to move expense to this status",
        );
      }
    }

    validateVisitRangeOrder(
      {
        ...existing,
        visit_duration:
          computedVisitDuration !== undefined ? computedVisitDuration : existing.visit_duration,
      },
      ValidationError,
    );

    if (computedVisitDuration !== undefined && Array.isArray(existing.items)) {
      const candidate = { ...existing, visit_duration: computedVisitDuration };
      for (const item of existing.items) {
        if (!item?.expense_date) continue;
        const parsedItemDate = parseExpenseDate(item.expense_date, ValidationError, "expense_date");

        try {
          validateExpenseDateWithinVisitRange(candidate, parsedItemDate.value, ValidationError);
        } catch (error: any) {
          const dateKey = parsedItemDate.key;
          throw new ValidationError(
            `Cannot update visit date range: existing expense item on ${dateKey} is outside the new range`,
          );
        }
      }
    }

    try {
      let expense = await expenseModel.update(expenseId, {
        project_id: projectIds,
        so_code: hasSoCode ? normalized.so_code : undefined,
        visit_purpose: hasVisitPurpose ? normalized.visit_purpose : undefined,
        phone_number: phoneNumberValue,
        locations: mappedLocations,
        visit_duration: computedVisitDuration,
        updated_by: userId,
      });

      if (!expense) {
        throw new NotFoundError("Expense");
      }

      if (requestedStatus && requestedStatus !== expense.status) {
        if (requestedStatus === ExpenseStatus.SUBMITTED) {
          const submitted = await expenseModel.submit(expenseId, userId);
          if (!submitted) {
            throw new ValidationError("Expense can only be submitted from draft");
          }
          expense = submitted;
        } else if (requestedStatus === ExpenseStatus.DRAFT) {
          if (!isAdmin) {
            throw new AuthorizationError("Only admin can move expense back to draft");
          }
          expense = await expenseModel.setStatus(expenseId, {
            status: ExpenseStatus.DRAFT,
            updated_by: userId,
            rejection_reason: null,
          });
        } else {
          if (!isAdmin) {
            throw new AuthorizationError(
              "Only admin can finalize expense decisions",
            );
          }
          const finalized = await expenseModel.finalize(expenseId, {
            approved_by: userId,
            rejection_reason:
              payload.rejection_reason === undefined
                ? null
                : String(payload.rejection_reason ?? "").trim(),
          });

          if (
            requestedStatus !== finalized?.status &&
            !(requestedStatus === ExpenseStatus.PARTIALLY_APPROVED &&
              finalized?.status === ExpenseStatus.APPROVED)
          ) {
            throw new ValidationError(
              "Final status is calculated from item approvals/rejections",
            );
          }

          expense = finalized;
        }
      }

      return expense;
    } catch (error: any) {
      if (error?.code === "EXPENSE_NO_ITEMS" || error?.code === "EXPENSE_ITEMS_PENDING") {
        throw new ValidationError(error.message);
      }
      throw error;
    }
  };
};

export default updateExpenseUsecase;
