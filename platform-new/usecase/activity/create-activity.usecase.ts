import { sendManagerNotification } from '../notification';

const createActivityUsecase = ({ activityModel, projectModel, userModel, taskModel, sendNotificationsUsecase, ValidationError, NotFoundError, logger }: any) => {
  return async (data: any, projectId: string, userId: string) => {
    logger.info('Creating activity', { userId, projectId, activityName: data.name });

    // Get and validate project
    const project = await activityModel.getProjectById(projectId);
    if (!project) {
      throw new NotFoundError('Project not found');
    }

    if (!project.is_active) {
      throw new ValidationError('Cannot create activity for an inactive project');
    }

    // Always align the activity with the project's real current stage.
    const currentStageId = project.stage_id ?? null;

    // Create activity
    const activity = await activityModel.create({
      ...data,
      current_stage_id: currentStageId,
      project_id: projectId,
      createdBy: userId,
    });

    let autoAssignedTask = null;
    if (data.assigned_to) {
      logger.info('Auto-creating task from activity', { activityId: activity.id, assignedTo: data.assigned_to });
      autoAssignedTask = await taskModel.create({
        title: data.name,
        description: data.description,
        assigned_to: data.assigned_to,
        project_id: projectId,
        start_date: data.expected_start_date,
        end_date: data.expected_end_date,
        status: 'todo',
        priority: 'medium',
        createdBy: userId,
      });
    }

    const fullProject = await projectModel.findById(projectId);
    const projectAssignedUserIds = Array.isArray(fullProject?.assigned_to)
      ? fullProject.assigned_to.map((assignedUser: any) => assignedUser?.id).filter(Boolean)
      : [];

    const actor = await userModel.findForAuth(userId).catch(() => null);
    const actorName = actor?.full_name?.trim() || actor?.email || 'A team member';

    await sendNotificationsUsecase({
      userIds: projectAssignedUserIds,
      title: 'Activity Created',
      body: `${actorName} added a new activity "${activity?.name || data.name}" to project "${fullProject?.name || project.name}".`,
      data: {
        type: 'activity_created',
        activityId: activity?.id,
        projectId,
      },
      excludeUserId: userId,
    });

    // Notify the actor's manager about the new activity
    await sendManagerNotification({
      actorUserId: userId,
      userModel,
      sendNotificationsUsecase,
      title: 'Activity Created (Team)',
      body: `{actorName} added a new activity "${activity?.name || data.name}" to project "${fullProject?.name || project.name}".`,
      data: {
        type: 'activity_created',
        activityId: activity?.id,
        projectId,
        managerNotification: true,
      },
      existingRecipientIds: projectAssignedUserIds,
      logger,
    });

    if (autoAssignedTask) {
      await sendNotificationsUsecase({
        userIds: [data.assigned_to],
        title: 'New Task Assigned',
        body: `${actorName} assigned you a task "${autoAssignedTask.title}" from project "${fullProject?.name || project.name}".`,
        data: {
          type: 'task_assigned',
          taskId: autoAssignedTask.id,
          projectId,
        },
        excludeUserId: userId,
      });
    }

    logger.info('Activity created successfully', { 
      activityId: activity?.id, 
      userId,
      taskId: autoAssignedTask?.id
    });

    return { activity, autoAssigned: autoAssignedTask };
  };
};

export default createActivityUsecase;
