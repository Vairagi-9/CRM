const getTicketByIdController = ({ getTicketByIdUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info('GET /api/getTicket/:id - get ticket request', { ticketId: id, userId: user.id, role: user.role, requestId: res.locals.requestId });

    const ticket = await getTicketByIdUsecase(id, user.id, user.role, user.permissions);

    logger.info('GET /api/getTicket/:id - ticket returned', { ticketId: id, userId: user.id, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, ticket, 'Ticket fetched successfully');
  });
};

export default getTicketByIdController;
