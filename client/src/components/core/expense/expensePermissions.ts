import type { Expense, ExpenseItem } from "./expense.types";

export const EXPENSE_MODULE_PERMISSIONS = [
  "expense:create",
  "expense:read:own",
  "expense:read:all",
  "expense:update:own",
  "expense:update:all",
  "expense:delete:own",
  "expense:delete:all",
  "expense:review",
  "expense:approve",
  "expense:manage",
] as const;

type PermissionList = string[] | null | undefined;
type Role = string | null | undefined;

const normalizeRole = (role: Role) => String(role ?? "").trim().toLowerCase();

export const isExpenseAdminRole = (role: Role) =>
  ["admin", "super_admin"].includes(normalizeRole(role));

export const isExpenseSuperUser = (role: Role, permissions: PermissionList) =>
  ["super_admin", "admin"].includes(normalizeRole(role)) ||
  permissions?.includes("*") === true;

export const hasAnyExpensePermission = (
  role: Role,
  permissions: PermissionList,
  ...required: string[]
) => {
  if (isExpenseSuperUser(role, permissions)) {
    return true;
  }

  return required.some((permission) => permissions?.includes(permission));
};

export const canAccessExpenseModule = (
  role: Role,
  permissions: PermissionList,
) =>
  normalizeRole(role) !== "client" &&
  hasAnyExpensePermission(role, permissions, ...EXPENSE_MODULE_PERMISSIONS);

export const canReadAllExpenses = (
  role: Role,
  permissions: PermissionList,
) =>
  hasAnyExpensePermission(
    role,
    permissions,
    "expense:read:all",
    "expense:manage",
    "expense:review",
    "expense:approve",
  );

export const canReviewExpenseItems = (
  role: Role,
  permissions: PermissionList,
) => {
  if (isExpenseSuperUser(role, permissions)) {
    return true;
  }
  return (
    permissions?.includes("expense:approve") === true ||
    permissions?.includes("expense:manage") === true
  );
};

export const canCreateOrEditOwnExpenses = (
  role: Role,
  permissions: PermissionList,
) => {
  if (normalizeRole(role) === "super_admin" || permissions?.includes("*")) return true;
  return [
    "expense:create",
    "expense:update:own",
    "expense:manage",
  ].some((p) => permissions?.includes(p));
};

export const canDeleteOwnExpenses = (
  role: Role,
  permissions: PermissionList,
) => {
  if (normalizeRole(role) === "super_admin" || permissions?.includes("*")) return true;
  return [
    "expense:delete:own",
    "expense:manage",
  ].some((p) => permissions?.includes(p));
};

export const canManageAnyExpense = (
  role: Role,
  permissions: PermissionList,
) => {
  if (normalizeRole(role) === "super_admin" || permissions?.includes("*")) return true;
  return [
    "expense:update:all",
    "expense:delete:all",
    "expense:manage",
  ].some((p) => permissions?.includes(p));
};

export const canUpdateAnyExpense = (
  role: Role,
  permissions: PermissionList,
) => {
  if (normalizeRole(role) === "super_admin" || permissions?.includes("*")) return true;
  return [
    "expense:update:all",
    "expense:review",
    "expense:manage",
  ].some((p) => permissions?.includes(p));
};

export const canEditExpenseRecord = (
  expense: Expense | null | undefined,
  currentUserId: string | null,
  role: Role,
  permissions: PermissionList,
) => {
  if (!expense) {
    return (
      canCreateOrEditOwnExpenses(role, permissions) ||
      canUpdateAnyExpense(role, permissions)
    );
  }

  if (canUpdateAnyExpense(role, permissions)) {
    return true;
  }

  if (normalizeRole(role) === "super_admin" || permissions?.includes("*")) return true;

  return (
    expense.created_by === currentUserId &&
    expense.status === "draft" &&
    ["expense:update:own", "expense:manage"].some((p) => permissions?.includes(p))
  );
};

export const canDeleteExpenseRecord = (
  expense: Expense | null | undefined,
  currentUserId: string | null,
  role: Role,
  permissions: PermissionList,
) => {
  if (!expense) return false;

  if (canManageAnyExpense(role, permissions)) {
    return true;
  }

  if (normalizeRole(role) === "super_admin" || permissions?.includes("*")) return true;

  return (
    expense.created_by === currentUserId &&
    expense.status === "draft" &&
    ["expense:delete:own", "expense:manage"].some((p) => permissions?.includes(p))
  );
};

export const canAddExpenseItems = (
  expense: Expense | null | undefined,
  currentUserId: string | null,
  role: Role,
  permissions: PermissionList,
) => {
  if (!expense) {
    return (
      canCreateOrEditOwnExpenses(role, permissions) ||
      canUpdateAnyExpense(role, permissions)
    );
  }

  if (canUpdateAnyExpense(role, permissions)) {
    return true;
  }

  if (normalizeRole(role) === "super_admin" || permissions?.includes("*")) return true;

  return (
    expense.created_by === currentUserId &&
    ["expense:update:own", "expense:manage"].some((p) => permissions?.includes(p))
  );
};

export const canEditExpenseItem = (
  expense: Expense | null | undefined,
  item: ExpenseItem,
  currentUserId: string | null,
  role: Role,
  permissions: PermissionList,
) => {
  if (item.status !== "pending") return false;
  if (!expense) return canCreateOrEditOwnExpenses(role, permissions) || canUpdateAnyExpense(role, permissions);
  if (canUpdateAnyExpense(role, permissions)) return true;
  if (normalizeRole(role) === "super_admin" || permissions?.includes("*")) return true;
  return (
    expense.created_by === currentUserId &&
    ["expense:update:own", "expense:manage"].some((p) => permissions?.includes(p))
  );
};

export const canDeleteExpenseItem = (
  expense: Expense | null | undefined,
  item: ExpenseItem,
  currentUserId: string | null,
  role: Role,
  permissions: PermissionList,
) => {
  if (item.status !== "pending") {
    return false;
  }

  if (!expense) {
    return canDeleteOwnExpenses(role, permissions);
  }

  if (canManageAnyExpense(role, permissions)) {
    return true;
  }

  if (normalizeRole(role) === "super_admin" || permissions?.includes("*")) return true;

  return (
    expense.created_by === currentUserId &&
    ["expense:delete:own", "expense:manage"].some((p) => permissions?.includes(p))
  );
};
