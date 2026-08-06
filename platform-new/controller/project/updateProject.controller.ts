const updateProjectController = ({ updateProjectUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info('PATCH /projects/:id - update project request', { projectId: id, userId: user.id, role: user.role, requestId: res.locals.requestId });

    const project = await updateProjectUsecase(
      id,
      req.body,
      user.id,
      user.permissions,
    );

    logger.info('PATCH /projects/:id - project updated', { projectId: id, userId: user.id, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, project, 'Project updated successfully');
  });
};

export default updateProjectController;
