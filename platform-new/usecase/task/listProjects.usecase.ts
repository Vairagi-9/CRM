const listProjectsUsecase = ({ taskModel, projectModel, canReadAllProjects, logger }: any) => {
  return async (userId: string, userPermissions: string[] = []) => {
    const canReadAll = canReadAllProjects(userPermissions);
    const canReadAssigned = userPermissions.includes("project:read:assigned");
    const canReadOwn = userPermissions.includes("project:read:own");

    if (canReadAll) {
      const projects = await taskModel.listProjects();
      logger.info("Task projects fetched", { count: projects.length, userId, scope: "all" });
      return projects;
    }

    if (!canReadAssigned && !canReadOwn) {
      logger.info("Task projects fetched", { count: 0, userId, scope: "none" });
      return [];
    }

    const visibility_scope =
      canReadAssigned && canReadOwn
        ? "assigned_or_own"
        : canReadAssigned
          ? "assigned"
          : "own";

    const scopedProjects: any[] = [];
    let page = 1;
    const limit = 100;

    while (true) {
      const { projects, total } = await projectModel.findAll({
        visibility_user_id: userId,
        visibility_scope,
        limit,
        page,
      });

      scopedProjects.push(...projects);

      if (scopedProjects.length >= total) break;
      page += 1;
    }

    const result = scopedProjects.map((project: any) => ({
      id: project.id,
      name: project.name,
    }));

    logger.info("Task projects fetched", { count: result.length, userId, scope: visibility_scope });
    return result;
  };
};

export default listProjectsUsecase;
