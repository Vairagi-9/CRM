export const isSalesDepartment = (department?: string | null) => {
  const normalized = String(department || "").trim().toLowerCase();
  if (!normalized) {
    return false;
  }

  if (normalized.includes("wholesale")) {
    return false;
  }

  return normalized.includes("sales");
};

export const assertSalesDepartmentAccess = (
  currentUser: { department?: string | null; role?: string | null } | null | undefined,
  AuthorizationError: new (message?: string) => Error,
) => {
  if (currentUser?.role === "super_admin") {
    return;
  }

  if (!isSalesDepartment(currentUser?.department)) {
    throw new AuthorizationError("Only sales department users can access this module.");
  }
};
