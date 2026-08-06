const unassignUserController = ({ unassignUserUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id, userId: targetUserId } = req.params;

    logger.info('DELETE /projects/:id/unassign/:userId - unassign user request', { projectId: id, targetUserId, userId: user.id, role: user.role, requestId: res.locals.requestId });

    const project = await unassignUserUsecase(
      id,
      targetUserId,
      user.id,
      user.permissions,
    );

    logger.info('DELETE /projects/:id/unassign/:userId - user unassigned', { projectId: id, targetUserId, userId: user.id, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, project, 'User unassigned from project successfully');
  });
};

export default unassignUserController;
