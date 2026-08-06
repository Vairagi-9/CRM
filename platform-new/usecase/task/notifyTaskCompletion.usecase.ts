const notifyTaskCompletionUsecase = ({ userModel, sendNotificationUsecase, logger }: any) => {
  return async ({
    task,
    actorUserId,
    recipientUserId,
  }: {
    task: any;
    actorUserId: string;
    recipientUserId?: string | null;
  }) => {
    const targetUserId = typeof recipientUserId === 'string' ? recipientUserId.trim() : '';

    if (!targetUserId || targetUserId === actorUserId) {
      return null;
    }

    const actor = actorUserId ? await userModel.findForAuth(actorUserId) : null;
    const actorName = actor?.full_name || actor?.email || 'A team member';
    const taskTitle = typeof task?.title === 'string' && task.title.trim() ? task.title.trim() : 'Untitled task';

    try {
      return await sendNotificationUsecase({
        userId: targetUserId,
        title: 'Task Completed',
        body: `${actorName} completed "${taskTitle}".`,
        data: {
          type: 'task_completed',
          taskId: task?.id,
          taskTitle,
          taskStatus: task?.status,
          taskPriority: task?.priority,
          projectId: task?.project_id ?? null,
          projectName: task?.project_name ?? null,
          completedByUserId: actorUserId,
          completedByName: actorName,
        },
      });
    } catch (error: any) {
      logger.error('Failed to send task completion notification', {
        taskId: task?.id,
        actorUserId,
        recipientUserId: targetUserId,
        error: error?.message,
      });
      return null;
    }
  };
};

export default notifyTaskCompletionUsecase;
