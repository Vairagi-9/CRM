const addTicketFeedbackController = ({
  addTicketFeedbackUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info('POST /api/addTicketFeedback/:id - add feedback request', {
      ticketId: id,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    const ticket = await addTicketFeedbackUsecase(
      id,
      req.body,
      user.id,
      user.role,
      user.permissions
    );

    return ApiResponseHandler.success(res, ticket, 'Ticket feedback submitted successfully');
  });
};

export default addTicketFeedbackController;

