import { assertUuid } from './helpers';

const deleteTicketUsecase = ({ ticketModel, NotFoundError, AuthorizationError, ValidationError, logger }: any) => {
  return async (id: string, userId: string, userRole: string, _userPermissions: string[]) => {
    assertUuid(id, 'id', ValidationError);

    const canDelete = userRole === 'super_admin' || userRole === 'admin';

    if (!canDelete) {
      logger.warn('Unauthorized ticket delete attempt', { ticketId: id, userId });
      throw new AuthorizationError('Only admin or super admin can hard delete tickets.');
    }

    const deleted = await ticketModel.hardDelete(id);

    if (!deleted) {
      logger.warn('Ticket not found for delete', { ticketId: id, userId });
      throw new NotFoundError('Ticket');
    }

    logger.info('Ticket hard deleted successfully', { ticketId: id, userId });
    return deleted;
  };
};

export default deleteTicketUsecase;
