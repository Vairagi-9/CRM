const getProjectAssigneesController = ({ getProjectAssigneesUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info('GET /projects/:id/assign - get assignees request', { projectId: id, userId: user.id, role: user.role, requestId: res.locals.requestId });

    const assignees = await getProjectAssigneesUsecase(id, user.id, user.permissions);

    logger.info('GET /projects/:id/assign - assignees returned', { projectId: id, count: assignees.length, userId: user.id, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, assignees, 'Assignees retrieved successfully');
  });
};

export default getProjectAssigneesController;
