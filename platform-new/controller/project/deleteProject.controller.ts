const deleteProjectController = ({
  deleteProjectUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info('DELETE /projects/:id - delete project request', { projectId: id, userId: user.id, role: user.role, requestId: res.locals.requestId });

    await deleteProjectUsecase(id, user.id, user.permissions);

    logger.info('DELETE /projects/:id - project deleted', { projectId: id, userId: user.id, requestId: res.locals.requestId });
    return ApiResponseHandler.success(
      res,
      undefined,
      'Project deleted successfully',
    );
  });
};

export default deleteProjectController;
