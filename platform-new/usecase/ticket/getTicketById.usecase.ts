import { assertUuid, buildTicketStatusTiming } from './helpers';

const getTicketByIdUsecase = ({ ticketModel, NotFoundError, ValidationError, logger }: any) => {
  return async (id: string, userId: string, userRole: string, userPermissions: string[]) => {
    assertUuid(id, 'id', ValidationError);

    const ticket = await ticketModel.findById(id);

    if (!ticket) {
      logger.warn('Ticket not found', { ticketId: id, userId });
      throw new NotFoundError('Ticket');
    }

    const canReadAll =
      userRole === 'super_admin' ||
      userPermissions.includes('*') ||
      userPermissions.includes('ticket:manage') ||
      userPermissions.includes('ticket:read:all');
    const canReadScoped =
      canReadAll ||
      userPermissions.includes('ticket:read:assigned') ||
      userPermissions.includes('ticket:read:own');
    const isScopedTicket = String(ticket.created_by) === String(userId) || String(ticket.assigned_to ?? '') === String(userId);

    if (!canReadAll && (!canReadScoped || !isScopedTicket)) {
      logger.warn('Ticket not found in user scope', { ticketId: id, userId });
      throw new NotFoundError('Ticket');
    }

    const timing = buildTicketStatusTiming(ticket);

    logger.info('Ticket fetched', { ticketId: id, userId });
    const { status_history: _statusHistory, ...ticketWithoutHistory } = ticket;

    return {
      ...ticketWithoutHistory,
      status_metrics: timing.summary,
    };
  };
};

export default getTicketByIdUsecase;
