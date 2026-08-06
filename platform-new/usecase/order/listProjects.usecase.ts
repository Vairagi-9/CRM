const listProjectsUsecase = ({ orderModel, projectModel, AuthorizationError, logger }: any) => {
  return async (userId: string, userPermissions: string[]) => {
    const canAccess =
      userPermissions.includes("*") ||
      userPermissions.includes("order:create") ||
      userPermissions.includes("order:read") ||
      userPermissions.includes("order:update") ||
      userPermissions.includes("order:read:own") ||
      userPermissions.includes("order:update:own");

    if (!canAccess) {
      logger.warn("Unauthorized order project list attempt", { userId });
      throw new AuthorizationError("You do not have permission to access order projects.");
    }

    const canReadAll =
      userPermissions.includes("*") ||
      userPermissions.includes("project:read:all");

    if (canReadAll) {
      const projects = await orderModel.listProjects();
      logger.info("Order projects fetched", { count: projects.length });
      return projects;
    }

    // Scope to assigned or own projects — fetch all pages
    const allProjects: any[] = [];
    let page = 1;
    const limit = 100;
    while (true) {
      const { projects, total } = await projectModel.findAll({
        visibility_user_id: userId,
        visibility_scope: "assigned_or_own",
        limit,
        page,
      });
      allProjects.push(...projects);
      if (allProjects.length >= total) break;
      page++;
    }

    const result = allProjects.map((p: any) => ({
      id: p.id,
      name: p.name,
      company_id: p.company_id,
      company_name: p.company_name,
      stage_name: p.stage_name,
    }));

    logger.info("Order projects fetched (scoped)", { count: result.length, userId });
    return result;
  };
};

export default listProjectsUsecase;
