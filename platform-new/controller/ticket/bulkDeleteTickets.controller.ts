const bulkDeleteTicketsController = ({ bulkDeleteTicketsUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { ticketIds } = req.body;

    logger.info('POST /api/bulkDeleteTickets - bulk delete request', {
      count: ticketIds?.length,
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    const result = await bulkDeleteTicketsUsecase(ticketIds, user.id, user.role);

    logger.info('POST /api/bulkDeleteTickets - bulk delete completed', {
      requested: result.requested,
      deleted: result.deleted,
      failed: result.failed.length,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(res, result, 'Bulk ticket delete completed');
  });
};

export default bulkDeleteTicketsController;
