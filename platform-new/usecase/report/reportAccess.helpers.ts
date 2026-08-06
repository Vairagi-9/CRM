export const hasPermission = (currentUser: any, permission: string) => {
  const permissions = Array.isArray(currentUser?.permissions)
    ? currentUser.permissions
    : [];

  return (
    currentUser?.role === "super_admin" ||
    permissions.includes("*") ||
    permissions.includes(permission)
  );
};

export const canCreateSalesTargets = (currentUser: any) =>
  hasPermission(currentUser, "report:create:team-target") ||
  hasPermission(currentUser, "report:create:company");

export const canUpdateTeamSalesTargets = (currentUser: any) =>
  hasPermission(currentUser, "report:update:team-target");

export const canDeleteTeamSalesTargets = (currentUser: any) =>
  hasPermission(currentUser, "report:delete:team-target");

export const canUpdateCompanyReports = (currentUser: any) =>
  hasPermission(currentUser, "report:update:company");

export const canReadOwnSalesTargets = (currentUser: any) =>
  hasPermission(currentUser, "report:read") ||
  hasPermission(currentUser, "report:read:own") ||
  hasPermission(currentUser, "report:read:team") ||
  hasPermission(currentUser, "report:read:company");

export const canReadTeamSalesTargets = (currentUser: any) =>
  hasPermission(currentUser, "report:read:team") ||
  hasPermission(currentUser, "report:read:company");

export const canReadCompanySalesTargets = (currentUser: any) =>
  hasPermission(currentUser, "report:read:company");

export const canBeSalesTargetAssignee = (user: any) => {
  const permissions = Array.isArray(user?.permissions) ? user.permissions : [];
  return (
    permissions.includes("*") ||
    permissions.includes("report:read") ||
    permissions.includes("report:read:own") ||
    permissions.includes("report:read:team") ||
    permissions.includes("report:read:company")
  );
};

export const canAccessSalesTarget = (currentUser: any, target: any) => {
  if (!currentUser || !target) return false;

  if (canReadCompanySalesTargets(currentUser)) {
    return true;
  }

  if (hasPermission(currentUser, "report:read")) {
    return target.assigned_to_user_id === currentUser.id;
  }

  if (hasPermission(currentUser, "report:read:team")) {
    return (
      target.assigned_by_user_id === currentUser.id ||
      target.assigned_to_user_id === currentUser.id
    );
  }

  if (hasPermission(currentUser, "report:read:own")) {
    return target.assigned_to_user_id === currentUser.id;
  }

  return false;
};
