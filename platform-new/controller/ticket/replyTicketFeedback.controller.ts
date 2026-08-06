const replyTicketFeedbackController = ({
  replyTicketFeedbackUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info('POST /api/replyTicketFeedback/:id - feedback reply request', {
      ticketId: id,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    const ticket = await replyTicketFeedbackUsecase(
      id,
      req.body,
      user.id,
      user.role,
      user.permissions
    );

    return ApiResponseHandler.success(res, ticket, 'Ticket feedback reply submitted successfully');
  });
};

export default replyTicketFeedbackController;

