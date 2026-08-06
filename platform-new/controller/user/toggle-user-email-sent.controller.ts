const toggleUserEmailSentController = ({ toggleUserEmailSentUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const currentUser = req.currentUser;

    logger.info('PATCH /users/:id/toggle-email-sent - request', {
      userId: currentUser.id,
      targetId: req.params.id,
      requestId: res.locals.requestId,
    });

    const user = await toggleUserEmailSentUsecase({
      id: req.params.id,
      emailSent: req.body.emailSent,
      currentUser,
    });

    return ApiResponseHandler.success(res, user, 'User daily email preference updated successfully');
  });
};

export default toggleUserEmailSentController;
