const assignUsersController = ({ assignUsersUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;
    const { user_ids } = req.body;

    logger.info('POST /projects/:id/assign - assign users request', { projectId: id, count: user_ids?.length, userId: user.id, role: user.role, requestId: res.locals.requestId });

    const project = await assignUsersUsecase(
      id,
      user_ids,
      user.id,
      user.permissions,
    );

    logger.info('POST /projects/:id/assign - users assigned', { projectId: id, count: user_ids?.length, userId: user.id, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, project, 'Users assigned to project successfully');
  });
};

export default assignUsersController;
