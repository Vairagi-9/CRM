import { assertUuid, buildTicketStatusTiming } from './helpers';

const getTicketHistoryUsecase = ({ ticketModel, NotFoundError, ValidationError, logger }: any) => {
  return async (id: string, userId: string, userRole: string, userPermissions: string[]) => {
    assertUuid(id, 'id', ValidationError);

    const ticket = await ticketModel.findById(id);
    if (!ticket) {
      logger.warn('Ticket not found for history', { ticketId: id, userId });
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
      logger.warn('Ticket history not found in user scope', { ticketId: id, userId });
      throw new NotFoundError('Ticket');
    }

    const history = await ticketModel.getStatusHistory(id);
    const timing = buildTicketStatusTiming({
      ...ticket,
      status_history: history,
    });

    logger.info('Ticket history fetched', { ticketId: id, userId, count: timing.history.length });
    return {
      history: timing.history,
      status_metrics: timing.summary,
    };
  };
};

export default getTicketHistoryUsecase;
