const reassignTicketController = ({ reassignTicketUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info('PATCH /api/reassignTicket/:id', { ticketId: id, userId: user.id });

    const ticket = await reassignTicketUsecase(id, req.body, user.id, user.role, user.permissions);

    return ApiResponseHandler.success(res, ticket, 'Ticket reassigned successfully');
  });
};

export default reassignTicketController;
