const getTicketHistoryController = ({ getTicketHistoryUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info('GET /api/getTicketHistory/:id - get ticket history request', {
      ticketId: id,
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    const result = await getTicketHistoryUsecase(id, user.id, user.role, user.permissions);

    logger.info('GET /api/getTicketHistory/:id - ticket history returned', {
      ticketId: id,
      userId: user.id,
      count: result.history.length,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(res, result, 'Ticket history fetched successfully');
  });
};

export default getTicketHistoryController;
