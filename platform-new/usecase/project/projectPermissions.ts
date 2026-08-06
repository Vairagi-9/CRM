const hasAnyPermission = (
  permissions: string[] = [],
  requiredPermissions: string[],
) =>
  permissions.includes("*") ||
  requiredPermissions.some((permission) => permissions.includes(permission));

const isAssignedToProject = (project: any, userId: string) =>
  Array.isArray(project?.assigned_to) &&
  project.assigned_to.some((user: any) => user?.id === userId);

const isProjectOwner = (project: any, userId: string) =>
  String(project?.created_by ?? "") === String(userId);

export const canReadAllProjects = (permissions: string[] = []) =>
  hasAnyPermission(permissions, ["project:read:all"]);

export const canReadAssignedProjects = (permissions: string[] = []) =>
  permissions.includes("project:read:assigned");

export const canReadOwnProjects = (permissions: string[] = []) =>
  permissions.includes("project:read:own");

export const canReadProject = ({
  project,
  userId,
  permissions,
}: {
  project: any;
  userId: string;
  permissions: string[];
}) =>
  canReadAllProjects(permissions) ||
  (canReadAssignedProjects(permissions) && isAssignedToProject(project, userId)) ||
  (canReadOwnProjects(permissions) && isProjectOwner(project, userId));

export const canUpdateAssignedProjects = (permissions: string[] = []) =>
  permissions.includes("project:update:assigned");

export const canUpdateOwnProjects = (permissions: string[] = []) =>
  permissions.includes("project:update:own");

export const canUpdateAllProjects = (permissions: string[] = []) =>
  hasAnyPermission(permissions, ["project:update:all"]);

export const canUpdateProject = ({
  project,
  userId,
  permissions,
}: {
  project: any;
  userId: string;
  permissions: string[];
}) =>
  canUpdateAllProjects(permissions) ||
  (canUpdateAssignedProjects(permissions) && isAssignedToProject(project, userId)) ||
  (canUpdateOwnProjects(permissions) && isProjectOwner(project, userId));

export const canAssignProjectUsers = (permissions: string[] = []) =>
  hasAnyPermission(permissions, ["project:assign"]);

export const canUnassignProjectUsers = (permissions: string[] = []) =>
  hasAnyPermission(permissions, ["project:unassign"]);

export const canChangeProjectStage = (permissions: string[] = []) =>
  hasAnyPermission(permissions, ["project:change-stage"]);

export const canUpdateProjectStagePlans = (permissions: string[] = []) =>
  hasAnyPermission(permissions, ["project:update-stage-plans"]);

export const canDeleteProjects = (permissions: string[] = []) =>
  hasAnyPermission(permissions, ["project:delete"]);
