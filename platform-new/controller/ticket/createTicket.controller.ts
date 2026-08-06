const createTicketController = ({ createTicketUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;

    logger.info('POST /api/createTicket - create ticket request', { userId: user.id, role: user.role, requestId: res.locals.requestId });

    const ticket = await createTicketUsecase(req.body, {
      id: user.id,
      role: user.role,
      permissions: user.permissions,
    });

    logger.info('POST /api/createTicket - ticket created', { ticketId: ticket?.id, userId: user.id, requestId: res.locals.requestId });
    return ApiResponseHandler.created(res, ticket, 'Ticket created successfully');
  });
};

export default createTicketController;
