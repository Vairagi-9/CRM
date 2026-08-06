const listTasksController = ({ listTasksUsecase, ApiResponseHandler, getPaginationParams, asyncHandler, logger, serializeTaskListItem }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const paginationParams = getPaginationParams(req.query);

    logger.info('GET /tasks - list tasks request', { userId: user.id, role: user.role, query: req.query, requestId: res.locals.requestId });

    const filters: any = {
      status: req.query.status,
      priority: req.query.priority,
      project_id: req.query.project_id,
      project_query: req.query.project_query,
      assigned_to: req.query.assigned_to,
      assigned_to_query: req.query.assigned_to_query,
      created_by: req.query.created_by,
      created_by_query: req.query.created_by_query,
      due_date_from: req.query.due_date_from ? new Date(req.query.due_date_from) : undefined,
      due_date_to: req.query.due_date_to ? new Date(req.query.due_date_to) : undefined,
      start_date_from: req.query.start_date_from ? new Date(req.query.start_date_from) : undefined,
      start_date_to: req.query.start_date_to ? new Date(req.query.start_date_to) : undefined,
      end_date_from: req.query.end_date_from ? new Date(req.query.end_date_from) : undefined,
      end_date_to: req.query.end_date_to ? new Date(req.query.end_date_to) : undefined,
      created_at_from: req.query.created_at_from ? new Date(req.query.created_at_from) : undefined,
      created_at_to: req.query.created_at_to ? new Date(req.query.created_at_to) : undefined,
      updated_at_from: req.query.updated_at_from ? new Date(req.query.updated_at_from) : undefined,
      updated_at_to: req.query.updated_at_to ? new Date(req.query.updated_at_to) : undefined,
      search: req.query.search,
      ...paginationParams,
      sortBy: paginationParams.sortBy === 'createdAt' ? 'created_at' : paginationParams.sortBy,
    };

    const { tasks, pagination, countsByStatus } = await listTasksUsecase(filters, user.id, user.role, user.permissions);

    logger.info('GET /tasks - tasks returned', { userId: user.id, count: tasks.length, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, tasks.map(serializeTaskListItem), 'Tasks fetched successfully', { pagination, countsByStatus });
  });
};

export default listTasksController;
