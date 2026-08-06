const deleteReportTargetUsecase = ({
  reportModel,
  AuthorizationError,
  NotFoundError,
  logger,
}: any) => {
  return async (id: string, currentUser: any) => {
    if (currentUser?.role !== "super_admin") {
      throw new AuthorizationError("You are not allowed to delete company report targets");
    }

    const deleted = await reportModel.deleteTarget(id);
    if (!deleted) {
      throw new NotFoundError("Report target");
    }

    logger.info("Report target deleted", { reportTargetId: id });
    return { id, deleted: true };
  };
};

export default deleteReportTargetUsecase;
