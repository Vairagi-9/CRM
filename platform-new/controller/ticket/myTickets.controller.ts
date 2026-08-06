const myTicketsController = ({ myTicketsUsecase, ApiResponseHandler, getPaginationParams, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const paginationParams = getPaginationParams(req.query);

    logger.info('GET /api/myTickets - my tickets request', {
      userId: user.id,
      role: user.role,
      query: req.query,
      requestId: res.locals.requestId,
    });

    const filters: any = {
      title: req.query.title ?? req.query.ticketTitle ?? req.query.ticket_title,
      status: req.query.status,
      priority: req.query.priority,
      department: req.query.department,
      project_id: req.query.project_id,
      project_name: req.query.project_name ?? req.query.projectName ?? req.query.project,
      due_date: req.query.due_date ? new Date(req.query.due_date) : undefined,
      created_from: req.query.created_from ? new Date(req.query.created_from) : undefined,
      created_to: req.query.created_to ? new Date(req.query.created_to) : undefined,
      updated_at: req.query.updated_at ? new Date(req.query.updated_at) : undefined,
      updated_from: req.query.updated_from ? new Date(req.query.updated_from) : undefined,
      updated_to: req.query.updated_to ? new Date(req.query.updated_to) : undefined,
      due_from: req.query.due_from ? new Date(req.query.due_from) : undefined,
      due_to: req.query.due_to ? new Date(req.query.due_to) : undefined,
      start_date: req.query.start_date ? new Date(req.query.start_date) : undefined,
      end_date: req.query.end_date ? new Date(req.query.end_date) : undefined,
      startDate: req.query.startDate ? new Date(req.query.startDate) : undefined,
      endDate: req.query.endDate ? new Date(req.query.endDate) : undefined,
      has_feedback: req.query.has_feedback,
      feedback_rating: req.query.feedback_rating,
      overdue: req.query.overdue,
      unassigned: req.query.unassigned,
      search: req.query.search,
      ...paginationParams,
      sortBy: paginationParams.sortBy === 'createdAt' ? 'created_at' : paginationParams.sortBy,
    };

    const { tickets, pagination } = await myTicketsUsecase(filters, user.id);

    logger.info('GET /api/myTickets - my tickets returned', {
      userId: user.id,
      count: tickets.length,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(res, tickets, 'My tickets fetched successfully', { pagination });
  });
};

export default myTicketsController;
