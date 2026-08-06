const getTicketAttachmentUrlController = ({
  getTicketAttachmentUrlUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;
    const { path } = req.query;

    logger.info('GET /api/getTicketAttachmentUrl/:id - request', {
      ticketId: id,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    const result = await getTicketAttachmentUrlUsecase(
      id,
      path,
      user.id,
      user.role,
      user.permissions
    );

    logger.info('GET /api/getTicketAttachmentUrl/:id - generated', {
      ticketId: id,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(res, result, 'Ticket attachment URL generated successfully');
  });
};

export default getTicketAttachmentUrlController;
