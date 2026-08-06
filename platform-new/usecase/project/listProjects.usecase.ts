const listProjectsUsecase = ({
  projectModel,
  getPaginationMeta,
  canReadAllProjects,
  logger,
}: any) => {
  return async (filters: any, userId: string, userPermissions: string[]) => {
    const canReadAll = canReadAllProjects(userPermissions);
    const canReadAssigned = userPermissions.includes('project:read:assigned');
    const canReadOwn = userPermissions.includes('project:read:own');

    if (!canReadAll) {
      if (canReadAssigned && canReadOwn) {
        filters.visibility_user_id = userId;
        filters.visibility_scope = 'assigned_or_own';
        delete filters.assigned_to;
      } else if (canReadAssigned) {
        filters.visibility_user_id = userId;
        filters.visibility_scope = 'assigned';
        delete filters.assigned_to;
      } else if (canReadOwn) {
        filters.visibility_user_id = userId;
        filters.visibility_scope = 'own';
        delete filters.assigned_to;
      } else {
        logger.warn('User lacks project read permissions, returning empty list', { userId });
        return {
          projects: [],
          pagination: getPaginationMeta(0, {
            page: filters.page ?? 1,
            limit: filters.limit ?? 20,
            sortBy: filters.sortBy ?? 'created_at',
            sortOrder: filters.sortOrder ?? 'desc',
          }),
        };
      }
    }

    const { projects, total } = await projectModel.findAll(filters);
    const trimmedProjects = projects.map((project: any) => ({
      id: project.id,
      name: project.name,
      description: project.description,
      stage_id: project.stage_id,
      stage_name: project.stage_name,
      stage_ids: Array.isArray(project.stage_ids) ? project.stage_ids.map((s: any) => s.stage_id) : [],
      stages: project.stages || [],
      company_id: project.company_id,
      company_name: project.company_name,
      project_type_id: project.project_type_id,
      project_subtype_id: project.project_subtype_id,
      project_type_name: project.project_type_name,
      project_subtype_name: project.project_subtype_name,
      priority: project.priority,
      commissioning_date: project.commissioning_date,
      contacts: project.contacts,
      state: project.state,
      city: project.city,
      ac_capacity: project.ac_capacity,
      dc_capacity: project.dc_capacity,
      epc: project.epc,
      created_at: project.created_at,
      created_by: project.created_by,
      updated_by: project.updated_by,
      updated_at: project.updated_at,
      created_by_name: project.created_by_name,
      updated_by_name: project.updated_by_name,
    }));

    logger.info('Projects fetched', { userId, total, page: filters.page ?? 1 });

    const pagination = getPaginationMeta(total, {
      page: filters.page ?? 1,
      limit: filters.limit ?? 20,
      sortBy: filters.sortBy ?? 'created_at',
      sortOrder: filters.sortOrder ?? 'desc',
    });

    return { projects: trimmedProjects, pagination };
  };
};

export default listProjectsUsecase;
