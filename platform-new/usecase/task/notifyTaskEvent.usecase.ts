import { sendManagerNotification } from '../notification';

const notifyTaskEventUsecase = ({ userModel, sendNotificationUsecase, sendNotificationsUsecase, logger }: any) => {
  return async ({
    task,
    actorUserId,
    recipientUserId,
    type,
    title,
    body,
    extraData,
  }: {
    task: any;
    actorUserId: string;
    recipientUserId?: string | null;
    type: string;
    title: string;
    body: string;
    extraData?: Record<string, unknown>;
  }) => {
    const targetUserId = typeof recipientUserId === 'string' ? recipientUserId.trim() : '';

    if (!targetUserId || targetUserId === actorUserId) {
      return null;
    }

    const actor = actorUserId ? await userModel.findForAuth(actorUserId) : null;
    const actorName = actor?.full_name || actor?.email || 'A team member';
    const taskTitle = typeof task?.title === 'string' && task.title.trim() ? task.title.trim() : 'Untitled task';

    const resolvedBody = body.replaceAll('{actorName}', actorName).replaceAll('{taskTitle}', taskTitle);
    const notifData = {
      type,
      taskId: task?.id,
      taskTitle,
      taskStatus: task?.status,
      taskPriority: task?.priority,
      projectId: task?.project_id ?? null,
      projectName: task?.project_name ?? null,
      actorUserId,
      actorName,
      ...extraData,
    };

    try {
      await sendNotificationUsecase({
        userId: targetUserId,
        title,
        body: resolvedBody,
        data: notifData,
      });
    } catch (error: any) {
      logger.error('Failed to send task event notification', {
        taskId: task?.id,
        actorUserId,
        recipientUserId: targetUserId,
        type,
        error: error?.message,
      });
    }

    // Notify the actor's manager about task events
    await sendManagerNotification({
      actorUserId,
      userModel,
      sendNotificationsUsecase,
      title: `${title} (Team)`,
      body: `${actorName}: ${resolvedBody}`,
      data: { ...notifData, managerNotification: true },
      existingRecipientIds: [targetUserId],
      logger,
    });

    return null;
  };
};

export default notifyTaskEventUsecase;
