const getUserByIdController = ({ getUserByIdUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const currentUser = req.currentUser;

    logger.info('GET /users/:id - request', { userId: currentUser.id, targetId: req.params.id, requestId: res.locals.requestId });

    const user = await getUserByIdUsecase({ id: req.params.id, currentUser });

    return ApiResponseHandler.success(res, user, 'User fetched successfully');
  });
};

export default getUserByIdController;
