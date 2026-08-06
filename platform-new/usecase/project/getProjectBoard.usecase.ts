const getProjectBoardUsecase = ({
  projectModel,
  stageModel,
  getPaginationMeta,
  canReadAllProjects,
  logger,
}: any) => {
  return async (filters: any, userId: string, userPermissions: string[]) => {
    const stages = await stageModel.findAll();

    const canReadAll = canReadAllProjects(userPermissions);
    const canReadAssigned = userPermissions.includes("project:read:assigned");
    const canReadOwn = userPermissions.includes("project:read:own");

    if (!canReadAll) {
      if (canReadAssigned && canReadOwn) {
        filters.visibility_user_id = userId;
        filters.visibility_scope = "assigned_or_own";
        delete filters.assigned_to;
      } else if (canReadAssigned) {
        filters.visibility_user_id = userId;
        filters.visibility_scope = "assigned";
        delete filters.assigned_to;
      } else if (canReadOwn) {
        filters.visibility_user_id = userId;
        filters.visibility_scope = "own";
        delete filters.assigned_to;
      } else {
        logger.warn(
          "User lacks project read permissions, returning empty board",
          {
            userId,
          },
        );
        return {
          board: stages.map((stage: any) => ({ ...stage, projects: [] })),
          pagination: getPaginationMeta(0, {
            page: filters.page ?? 1,
            limit: filters.limit ?? 20,
            sortBy: "created_at",
            sortOrder: "desc",
          }),
        };
      }
    }

    const { projects, total } = await projectModel.findBoardProjects(filters);
    const groupedProjects = new Map<string, any[]>();

    projects.forEach((project: any) => {
      const activeStageIds: string[] = [];
      if (Array.isArray(project.stages) && project.stages.length > 0) {
        project.stages.forEach((st: any) => {
          if (st && st.id) {
            activeStageIds.push(st.id);
          }
        });
      } else if (project.stage_id) {
        activeStageIds.push(project.stage_id);
      }

      activeStageIds.forEach((sId) => {
        const stageProjects = groupedProjects.get(sId) ?? [];
        stageProjects.push({
          id: project.id,
          name: project.name,
          state: project.state,
          city: project.city,
          priority: project.priority,
          commissioning_date: project.commissioning_date,
          company_name: project.company_name,
          assigned_to: Array.isArray(project.assigned_to)
            ? project.assigned_to.map((assignedUser: any) => ({
                full_name: assignedUser?.full_name,
                avatar_url: assignedUser?.avatar_url,
              }))
            : [],
          created_by_name: project.created_by_name,
        });
        groupedProjects.set(sId, stageProjects);
      });
    });

    const board = stages.map((stage: any) => ({
      ...stage,
      projects: groupedProjects.get(stage.id) ?? [],
    }));

    logger.info("Project stage board fetched", {
      userId,
      stages: board.length,
      projects: projects.length,
    });

    return {
      board,
      pagination: getPaginationMeta(total, {
        page: filters.page ?? 1,
        limit: filters.limit ?? 20,
        sortBy: "created_at",
        sortOrder: "desc",
      }),
    };
  };
};

export default getProjectBoardUsecase;
