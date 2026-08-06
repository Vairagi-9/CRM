const updateUserController = ({ updateUserUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const currentUser = req.currentUser;

    logger.info('PATCH /users/:id - update user request', { userId: currentUser.id, targetId: req.params.id, requestId: res.locals.requestId });

    const user = await updateUserUsecase({
      id: req.params.id,
      currentUser,
      ...req.body,
    });

    return ApiResponseHandler.success(res, user, 'User updated successfully');
  });
};

export default updateUserController;
