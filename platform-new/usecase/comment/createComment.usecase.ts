import { assertCanAccessFollowUpComments } from '../../utils/followUpCommentAccess';

const createCommentUsecase = ({
  commentModel,
  activityModel,
  ticketModel,
  announcementModel,
  followUpModel,
  projectModel,
  taskModel,
  documentModel,
  contactModel,
  fileContactModel,
  leadModel,
  userModel,
  sendNotificationsUsecase,
  AuthorizationError,
  NotFoundError,
  ValidationError,
  logger,
}: any) => {
  const buildCommentPreview = (value: string, maxLength: number = 140) => {
    const normalized = String(value || '').replace(/\s+/g, ' ').trim();
    if (normalized.length <= maxLength) {
      return normalized;
    }

    return `${normalized.slice(0, maxLength - 3)}...`;
  };

  const normalizeAudio = async (
    audio: any,
    options: {
      userId: string;
      entityName: string;
      entityId: string;
    }
  ) => {
    if (!audio) {
      return null;
    }

    if (typeof audio !== 'object' || Array.isArray(audio)) {
      throw new ValidationError('audio must be an object');
    }

    const fileKey = typeof audio.file_key === 'string' ? audio.file_key.trim() : '';
    if (!fileKey) {
      throw new ValidationError('audio.file_key is required');
    }

    const documentId = typeof audio.document_id === 'string' ? audio.document_id.trim() : '';
    if (!documentId) {
      throw new ValidationError('audio.document_id is required');
    }

    const durationSeconds = audio.duration_seconds == null
      ? null
      : Number(audio.duration_seconds);

    if (durationSeconds != null && (!Number.isFinite(durationSeconds) || durationSeconds < 0)) {
      throw new ValidationError('audio.duration_seconds must be a non-negative number');
    }

    let normalized = {
      document_id: documentId,
      file_key: fileKey,
      file_name: typeof audio.file_name === 'string' ? audio.file_name.trim() : null,
      mime_type: typeof audio.mime_type === 'string' ? audio.mime_type.trim() : null,
      duration_seconds: durationSeconds,
    };

    const document = await documentModel.findById(normalized.document_id);

    if (!document || document.is_deleted) {
      throw new ValidationError('Audio document not found');
    }

    if (document.file_path !== normalized.file_key) {
      throw new ValidationError('audio.file_key does not match the uploaded document');
    }

    if (!document.file_type || !document.file_type.startsWith('audio/')) {
      throw new ValidationError('Selected document is not an audio file');
    }

    if (document.uploaded_by && document.uploaded_by !== options.userId) {
      throw new ValidationError('You can only attach audio files uploaded by you');
    }

    if (options.entityName === 'activity' && document.activities_id !== options.entityId) {
      throw new ValidationError('Audio document must belong to the same activity');
    }

    if (options.entityName === 'ticket' && document.ticket_id !== options.entityId) {
      throw new ValidationError('Audio document must belong to the same ticket');
    }

    if (options.entityName === 'task' && document.task_id !== options.entityId) {
      throw new ValidationError('Audio document must belong to the same task');
    }

    normalized = {
      ...normalized,
      file_name: normalized.file_name || document.file_name || null,
      mime_type: normalized.mime_type || document.file_type || null,
    };

    return normalized;
  };

  const normalizeAccessibilityValues = (value: unknown) => {
    if (Array.isArray(value)) {
      return value
        .map((item) => String(item || '').trim())
        .filter(Boolean);
    }

    if (typeof value === 'string') {
      return value
        .replace(/^[\{\}]|[\{\}]$/g, '')
        .split(',')
        .map((item) => item.replace(/^"|"$/g, '').trim())
        .filter(Boolean);
    }

    return [];
  };

  const getFollowUpContactRecipients = async (followUp: any) => {
    const recipientIds = new Set<string>();

    const addId = (value: unknown) => {
      const id = typeof value === 'string' ? value.trim() : '';
      if (id) {
        recipientIds.add(id);
      }
    };

    addId(followUp.created_by);

    const contactType = followUp.contact_type;
    const contactId = followUp.contact_id;

    if (contactType === 'lead') {
      const lead = await leadModel.findById(contactId);
      if (lead) {
        addId(lead.created_by);

        if (Array.isArray(lead.assigned_users)) {
          lead.assigned_users.forEach(addId);
        }

        normalizeAccessibilityValues(lead.accessibility).forEach((id) => {
          if (id !== 'all' && id !== 'selected') {
            addId(id);
          }
        });
      }
    } else if (contactType === 'file_contact') {
      const fileContact = await fileContactModel.findById(contactId);
      if (fileContact) {
        addId(fileContact.created_by);
      }
    } else {
      const contact = await contactModel.findById(contactId, contactType);
      if (contact) {
        addId(contact.created_by);
        addId(contact.assigned_to);
        normalizeAccessibilityValues(contact.accessibility).forEach((id) => {
          if (id !== 'all' && id !== 'selected') {
            addId(id);
          }
        });
      }
    }

    return Array.from(recipientIds);
  };

  return async (
    data: any,
    actor: { id: string; role?: string; permissions?: string[]; full_name?: string; name?: string }
  ) => {
    const userId = actor?.id;
    const permissions = actor?.permissions || [];

    const entity_name = typeof data.entity_name === 'string'
      ? data.entity_name.trim().toLowerCase()
      : '';

    const entity_id = typeof data.entity_id === 'string'
      ? data.entity_id.trim()
      : '';

    const comment = typeof data.comment === 'string'
      ? data.comment.trim()
      : '';

    if (!userId) {
      throw new AuthorizationError('Authentication required');
    }

    if (!['activity', 'ticket', 'announcement', 'follow_up', 'task'].includes(entity_name)) {
      throw new ValidationError('entity_name must be either activity, ticket, announcement, follow_up, or task');
    }

    if (!entity_id) {
      throw new ValidationError('entity_id is required');
    }

    const audio = await normalizeAudio(data.audio, {
      userId,
      entityName: entity_name,
      entityId: entity_id,
    });

    if (!comment && !audio) {
      const hasFiles = Array.isArray(data.files) && data.files.length > 0;
      if (!hasFiles) {
        throw new ValidationError('Provide comment text, audio, or files');
      }
    }

    const canCreate =
      permissions.includes('*') ||
      permissions.includes('comment:manage') ||
      permissions.includes('comment:create');

    if (!canCreate) {
      throw new AuthorizationError('You do not have permission to create comments');
    }

    if (entity_name === 'follow_up') {
      const followUp = await followUpModel.findById(entity_id);

      if (!followUp) {
        throw new NotFoundError('Follow up');
      }

      await assertCanAccessFollowUpComments({
        followUp,
        currentUser: actor,
        contactModel,
        fileContactModel,
        leadModel,
        userModel,
        AuthorizationError,
        NotFoundError,
        message: 'You do not have permission to comment on this follow up',
      });
    }

    if (entity_name === 'activity') {
      const activity = await activityModel.findById(entity_id);

      if (!activity) {
        throw new NotFoundError('Activity');
      }

      const canReadAllActivity =
        permissions.includes('*') ||
        permissions.includes('activity:manage') ||
        permissions.includes('activity:read:all');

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
          permissions.includes('project:read:all') ||
          (permissions.includes('project:read:assigned') && isAssignedToProject) ||
          (permissions.includes('project:read:own') && isProjectOwner);
      }

      if (!canAccessActivity) {
        throw new AuthorizationError('You do not have permission to comment on this activity');
      }
    }

    if (entity_name === 'ticket') {
      const ticket = await ticketModel.findById(entity_id);

      if (!ticket) {
        throw new NotFoundError('Ticket');
      }

      const canReadAllTicket =
        permissions.includes('*') ||
        permissions.includes('ticket:manage') ||
        permissions.includes('ticket:read:all');

      const canAccessTicket =
        canReadAllTicket ||
        ticket.assigned_to === userId ||
        ticket.created_by === userId;

      if (!canAccessTicket) {
        throw new AuthorizationError('You do not have permission to comment on this ticket');
      }
    }

    if (entity_name === 'announcement') {
      const announcement = await announcementModel.findById(entity_id);

      if (!announcement) {
        throw new NotFoundError('Announcement');
      }

      const canReadAnnouncement =
        permissions.includes('*') ||
        permissions.includes('announcement:manage') ||
        permissions.includes('announcement:read');

      if (!canReadAnnouncement) {
        throw new AuthorizationError('You do not have permission to comment on this announcement');
      }
    }

    if (entity_name === 'task') {
      const task = await taskModel.findById(entity_id);

      if (!task) {
        throw new NotFoundError('Task');
      }

      const isSuperAdmin = actor.role === 'super_admin';
      const hasFullAccess =
        permissions.includes('*') ||
        permissions.includes('task:manage') ||
        isSuperAdmin;

      const canReadAll =
        permissions.includes('task:read:all') ||
        hasFullAccess;

      const canReadAssigned =
        permissions.includes('task:read:assigned') ||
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
        throw new AuthorizationError('You do not have permission to comment on this task');
      }
    }

    logger.info('Creating comment', {
      userId,
      entity_name,
      entity_id,
    });

    const actorName = actor?.full_name
      || actor?.name
      || (await userModel.findForAuth(userId))?.full_name
      || 'A teammate';
    const attachedFileCount = Array.isArray(data.files) ? data.files.length : 0;
    const notificationBody = comment
      ? `${actorName}: ${buildCommentPreview(comment)}`
      : audio
        ? `${actorName} sent a voice note`
        : `${actorName} attached ${attachedFileCount === 1 ? 'a file' : `${attachedFileCount} files`}`;

    const createdComment = await commentModel.create({
      entity_name,
      entity_id,
      comment: comment || null,
      audio,
      files: Array.isArray(data.files) ? data.files : null,
      created_by: userId,
    });

    if (!createdComment) {
      throw new ValidationError('Failed to create comment');
    }

    logger.info('Comment created successfully', {
      commentId: createdComment.id,
      userId,
      entity_name,
      entity_id,
    });

    if (entity_name === 'activity') {
      const activity = await activityModel.findById(entity_id);
      if (activity) {
        const project = activity.project_id
          ? await projectModel.findById(activity.project_id)
          : null;

        const assignedProjectUserIds = Array.isArray(project?.assigned_to)
          ? project.assigned_to.map((assignedUser: any) => assignedUser?.id).filter(Boolean)
          : [];

        await sendNotificationsUsecase({
          userIds: [
            activity.created_by,
            activity.assigned_to,
            ...assignedProjectUserIds,
          ].filter(Boolean) as string[],
          title: `Activity comment on ${activity.name}`,
          body: notificationBody,
          data: {
            type: 'activity_comment',
            entityName: entity_name,
            entityId: entity_id,
            commentId: createdComment.id,
            projectId: activity.project_id,
          },
          excludeUserId: userId,
        });
      }
    }

    if (entity_name === 'ticket') {
      const ticket = await ticketModel.findById(entity_id);
      if (ticket) {
        await sendNotificationsUsecase({
          userIds: [ticket.created_by, ticket.assigned_to].filter(Boolean) as string[],
          title: `Ticket comment on ${ticket.title}`,
          body: notificationBody,
          data: {
            type: 'ticket_comment',
            entityName: entity_name,
            entityId: entity_id,
            commentId: createdComment.id,
            projectId: ticket.project_id,
          },
          excludeUserId: userId,
        });
      }
    }

    if (entity_name === 'follow_up') {
      const followUp = await followUpModel.findById(entity_id);
      if (followUp) {
        const recipientIds = await getFollowUpContactRecipients(followUp);

        await sendNotificationsUsecase({
          userIds: recipientIds.filter(Boolean) as string[],
          title: `Follow-up comment on ${followUp.title || 'follow up'}`,
          body: notificationBody,
          data: {
            type: 'follow_up_comment',
            entityName: entity_name,
            entityId: entity_id,
            commentId: createdComment.id,
          },
          excludeUserId: userId,
        });
      }
    }

    if (entity_name === 'announcement') {
      const announcement = await announcementModel.findById(entity_id);
      if (announcement) {
        await sendNotificationsUsecase({
          userIds: [announcement.created_by].filter(Boolean) as string[],
          title: `Announcement comment on ${announcement.title}`,
          body: notificationBody,
          data: {
            type: 'announcement_comment',
            entityName: entity_name,
            entityId: entity_id,
            commentId: createdComment.id,
          },
          excludeUserId: userId,
        });
      }
    }

    if (entity_name === 'task') {
      const task = await taskModel.findById(entity_id);
      if (task) {
        const project = task.project_id
          ? await projectModel.findById(task.project_id)
          : null;

        const assignedProjectUserIds = Array.isArray(project?.assigned_to)
          ? project.assigned_to.map((assignedUser: any) => assignedUser?.id).filter(Boolean)
          : [];

        await sendNotificationsUsecase({
          userIds: [
            task.created_by,
            task.assigned_to,
            ...assignedProjectUserIds,
          ].filter(Boolean) as string[],
          title: `Task comment on ${task.title}`,
          body: notificationBody,
          data: {
            type: 'task_comment',
            entityName: entity_name,
            entityId: entity_id,
            commentId: createdComment.id,
            projectId: task.project_id,
          },
          excludeUserId: userId,
        });
      }
    }

    return createdComment;
  };
};

export default createCommentUsecase;
