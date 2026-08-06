import { isValidPhoneNumber } from "../../entities/validator/common-custom-validators";

const isSequentialDigits = (digits: string) => {
  if (!/^\d+$/.test(digits)) return false;
  if (digits.length < 7) return false;

  let isAscending = true;
  let isDescending = true;
  for (let i = 1; i < digits.length; i++) {
    const prev = digits.charCodeAt(i - 1) - 48;
    const curr = digits.charCodeAt(i) - 48;
    if (curr !== (prev + 1) % 10) isAscending = false;
    if (curr !== (prev + 9) % 10) isDescending = false;
    if (!isAscending && !isDescending) return false;
  }
  return isAscending || isDescending;
};

export const isAdminExpenseUser = (
  userRole: string,
  userPermissions: string[] = [],
) => {
  return (
    userRole === "super_admin" || userPermissions.includes("*")
  );
};

export const validateExpensePhoneNumber = (
  value: unknown,
  ValidationError: any,
  fieldName = "phone_number",
) => {
  if (value === undefined) return;
  if (value === null) return;

  const raw = String(value ?? "").trim();
  if (!raw) return;

  const digitsOnly = raw.replace(/\D/g, "");
  if (isSequentialDigits(digitsOnly)) {
    throw new ValidationError(`${fieldName} must be a real phone number`);
  }

  if (!isValidPhoneNumber(raw)) {
    throw new ValidationError(`${fieldName} must be a valid phone number`);
  }
};

export const canReviewExpenses = (
  userRole: string,
  userPermissions: string[] = [],
) => {
  return (
    isAdminExpenseUser(userRole, userPermissions) ||
    userPermissions.includes("*") ||
    userPermissions.includes("expense:manage") ||
    userPermissions.includes("expense:approve")
  );
};

export const canReadAllExpenses = (userPermissions: string[] = []) =>
  userPermissions.includes("*") ||
  userPermissions.includes("expense:read:all") ||
  userPermissions.includes("expense:manage") ||
  userPermissions.includes("expense:review") ||
  userPermissions.includes("expense:approve");

export const isClientRole = (userRole: string) => userRole === "client";

export const assertUuid = (
  value: unknown,
  field: string,
  ValidationError: any,
) => {
  const raw = typeof value === "string" ? value.trim() : "";
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!uuidRegex.test(raw)) {
    throw new ValidationError(`${field} must be a valid UUID`);
  }

  return raw;
};

export const assertUuidArray = (
  value: unknown,
  field: string,
  ValidationError: any,
): string[] | null | undefined => {
  if (value === undefined) return undefined;
  if (value === null) return null;

  if (!Array.isArray(value)) {
    throw new ValidationError(`${field} must be an array of UUIDs`);
  }

  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  const normalized = value.map((item) => String(item ?? "").trim()).filter(Boolean);
  if (!normalized.length) return [];

  if (new Set(normalized).size !== normalized.length) {
    throw new ValidationError(`${field} contains duplicate UUID values`);
  }

  for (const item of normalized) {
    if (!uuidRegex.test(item)) {
      throw new ValidationError(`${field} must contain valid UUID values`);
    }
  }

  return normalized;
};

export const ensureOwnerOrAdmin = (
  expense: any,
  userId: string,
  userRole: string,
  userPermissions: string[] = [],
  AuthorizationError: any,
) => {
  if (!expense) return;

  const isOwner = String(expense.created_by) === String(userId);
  if (isOwner) return;

  const isAdmin = isAdminExpenseUser(userRole, userPermissions);
  if (isAdmin) return;

  if (!isOwner) {
    throw new AuthorizationError("You are not allowed to access this expense");
  }
};

export const ensureDraftStatus = (expense: any, ValidationError: any) => {
  if (!expense) return;

  if (expense.status !== "draft") {
    throw new ValidationError("Only draft expenses can be modified");
  }
};

export const ensureExpenseModuleAccess = (
  userRole: string,
  AuthorizationError: any,
) => {
  if (isClientRole(userRole)) {
    throw new AuthorizationError("Clients are not allowed to access expenses");
  }
};

export const isSalesDepartment = (department: unknown) => {
  const normalized = String(department ?? "").toLowerCase();
  if (!normalized) return false;
  // avoid false-positive like "wholesale"
  if (normalized.includes("wholesale")) return false;
  return normalized.includes("sales");
};

type CappedCategory = "food" | "stay";

const toDateOrNull = (value: unknown): Date | null => {
  if (value === undefined || value === null || value === "") return null;

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    // Preserve the date part of a Date object as a date-only value.
    // This avoids timezone shifts when the Date represents a DB DATE value.
    return new Date(Date.UTC(value.getFullYear(), value.getMonth(), value.getDate()));
  }

  const raw = String(value).trim();
  if (!raw) return null;

  const normalizeUtcStartOfDay = (date: Date) =>
    new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

  // ISO date-only: YYYY-MM-DD
  const isoDateOnly = /^(\d{4})-(\d{2})-(\d{2})$/;
  const isoMatch = raw.match(isoDateOnly);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    return Number.isNaN(date.getTime()) ? null : date;
  }

  // Common UI formats: DD/MM/YYYY, DD-MM-YYYY (fallback supports MM/DD/YYYY with heuristic).
  const dmyOrMdy = /^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/;
  const dmyMatch = raw.match(dmyOrMdy);
  if (dmyMatch) {
    const part1 = Number(dmyMatch[1]);
    const part2 = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);

    // Heuristic:
    // - If first part > 12 => DD/MM
    // - If second part > 12 => MM/DD
    // - If both <= 12 (ambiguous) => assume DD/MM (India-first UI).
    const assumeDmy =
      part1 > 12 ? true : part2 > 12 ? false : true;

    const day = assumeDmy ? part1 : part2;
    const month = assumeDmy ? part2 : part1;
    const date = new Date(Date.UTC(year, month - 1, day));
    return Number.isNaN(date.getTime()) ? null : date;
  }

  // Full ISO timestamp or other JS-parsable string. Normalize to UTC date for stable range checks.
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : normalizeUtcStartOfDay(parsed);
};

const dateKey = (date: Date) => date.toISOString().slice(0, 10);

export const parseExpenseDate = (
  value: unknown,
  ValidationError: any,
  fieldName = "expense_date",
): { value: Date; key: string } => {
  const parsed = toDateOrNull(value);
  if (!parsed) {
    throw new ValidationError(`${fieldName} must be a valid date`);
  }
  return { value: parsed, key: dateKey(parsed) };
};

export const normalizeCappedCategory = (value: unknown): CappedCategory | null => {
  const normalized = String(value ?? "").trim().toLowerCase();
  if (!normalized) return null;

  if (["food", "meals"].includes(normalized)) return "food";
  if (["stay", "hotel", "lodging", "accommodation"].includes(normalized)) return "stay";
  return null;
};

const getVisitDurationBound = (
  visitDuration: Record<string, unknown> | null | undefined,
  keys: string[],
): Date | null => {
  if (!visitDuration || typeof visitDuration !== "object") return null;
  for (const key of keys) {
    const val = visitDuration[key];
    const parsed = toDateOrNull(val);
    if (parsed) return parsed;
  }
  return null;
};

export const getExpenseVisitRange = (expense: any): { from: Date | null; to: Date | null } => {
  const visitDuration =
    expense && typeof expense === "object" && expense.visit_duration && typeof expense.visit_duration === "object"
      ? (expense.visit_duration as Record<string, unknown>)
      : null;

  const from =
    getVisitDurationBound(visitDuration, ["from_date", "start_date", "from", "visit_from_date"]) ??
    toDateOrNull(expense?.visit_date_from);
  const to =
    getVisitDurationBound(visitDuration, ["to_date", "end_date", "to", "visit_to_date"]) ??
    toDateOrNull(expense?.visit_date_to);

  return { from, to };
};

export const validateVisitRangeOrder = (expense: any, ValidationError: any) => {
  const { from, to } = getExpenseVisitRange(expense);
  if (from && to && from.getTime() > to.getTime()) {
    throw new ValidationError("visit_duration from_date/start_date cannot be after to_date/end_date");
  }
};

const toPositiveFiniteNumberOrUndefined = (value: unknown): number | undefined => {
  const num = Number(value);
  if (!Number.isFinite(num)) return undefined;
  if (num < 0) return undefined;
  return num;
};

const stripUndefinedKeys = (input: Record<string, unknown>) => {
  const cleaned: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(input)) {
    if (val !== undefined) cleaned[key] = val;
  }
  return cleaned;
};

const asUtcDateOnlyMillis = (date: Date) =>
  Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());

export const computeInclusiveDays = (from: Date, to: Date) => {
  const fromMs = asUtcDateOnlyMillis(from);
  const toMs = asUtcDateOnlyMillis(to);
  if (Number.isNaN(fromMs) || Number.isNaN(toMs)) return undefined;
  if (toMs < fromMs) return undefined;
  return Math.floor((toMs - fromMs) / (24 * 60 * 60 * 1000)) + 1;
};

export const mergeAndComputeVisitDuration = ({
  incoming,
  existing,
  ValidationError,
}: {
  incoming: Record<string, unknown> | null | undefined;
  existing: Record<string, unknown> | null | undefined;
  ValidationError: any;
}): Record<string, unknown> | null | undefined => {
  if (incoming === undefined) return undefined;
  if (incoming === null) return null;

  const base =
    existing && typeof existing === "object" ? (existing as Record<string, unknown>) : {};
  const merged = {
    ...base,
    ...stripUndefinedKeys(incoming),
  } as Record<string, unknown>;

  const incomingHas = (key: string) =>
    Object.prototype.hasOwnProperty.call(incoming as Record<string, unknown>, key);
  const incomingHasAny = (keys: string[]) => keys.some(incomingHas);

  const normalizedForRange = { visit_duration: merged };
  const { from, to } = getExpenseVisitRange(normalizedForRange);

  const explicitDays = toPositiveFiniteNumberOrUndefined(merged.days);
  const computedDays = from && to ? computeInclusiveDays(from, to) : undefined;
  const days = computedDays ?? explicitDays;
  if (days !== undefined) {
    if (!Number.isFinite(days) || days <= 0) {
      throw new ValidationError("visit_duration days must be greater than 0");
    }
    merged.days = Math.floor(days);
  }

  const totalHoursInput = toPositiveFiniteNumberOrUndefined(merged.total_hours);
  const perDayHoursInput = toPositiveFiniteNumberOrUndefined(merged.hours_per_day);
  const hoursInput = toPositiveFiniteNumberOrUndefined(merged.hours);

  const effectiveDays = typeof merged.days === "number" ? merged.days : undefined;

  let totalHours: number | undefined;
  let perDayHours: number | undefined;

  const perDayKeys = ["hours_per_day"];
  const totalKeys = ["total_hours"];
  const hoursKeys = ["hours"];
  const incomingProvidedTotal = incomingHasAny(totalKeys);
  const incomingProvidedPerDay = incomingHasAny(perDayKeys);
  const incomingProvidedHours = incomingHasAny(hoursKeys);

  // Priority:
  // 1) If caller explicitly provides total_hours, use it.
  // 2) If caller explicitly provides hours_per_day, recompute totals (override any existing totals).
  // 3) Else fall back to existing merged values.
  if (incomingProvidedTotal && totalHoursInput !== undefined) {
    totalHours = totalHoursInput;
    if (effectiveDays && effectiveDays > 0) {
      perDayHours = perDayHoursInput ?? totalHours / effectiveDays;
    } else {
      perDayHours = perDayHoursInput;
    }
  } else if (incomingProvidedPerDay && perDayHoursInput !== undefined) {
    perDayHours = perDayHoursInput;
    totalHours = effectiveDays ? perDayHoursInput * effectiveDays : perDayHoursInput;
  } else if (totalHoursInput !== undefined) {
    totalHours = totalHoursInput;
    if (effectiveDays && effectiveDays > 0) {
      perDayHours = perDayHoursInput ?? totalHours / effectiveDays;
    } else {
      perDayHours = perDayHoursInput;
    }
  } else if (perDayHoursInput !== undefined) {
    perDayHours = perDayHoursInput;
    totalHours = effectiveDays ? perDayHoursInput * effectiveDays : perDayHoursInput;
  } else if (incomingProvidedHours && hoursInput !== undefined) {
    if (effectiveDays) {
      perDayHours = hoursInput;
      totalHours = hoursInput * effectiveDays;
    } else {
      totalHours = hoursInput;
      perDayHours = undefined;
    }
  } else if (hoursInput !== undefined) {
    // Back-compat fallback: if hours exists but caller didn't touch it, keep previous behaviour.
    if (effectiveDays) {
      perDayHours = hoursInput;
      totalHours = hoursInput * effectiveDays;
    } else {
      totalHours = hoursInput;
      perDayHours = undefined;
    }
  }

  if (totalHours !== undefined) {
    if (!Number.isFinite(totalHours) || totalHours < 0) {
      throw new ValidationError("visit_duration hours must be 0 or greater");
    }
    merged.total_hours = totalHours;
    merged.hours = totalHours;
  }

  if (perDayHours !== undefined) {
    if (!Number.isFinite(perDayHours) || perDayHours < 0) {
      throw new ValidationError("visit_duration hours_per_day must be 0 or greater");
    }
    merged.hours_per_day = perDayHours;
  }

  return merged;
};

export const validateExpenseDateWithinVisitRange = (
  expense: any,
  expenseDate: Date,
  ValidationError: any,
) => {
  const { from, to } = getExpenseVisitRange(expense);
  if (from && expenseDate.getTime() < from.getTime()) {
    throw new ValidationError("expense_date must be on or after visit from_date");
  }
  if (to && expenseDate.getTime() > to.getTime()) {
    throw new ValidationError("expense_date must be on or before visit to_date");
  }
};

export const enforceDailyCategoryCap = async ({
  expenseModel,
  createdBy,
  expenseDateKey,
  category,
  amount,
  excludeItemId,
  ValidationError,
  userDepartment = "other"
}: {
  expenseModel: any;
  createdBy: string;
  expenseDateKey: string;
  category: CappedCategory | null;
  amount: number;
  excludeItemId?: string;
  ValidationError: any;
  userDepartment?: string
}) => {
  void expenseModel;
  void createdBy;
  void expenseDateKey;
  void category;
  void amount;
  void excludeItemId;
  void ValidationError;
  void userDepartment;
  return;
};
