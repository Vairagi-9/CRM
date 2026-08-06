const getAllPermissionsController = ({
  getAllPermissionsUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;

    logger.info('GET /permissions - request', {
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    const permissions = await getAllPermissionsUsecase();

    logger.info('GET /permissions - success', {
      userId: user.id,
      total: permissions.total,
      modules: permissions.modules,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(
      res,
      permissions,
      'Permissions fetched successfully',
    );
  });
};

export default getAllPermissionsController;
