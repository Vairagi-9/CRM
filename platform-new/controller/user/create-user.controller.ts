const createUserController = ({ createUserUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const currentUser = req.currentUser;

    logger.info('POST /users - create user request', { userId: currentUser.id, requestId: res.locals.requestId });

    const user = await createUserUsecase({
      ...req.body,
      currentUser,
    });

    return ApiResponseHandler.created(res, user, 'User created successfully');
  });
};

export default createUserController;
