const notifyProjectMembersUsecase = ({
  projectModel,
  sendNotificationsUsecase,
}: any) => {
  return async (
    projectId: string,
    commenterName: string,
    commentId: string,
    commenterId?: string,
  ) => {
    const project = await projectModel.findById(projectId);
    if (!project) return;

    const assignedUserIds = Array.isArray(project.assigned_to)
      ? project.assigned_to.map((user: any) => user?.id).filter(Boolean)
      : [];
    const memberIds = assignedUserIds;

    if (memberIds.length === 0) return;

    const title = 'New Comment';
    const body = `${commenterName} commented on a project you're following.`;
    const data = { projectId, commentId, type: 'comment' };

    await sendNotificationsUsecase({
      userIds: memberIds,
      title,
      body,
      data,
      excludeUserId: commenterId,
    });
  };
};

export default notifyProjectMembersUsecase;
