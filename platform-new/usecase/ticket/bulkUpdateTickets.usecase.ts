const bulkUpdateTicketsUsecase = ({ updateTicketUsecase, ValidationError, logger }: any) => {
  return async (ticketIds: string[], updates: any, actorId: string, actorRole: string, permissions: string[]) => {
    if (!updates || !Object.keys(updates).length) {
      throw new ValidationError('No update fields provided for bulk update');
    }

    const updated: string[] = [];
    const failed: { id: string; reason: string }[] = [];

    logger.info('Bulk ticket update started', { count: ticketIds.length, actorId });

    for (const id of ticketIds) {
      try {
        await updateTicketUsecase(id, updates, actorId, actorRole, permissions);
        updated.push(id);
      } catch (error: any) {
        failed.push({ id, reason: error?.message || 'Failed to update ticket' });
      }
    }

    logger.info('Bulk ticket update completed', {
      actorId,
      requested: ticketIds.length,
      updated: updated.length,
      failed: failed.length,
    });

    return {
      requested: ticketIds.length,
      updated: updated.length,
      failed,
    };
  };
};

export default bulkUpdateTicketsUsecase;
