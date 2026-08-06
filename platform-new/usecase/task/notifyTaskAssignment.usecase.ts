import { sendManagerNotification } from '../notification';

const notifyTaskAssignmentUsecase = ({ userModel, sendNotificationUsecase, sendNotificationsUsecase, logger }: any) => {
  return async ({
    task,
    actorUserId,
    assigneeUserId,
    previousAssigneeUserId,
    trigger = 'assigned',
  }: {
    task: any;
    actorUserId: string;
    assigneeUserId?: string | null;
    previousAssigneeUserId?: string | null;
    trigger?: 'created' | 'assigned' | 'reassigned';
  }) => {
    const targetUserId = typeof assigneeUserId === 'string' ? assigneeUserId.trim() : '';
    const previousUserId = typeof previousAssigneeUserId === 'string' ? previousAssigneeUserId.trim() : '';

    if (!targetUserId || targetUserId === previousUserId || targetUserId === actorUserId) {
      return null;
    }

    const actor = actorUserId ? await userModel.findForAuth(actorUserId) : null;
    const actorName = actor?.full_name || actor?.email || 'A team member';
    const taskTitle = typeof task?.title === 'string' && task.title.trim() ? task.title.trim() : 'Untitled task';

    const payload = {
      type: 'task_assignment',
      trigger,
      taskId: task?.id,
      taskTitle,
      taskStatus: task?.status,
      taskPriority: task?.priority,
      projectId: task?.project_id ?? null,
      projectName: task?.project_name ?? null,
      assignedByUserId: actorUserId,
      assignedByName: actorName,
      previousAssigneeUserId: previousUserId || null,
    };

    // Notify the actor's manager on task creation — fires regardless of who the assignee is
    if (trigger === 'created') {
      await sendManagerNotification({
        actorUserId,
        userModel,
        sendNotificationsUsecase,
        title: 'New Task Created (Team)',
        body: `${actorName} created task "${taskTitle}".`,
        data: {
          ...payload,
          managerNotification: true,
        },
        existingRecipientIds: targetUserId ? [targetUserId] : [],
        logger,
      });
    }

    // Skip the per-assignee notification if the assignee is invalid / same as actor / same as previous
    if (!targetUserId || targetUserId === previousUserId || targetUserId === actorUserId) {
      return null;
    }

    const title = trigger === 'reassigned' ? 'Task Reassigned' : 'New Task Assigned';
    const body =
      trigger === 'reassigned'
        ? `${actorName} reassigned "${taskTitle}" to you.`
        : `${actorName} assigned "${taskTitle}" to you.`;

    try {
      await sendNotificationUsecase({
        userId: targetUserId,
        title,
        body,
        data: payload,
      });
    } catch (error: any) {
      logger.error('Failed to send task assignment notification', {
        taskId: task?.id,
        actorUserId,
        assigneeUserId: targetUserId,
        trigger,
        error: error?.message,
      });
    }

    return null;
  };
};

export default notifyTaskAssignmentUsecase;
