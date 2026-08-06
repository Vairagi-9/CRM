const getUsersController = ({ getUsersUsecase, ApiResponseHandler, getPaginationParams, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const currentUser = req.currentUser;
    const pagination = getPaginationParams(req.query);

    logger.info('GET /users - list users request', { userId: currentUser.id, query: req.query, requestId: res.locals.requestId });

    const result = await getUsersUsecase({
      currentUser,
      query: req.query,
      pagination,
    });

    return ApiResponseHandler.success(res, result.users, 'Users fetched successfully', { pagination: result.pagination });
  });
};

export default getUsersController;
