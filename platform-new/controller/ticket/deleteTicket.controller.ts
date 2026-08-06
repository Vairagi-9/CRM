const deleteTicketController = ({ deleteTicketUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info('DELETE /api/deleteTicket/:id - delete ticket request', { ticketId: id, userId: user.id, role: user.role, requestId: res.locals.requestId });

    const ticket = await deleteTicketUsecase(id, user.id, user.role, user.permissions);

    logger.info('DELETE /api/deleteTicket/:id - ticket hard deleted', { ticketId: id, userId: user.id, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, ticket, 'Ticket deleted successfully');
  });
};

export default deleteTicketController;
