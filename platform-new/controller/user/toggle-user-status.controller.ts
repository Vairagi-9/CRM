const toggleUserStatusController = ({ toggleUserStatusUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const currentUser = req.currentUser;

    logger.info('PATCH /users/:id/toggle-status - request', { userId: currentUser.id, targetId: req.params.id, requestId: res.locals.requestId });

    const user = await toggleUserStatusUsecase({
      id: req.params.id,
      isActive: req.body.isActive,
      currentUser,
    });

    return ApiResponseHandler.success(res, user, 'User status updated successfully');
  });
};

export default toggleUserStatusController;
