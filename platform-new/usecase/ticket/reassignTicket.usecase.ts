import { filterTicketNotificationRecipients } from './ticketNotificationPermissions';
import { sendManagerNotification } from '../notification';

const reassignTicketUsecase = ({
  ticketModel,
  userModel,
  sendNotificationsUsecase,
  NotFoundError,
  AuthorizationError,
  ValidationError,
  logger,
}: any) => {
  return async (id: string, data: any, userId: string, userRole: string, userPermissions: string[]) => {
    const { assigned_to } = data;

    if (!assigned_to) throw new ValidationError('assigned_to is required');

    const canReassign =
      userRole === 'super_admin' ||
      userRole === 'admin' ||
      userPermissions.includes('ticket:update:all') ||
      userPermissions.includes('ticket:manage') ||
      userPermissions.includes('*');

    if (!canReassign) throw new AuthorizationError('You do not have permission to reassign tickets.');

    const ticket = await ticketModel.findById(id);
    if (!ticket) throw new NotFoundError('Ticket');

    const assignee = await userModel.findForAuth(assigned_to);
    if (!assignee || !assignee.is_active) throw new ValidationError('User does not exist or is inactive');
    if (assignee.role === 'client') throw new ValidationError('Cannot assign ticket to a client user');

    const updated = await ticketModel.update(id, { assigned_to, updated_by: userId });
    if (!updated) throw new NotFoundError('Ticket');

    const recipients = await filterTicketNotificationRecipients(
      [assigned_to, ticket.assigned_to, ticket.created_by].filter(Boolean),
      { id: updated.id, created_by: ticket.created_by, assigned_to: updated.assigned_to },
      userModel,
    );

    await sendNotificationsUsecase({
      userIds: recipients,
      title: 'Ticket Reassigned',
      body: `Ticket "${updated.title}" has been reassigned.`,
      data: { type: 'ticket_reassigned', ticketId: updated.id },
      excludeUserId: userId,
    });

    await sendManagerNotification({
      actorUserId: userId,
      userModel,
      sendNotificationsUsecase,
      title: 'Ticket Reassigned (Team)',
      body: `{actorName} reassigned ticket "${updated.title}".`,
      data: {
        type: 'ticket_reassigned',
        ticketId: updated.id,
      },
      existingRecipientIds: recipients,
      logger,
    });

    logger.info('Ticket reassigned', { ticketId: id, assignedTo: assigned_to, userId });
    return updated;
  };
};

export default reassignTicketUsecase;
