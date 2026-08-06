import { assertUuid } from './helpers';

const bulkDeleteTicketsUsecase = ({ ticketModel, ValidationError, AuthorizationError, logger }: any) => {
  return async (ticketIds: string[], actorId: string, actorRole: string) => {
    const canDelete = actorRole === 'super_admin' || actorRole === 'admin';
    if (!canDelete) {
      throw new AuthorizationError('Only admin or super admin can hard delete tickets.');
    }

    const deleted: string[] = [];
    const failed: { id: string; reason: string }[] = [];

    logger.info('Bulk ticket hard delete started', { count: ticketIds.length, actorId, actorRole });

    for (const id of ticketIds) {
      try {
        assertUuid(id, 'ticket id', ValidationError);

        const deletedTicket = await ticketModel.hardDelete(id);
        if (!deletedTicket) {
          failed.push({ id, reason: 'Ticket not found' });
          continue;
        }
        deleted.push(id);
      } catch (error: any) {
        failed.push({ id, reason: error?.message || 'Failed to delete ticket' });
      }
    }

    logger.info('Bulk ticket hard delete completed', {
      actorId,
      actorRole,
      requested: ticketIds.length,
      deleted: deleted.length,
      failed: failed.length,
    });

    return {
      requested: ticketIds.length,
      deleted: deleted.length,
      failed,
    };
  };
};

export default bulkDeleteTicketsUsecase;
