import { assertCanAccessFollowUpComments } from '../../utils/followUpCommentAccess';

const listCommentsUsecase = ({
  commentModel,
  activityModel,
  ticketModel,
  announcementModel,
  followUpModel,
  projectModel,
  taskModel,
  contactModel,
  fileContactModel,
  leadModel,
  userModel,
  getPaginationMeta,
  AuthorizationError,
  NotFoundError,
  ValidationError,
  logger,
}: any) => {
  return async (
    filters: any,
    userId: string,
    userPermissions: string[] = [],
    userRole?: string,
  ) => {
    const entityName = typeof filters.entity_name === 'string'
      ? filters.entity_name.trim().toLowerCase()
      : '';

    const entityId = typeof filters.entity_id === 'string'
      ? filters.entity_id.trim()
      : '';

    if (!userId) {
      throw new AuthorizationError('Authentication required');
    }

    if (!['activity', 'ticket', 'announcement', 'follow_up', 'task'].includes(entityName)) {
      throw new ValidationError('entity_name must be either activity, ticket, announcement, follow_up, or task');
    }

    if (!entityId) {
      throw new ValidationError('entity_id is required');
    }

    const canViewComments =
      userPermissions.includes('*') ||
      userPermissions.includes('comment:manage') ||
      userPermissions.includes('comment:create') ||
      userPermissions.includes('comment:update:own') ||
      userPermissions.includes('comment:delete:own');

    if (!canViewComments) {
      throw new AuthorizationError('You do not have permission to view comments');
    }

    if (entityName === 'follow_up') {
      const followUp = await followUpModel.findById(entityId);

      if (!followUp) {
        throw new NotFoundError('Follow up');
      }

      await assertCanAccessFollowUpComments({
        followUp,
        currentUser: {
          id: userId,
          role: userRole,
          permissions: userPermissions,
        },
        contactModel,
        fileContactModel,
        leadModel,
        userModel,
        AuthorizationError,
        NotFoundError,
        message: 'You do not have permission to view comments for this follow up',
      });
    }

    if (entityName === 'activity') {
      const activity = await activityModel.findById(entityId);

      if (!activity) {
        throw new NotFoundError('Activity');
      }

      const canReadAllActivity =
        userPermissions.includes('*') ||
        userPermissions.includes('activity:manage') ||
        userPermissions.includes('activity:read:all');

      let canAccessActivity =
        canReadAllActivity ||
        activity.assigned_to === userId ||
        activity.created_by === userId;

      if (!canAccessActivity && activity.project_id) {
        const project = await projectModel.findById(activity.project_id);

        const isAssignedToProject =
          Array.isArray(project?.assigned_to) &&
          project.assigned_to.some((user: any) => user?.id === userId);

        const isProjectOwner = project?.created_by === userId;

        canAccessActivity =
          userPermissions.includes('project:read:all') ||
          (userPermissions.includes('project:read:assigned') && isAssignedToProject) ||
          (userPermissions.includes('project:read:own') && isProjectOwner);
      }

      if (!canAccessActivity) {
        throw new AuthorizationError('You do not have permission to view comments for this activity');
      }
    }

    if (entityName === 'ticket') {
      const ticket = await ticketModel.findById(entityId);

      if (!ticket) {
        throw new NotFoundError('Ticket');
      }
    }
    if (entityName === 'announcement') {
      const announcement = await announcementModel.findById(entityId);

      if (!announcement) {
        throw new NotFoundError('Announcement');
      }

      const canReadAnnouncement =
        userPermissions.includes('*') ||
        userPermissions.includes('announcement:manage') ||
        userPermissions.includes('announcement:read');

      if (!canReadAnnouncement) {
        throw new AuthorizationError('You do not have permission to view comments for this announcement');
      }
    }

    if (entityName === 'task') {
      const task = await taskModel.findById(entityId);

      if (!task) {
        throw new NotFoundError('Task');
      }

      const isSuperAdmin = userRole === 'super_admin';
      const hasFullAccess =
        userPermissions.includes('*') ||
        userPermissions.includes('task:manage') ||
        isSuperAdmin;

      const canReadAll =
        userPermissions.includes('task:read:all') ||
        hasFullAccess;

      const canReadAssigned =
        userPermissions.includes('task:read:assigned') ||
        canReadAll;

      let canAccessTask = false;

      if (hasFullAccess) {
        canAccessTask = true;
      } else if (canReadAssigned && (task.assigned_to === userId || task.created_by === userId)) {
        canAccessTask = true;
      } else if (canReadAll) {
        if (task.project_id) {
          const project = await projectModel.findById(task.project_id);
          const projectAssignees = project?.assigned_to ? project.assigned_to.map((u: any) => u.id) : [];
          if (projectAssignees.includes(userId)) {
            canAccessTask = true;
          }
        } else {
          canAccessTask = true;
        }
      }

      if (!canAccessTask) {
        throw new AuthorizationError('You do not have permission to view comments for this task');
      }
    }

    const { data: comments, total } = await commentModel.findAllByEntity(
      entityName,
      entityId,
      filters,
    );

    const pagination = getPaginationMeta(total, {
      page: filters.page ?? 1,
      limit: filters.limit ?? 10,
      sortBy: filters.sortBy ?? 'created_at',
      sortOrder: filters.sortOrder ?? 'asc',
    });

    logger.info('Comments fetched successfully', {
      userId,
      entityName,
      entityId,
      count: comments.length,
      total,
    });

    return {
      comments,
      pagination,
    };
  };
};

export default listCommentsUsecase;
