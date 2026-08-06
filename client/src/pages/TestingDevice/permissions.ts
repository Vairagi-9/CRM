export function hasTestingPermission(
  currentUserRole: string | null | undefined,
  permissions: string[] | null | undefined,
  ...requiredPermissions: string[]
) {
  if (currentUserRole === "super_admin" || permissions?.includes("*")) {
    return true;
  }

  if (permissions?.includes("testing:manage")) {
    return true;
  }

  return requiredPermissions.some((permission) => permissions?.includes(permission));
}

export function canReadTestingModule(
  currentUserRole: string | null | undefined,
  permissions: string[] | null | undefined,
) {
  return hasTestingPermission(currentUserRole, permissions, "module:testing", "testing:read");
}

export function canCreateTestingDevice(
  currentUserRole: string | null | undefined,
  permissions: string[] | null | undefined,
) {
  return hasTestingPermission(currentUserRole, permissions, "testing:create");
}

export function canUpdateTestingDevice(
  currentUserRole: string | null | undefined,
  permissions: string[] | null | undefined,
) {
  return hasTestingPermission(currentUserRole, permissions, "testing:update");
}

export function canDeleteTestingDevice(
  currentUserRole: string | null | undefined,
  permissions: string[] | null | undefined,
) {
  return hasTestingPermission(currentUserRole, permissions, "testing:delete");
}
