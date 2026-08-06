import {
  assertEnum,
  assertStringArray,
  assertUuid,
  parseOptionalDate,
  TICKET_DEPARTMENT_VALUES,
  TICKET_PRIORITY_VALUES,
  TICKET_STATUS_VALUES,
} from './helpers';
import { filterTicketNotificationRecipients } from './ticketNotificationPermissions';
import { sendManagerNotification } from '../notification';

const UPDATABLE_KEYS = new Set([
  'title',
  'description',
  'status',
  'priority',
  'department',
  'assigned_to',
  'project_id',
  'due_date',
  'attachments',
  'resolved_at',
  'closed_at',
  'status_reason',
]);

const STATUS_TRANSITIONS: Record<string, string[]> = {
  open: ['in_progress'],
  in_progress: ['on_hold', 'resolved', 'closed'],
  on_hold: ['in_progress'],
  resolved: ['open', 'closed'],
  closed: ['open'],
};

const formatDateLabel = (value: unknown) => {
  if (!value) return 'No due date';

  const date = new Date(value as string | number | Date);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const updateTicketUsecase = ({
  ticketModel,
  projectModel,
  userModel,
  sendNotificationsUsecase,
  NotFoundError,
  AuthorizationError,
  ValidationError,
  ConflictError,
  logger,
}: any) => {
  return async (id: string, data: any, userId: string, userRole: string, userPermissions: string[]) => {
    try {
      assertUuid(id, 'id', ValidationError);

      // Backward-compatible alias for frontend payloads using `reason`.
      if (data?.reason !== undefined && data?.status_reason === undefined) {
        data.status_reason = data.reason;
      }
      if (data?.reason !== undefined) {
        delete data.reason;
      }

      const payloadKeys = Object.keys(data || {});
      if (!payloadKeys.length) {
        throw new ValidationError('No fields provided for update');
      }

      const disallowedKeys = payloadKeys.filter((key) => !UPDATABLE_KEYS.has(key));
      if (disallowedKeys.length) {
        throw new ValidationError(`Invalid update fields: ${disallowedKeys.join(', ')}`);
      }

      if (data.title !== undefined) {
        const title = typeof data.title === 'string' ? data.title.trim() : '';
        if (title.length < 3 || title.length > 255) {
          throw new ValidationError('title must be between 3 and 255 characters');
        }
        data.title = title;
      }

      if (data.status_reason !== undefined) {
        const reason = typeof data.status_reason === 'string' ? data.status_reason.trim() : '';
        if (!reason) {
          throw new ValidationError('status_reason cannot be empty');
        }
        if (reason.length > 1000) {
          throw new ValidationError('status_reason cannot exceed 1000 characters');
        }
        data.status_reason = reason;
      }

      parseOptionalDate(data.due_date, 'due_date', ValidationError);
      parseOptionalDate(data.resolved_at, 'resolved_at', ValidationError);
      parseOptionalDate(data.closed_at, 'closed_at', ValidationError);
      assertStringArray(data.attachments, 'attachments', ValidationError);
      assertEnum(data.status, TICKET_STATUS_VALUES as string[], 'status', ValidationError);
      assertEnum(data.priority, TICKET_PRIORITY_VALUES as string[], 'priority', ValidationError);
      assertEnum(data.department, TICKET_DEPARTMENT_VALUES as string[], 'department', ValidationError);
      if (data.assigned_to) assertUuid(data.assigned_to, 'assigned_to', ValidationError);
      if (data.project_id) assertUuid(data.project_id, 'project_id', ValidationError);

      const ticket = await ticketModel.findById(id);

      if (!ticket) {
        logger.warn('Ticket not found for update', { ticketId: id, userId });
        throw new NotFoundError('Ticket');
      }

      const nextStatus = data.status !== undefined ? String(data.status) : undefined;
      const currentStatus = String(ticket.status);
      const hasStatusChanged =
        data.status !== undefined && String(data.status) !== String(ticket.status);

      const canUpdate =
        userRole === 'super_admin' ||
        userRole === 'admin' ||
        userPermissions.includes('ticket:update:all') ||
        userPermissions.includes('ticket:manage') ||
        userPermissions.includes('*');
      const isOwner = String(ticket.created_by) === String(userId);
      const isAssignee = String(ticket.assigned_to ?? '') === String(userId);
      const canUpdateAssigned =
        userPermissions.includes('ticket:update:assigned') ||
        userPermissions.includes('*');
      const canEditScopedTicket = canUpdateAssigned && (isOwner || isAssignee);

      const canCloseResolved =
        userPermissions.includes('ticket:status:resolved:close') ||
        userPermissions.includes('*');

      const isResolvedToClosedOnlyTransition =
        hasStatusChanged &&
        currentStatus === 'resolved' &&
        nextStatus === 'closed' &&
        payloadKeys.every((key) => ['status', 'status_reason', 'closed_at'].includes(key));

      if (!canUpdate && !canEditScopedTicket && !(canCloseResolved && isResolvedToClosedOnlyTransition)) {
        logger.warn('Unauthorized ticket update attempt', { ticketId: id, userId });
        throw new AuthorizationError('You do not have permission to update this ticket.');
      }

      const hasAssigneeChanged =
        data.assigned_to !== undefined &&
        String(data.assigned_to ?? '') !== String(ticket.assigned_to ?? '');
      const hasPriorityChanged =
        data.priority !== undefined &&
        String(data.priority) !== String(ticket.priority);
      const hasDueDateChanged =
        data.due_date !== undefined &&
        String(data.due_date ?? '') !== String(ticket.due_date ?? '');

      if (hasAssigneeChanged && data.assigned_to) {
        if (!canUpdate) {
          throw new AuthorizationError('Only admin or super admin can reassign tickets.');
        }

        const assignee = await userModel.findForAuth(data.assigned_to);
        if (!assignee || !assignee.is_active) {
          throw new ValidationError('assigned_to user does not exist or is inactive');
        }

        if (assignee.role === 'client') {
          throw new ValidationError('assigned_to cannot be a client user');
        }
      }

      if (data.status !== undefined) {
        const currentStatus = String(ticket.status);
        const nextStatus = String(data.status);

        if (nextStatus !== currentStatus) {
          const allowedNext = STATUS_TRANSITIONS[currentStatus] || [];
          if (!allowedNext.includes(nextStatus)) {
            throw new ValidationError(`Invalid status transition: ${currentStatus} -> ${nextStatus}`);
          }

          if ((currentStatus === 'resolved' || currentStatus === 'closed') && nextStatus === 'open') {
            const canReopen =
              userRole === 'super_admin' ||
              userRole === 'admin' ||
              userPermissions.includes('ticket:update:all') ||
              userPermissions.includes('ticket:manage') ||
              userPermissions.includes('*');
            if (!canReopen) {
              throw new AuthorizationError('Only admin or super admin can reopen resolved/closed tickets');
            }
          }

          // Keep timestamps consistent with terminal state updates.
          if (nextStatus === 'resolved' && data.resolved_at === undefined) {
            data.resolved_at = new Date();
          }

          if (nextStatus === 'closed' && data.closed_at === undefined) {
            data.closed_at = new Date();
          }
        }
      }

      if (data.status_reason !== undefined && !hasStatusChanged) {
        throw new ValidationError('status_reason can only be provided with a status change');
      }

      const isOnHoldTransition = hasStatusChanged && nextStatus === 'on_hold';
      const isReopenTransition =
        hasStatusChanged &&
        nextStatus === 'open' &&
        (currentStatus === 'resolved' || currentStatus === 'closed');

      if ((isOnHoldTransition || isReopenTransition) && !data.status_reason) {
        throw new ValidationError('status_reason is required for on_hold and reopen transitions');
      }

      const statusReason = data.status_reason;
      delete data.status_reason;
      data.updated_by = userId;

      const updated = await ticketModel.update(id, data);

      if (!updated) {
        logger.warn('Ticket not found after update', { ticketId: id, userId });
        throw new NotFoundError('Ticket');
      }

      if (hasStatusChanged) {
        const actor = await userModel.findForAuth(userId);
        await ticketModel.appendStatusHistory(id, {
          from_status: String(ticket.status),
          to_status: String(updated.status),
          reason: statusReason ?? null,
          changed_by: userId,
          changed_by_name: actor?.full_name ?? null,
          changed_at: new Date().toISOString(),
        });
      }

      if (hasAssigneeChanged || hasStatusChanged || hasPriorityChanged || hasDueDateChanged) {
        const projectId = updated.project_id ?? ticket.project_id;
        const project = projectId ? await projectModel.findById(projectId) : null;
        const projectAssignedUserIds = Array.isArray(project?.assigned_to)
          ? project.assigned_to.map((assignedUser: any) => assignedUser?.id).filter(Boolean)
          : [];

        const changes: string[] = [];

        if (hasAssigneeChanged) {
          changes.push('assignee updated');
        }

        if (hasStatusChanged) {
          changes.push(`status changed to ${updated.status}`);
        }

        if (hasPriorityChanged) {
          changes.push(`priority changed to ${updated.priority}`);
        }

        if (hasDueDateChanged) {
          changes.push(`due date changed to ${formatDateLabel(updated.due_date)}`);
        }

        const actor = await userModel.findForAuth(userId).catch(() => null);
        const actorName = actor?.full_name?.trim() || actor?.email || 'A team member';

        const recipientIds = await filterTicketNotificationRecipients(
          [
            updated.assigned_to,
            ticket.assigned_to,
            ticket.created_by,
            ...projectAssignedUserIds,
          ].filter(Boolean),
          { id: updated.id, created_by: ticket.created_by, assigned_to: updated.assigned_to },
          userModel,
        );

        await sendNotificationsUsecase({
          userIds: recipientIds,
          title: 'Ticket Updated',
          body: `${actorName} updated ticket "${updated.title}": ${changes.join(', ')}.`,
          data: {
            type: 'ticket_updated',
            ticketId: updated.id,
            projectId: projectId ?? undefined,
            assignedToUserId: updated.assigned_to,
            changes,
          },
          excludeUserId: userId,
        });

        // Notify manager when status changes or assignment changes.
        if (hasStatusChanged || hasAssigneeChanged) {
          const existingIds = [
            updated.assigned_to,
            ticket.assigned_to,
            ticket.created_by,
            ...projectAssignedUserIds,
          ].filter(Boolean);
          await sendManagerNotification({
            actorUserId: userId,
            userModel,
            sendNotificationsUsecase,
            title: hasStatusChanged ? 'Ticket Status Changed (Team)' : 'Ticket Assigned (Team)',
            body: hasStatusChanged
              ? `{actorName} changed ticket "${updated.title}" status from ${currentStatus} to ${updated.status}.`
              : `{actorName} reassigned ticket "${updated.title}".`,
            data: {
              type: hasStatusChanged ? 'ticket_updated' : 'ticket_reassigned',
              ticketId: updated.id,
              projectId: projectId ?? undefined,
              ...(hasStatusChanged ? { fromStatus: currentStatus, toStatus: updated.status } : {}),
              managerNotification: true,
            },
            existingRecipientIds: existingIds,
            logger,
          });
        }
      }

      logger.info('Ticket updated successfully', { ticketId: id, userId });
      return updated;
    } catch (error: any) {
      throw error;
    }
  };
};

export default updateTicketUsecase;
