const invoiceAccessFactory = ({
  projectModel,
  NotFoundError,
  AuthorizationError,
}: any) => {
  const actionPermissions = {
    create: {
      full: ["invoice:create", "invoice:manage"],
      assigned: "invoice:create:assigned",
      message: "You do not have permission to create invoices for this project.",
    },
    read: {
      full: ["invoice:read", "invoice:manage"],
      assigned: "invoice:read:assigned",
      message: "You do not have permission to view this invoice.",
    },
    update: {
      full: ["invoice:update", "invoice:manage"],
      assigned: "invoice:update:assigned",
      message: "You do not have permission to update this invoice.",
    },
    delete: {
      full: ["invoice:delete"],
      assigned: "invoice:delete",
      message: "You do not have permission to delete this invoice.",
    },
  } as const;

  return async (
    projectId: string,
    userId: string,
    userPermissions: string[],
    userRole: string | undefined,
    action: keyof typeof actionPermissions,
  ) => {
    if (
      userRole === "super_admin" ||
      userRole === "admin" ||
      userPermissions.includes("*")
    ) {
      return;
    }

    const rule = actionPermissions[action];
    const hasFullAccess = rule.full.some((permission) =>
      userPermissions.includes(permission),
    );

    if (hasFullAccess) {
      return;
    }

    const project = await projectModel.findById(projectId);
    if (!project) {
      throw new NotFoundError("Project");
    }

    const isAssigned =
      Array.isArray(project.assigned_to) &&
      project.assigned_to.some((assignedUser: any) => assignedUser?.id === userId);

    if (userPermissions.includes(rule.assigned) && isAssigned) {
      return;
    }

    throw new AuthorizationError(rule.message);
  };
};

export default invoiceAccessFactory;
