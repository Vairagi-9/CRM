const updateAnnouncementController = ({
  updateAnnouncementUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { announcementId } = req.params;

    logger.info('PATCH /announcements/:announcementId - update announcement request', {
      announcementId,
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    const result = await updateAnnouncementUsecase(announcementId, req.body, user);

    const meta = result.changes ? {
      changes: {
        hasChanges: result.changes.hasChanges,
        changedFields: result.changes.changedFields,
        fieldsUpdated: result.changes.changedFields.length,
      },
    } : undefined;

    logger.info('PATCH /announcements/:announcementId - announcement updated', {
      announcementId,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(
      res,
      result.announcement,
      result.message,
      meta,
    );
  });
};

export default updateAnnouncementController;
