const deleteTicketAttachmentController = ({ deleteTicketAttachmentUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;
    const { attachment } = req.body;

    logger.info('DELETE /api/deleteTicketAttachment/:id - delete ticket attachment request', {
      ticketId: id,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    const ticket = await deleteTicketAttachmentUsecase(id, attachment, user.id, user.role, user.permissions);

    logger.info('DELETE /api/deleteTicketAttachment/:id - ticket attachment deleted', {
      ticketId: id,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(res, ticket, 'Ticket attachment deleted successfully');
  });
};

export default deleteTicketAttachmentController;
