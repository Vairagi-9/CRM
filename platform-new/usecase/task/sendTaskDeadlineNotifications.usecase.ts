import { sendManagerNotification } from '../notification';

const ONE_DAY_IN_MS = 24 * 60 * 60 * 1000;

const sendTaskDeadlineNotificationsUsecase = ({ taskModel, userModel, notificationModel, sendNotificationUsecase, sendNotificationsUsecase, logger }: any) => {
  return async () => {
    const now = new Date();
    const dueSoonCutoff = new Date(now.getTime() + ONE_DAY_IN_MS);

    const [dueSoonTasks, overdueTasks] = await Promise.all([
      taskModel.findDueSoonTasks(now, dueSoonCutoff),
      taskModel.findOverdueTasks(now),
    ]);

    let sentCount = 0;

    for (const task of dueSoonTasks) {
      const recipientUserId = typeof task.assigned_to === 'string' ? task.assigned_to.trim() : '';
      if (!recipientUserId) continue;

      const dueDate = task.due_date ? new Date(task.due_date) : null;
      if (!dueDate || Number.isNaN(dueDate.getTime())) continue;

      const eventKey = dueDate.toISOString();
      const alreadySent = await notificationModel.existsByEvent({
        userId: recipientUserId,
        type: 'task_due_soon',
        taskId: task.id,
        eventKey,
      });

      if (alreadySent) continue;

      try {
        await sendNotificationUsecase({
          userId: recipientUserId,
          title: 'Task Due Soon',
          body: `"${task.title}" is due within 24 hours.`,
          data: {
            type: 'task_due_soon',
            taskId: task.id,
            taskTitle: task.title,
            taskStatus: task.status,
            taskPriority: task.priority,
            projectId: task.project_id ?? null,
            projectName: task.project_name ?? null,
            dueDate: dueDate.toISOString(),
            eventKey,
          },
        });
        sentCount++;
      } catch (error: any) {
        logger.error('Failed to send due soon task notification', {
          taskId: task.id,
          recipientUserId,
          error: error?.message,
        });
      }
    }

    for (const task of overdueTasks) {
      const recipientUserId = typeof task.assigned_to === 'string' ? task.assigned_to.trim() : '';
      if (!recipientUserId) continue;

      const dueDate = task.due_date ? new Date(task.due_date) : null;
      if (!dueDate || Number.isNaN(dueDate.getTime())) continue;

      const eventKey = dueDate.toISOString();
      const alreadySent = await notificationModel.existsByEvent({
        userId: recipientUserId,
        type: 'task_overdue',
        taskId: task.id,
        eventKey,
      });

      if (alreadySent) continue;

      try {
        await sendNotificationUsecase({
          userId: recipientUserId,
          title: 'Task Overdue',
          body: `"${task.title}" is now overdue.`,
          data: {
            type: 'task_overdue',
            taskId: task.id,
            taskTitle: task.title,
            taskStatus: task.status,
            taskPriority: task.priority,
            projectId: task.project_id ?? null,
            projectName: task.project_name ?? null,
            dueDate: dueDate.toISOString(),
            eventKey,
          },
        });
        sentCount++;

        // Notify the assignee's manager about overdue task
        if (task.created_by) {
          await sendManagerNotification({
            actorUserId: recipientUserId,
            userModel,
            sendNotificationsUsecase,
            title: 'Team Task Overdue',
            body: `{actorName}'s task "${task.title}" is now overdue.`,
            data: {
              type: 'task_overdue',
              taskId: task.id,
              taskTitle: task.title,
              taskStatus: task.status,
              taskPriority: task.priority,
              projectId: task.project_id ?? null,
              dueDate: dueDate.toISOString(),
              managerNotification: true,
            },
            existingRecipientIds: [recipientUserId],
            logger,
          });
        }
      } catch (error: any) {
        logger.error('Failed to send overdue task notification', {
          taskId: task.id,
          recipientUserId,
          error: error?.message,
        });
      }
    }

    return {
      dueSoonCount: dueSoonTasks.length,
      overdueCount: overdueTasks.length,
      sentCount,
    };
  };
};

export default sendTaskDeadlineNotificationsUsecase;
