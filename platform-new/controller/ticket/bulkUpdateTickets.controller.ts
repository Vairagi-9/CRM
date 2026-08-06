const bulkUpdateTicketsController = ({ bulkUpdateTicketsUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { ticketIds, ...updates } = req.body;

    logger.info('POST /api/bulkUpdateTickets - bulk update request', {
      count: ticketIds?.length,
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    const result = await bulkUpdateTicketsUsecase(ticketIds, updates, user.id, user.role, user.permissions);

    logger.info('POST /api/bulkUpdateTickets - bulk update completed', {
      requested: result.requested,
      updated: result.updated,
      failed: result.failed.length,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(res, result, 'Bulk ticket update completed');
  });
};

export default bulkUpdateTicketsController;
