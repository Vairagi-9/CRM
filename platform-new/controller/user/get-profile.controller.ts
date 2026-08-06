const getProfileController = ({ getProfileUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const currentUser = req.currentUser;

    logger.info('GET /users/profile - request', { userId: currentUser.id, requestId: res.locals.requestId });

    const user = await getProfileUsecase({ currentUser });

    return ApiResponseHandler.success(res, user, 'Profile fetched successfully');
  });
};

export default getProfileController;
