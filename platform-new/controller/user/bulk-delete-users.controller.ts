const bulkDeleteUsersController = ({ bulkDeleteUsersUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const currentUser = req.currentUser;

    logger.info('POST /users/bulk-delete - request', { userId: currentUser.id, requestId: res.locals.requestId });

    const result = await bulkDeleteUsersUsecase({ ids: req.body.ids, currentUser });

    return ApiResponseHandler.success(res, result, result.message);
  });
};

export default bulkDeleteUsersController;
