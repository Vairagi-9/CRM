const deleteTicketAttachmentUsecase = ({
  ticketModel,
  documentModel,
  NotFoundError,
  AuthorizationError,
  ValidationError,
  Database,
  deleteS3Object,
  cacheDel,
  logger,
}: any) => {
  return async (ticketId: string, attachment: string, userId: string, userRole: string, userPermissions: string[]) => {
    try {
      const normalizedAttachment = typeof attachment === 'string' ? attachment.trim() : '';

      if (!normalizedAttachment) {
        throw new ValidationError('attachment is required');
      }

      const ticket = await ticketModel.findById(ticketId);

      if (!ticket) {
        throw new NotFoundError('Ticket');
      }

      const canManageAll =
        userRole === 'super_admin' ||
        userRole === 'admin' ||
        userPermissions.includes('ticket:update:all') ||
        userPermissions.includes('ticket:manage') ||
        userPermissions.includes('*');

      const isScopedUser = ticket.assigned_to === userId || ticket.created_by === userId;
      const canDeleteScopedAttachment =
        userPermissions.includes('ticket:attachment:delete') ||
        userPermissions.includes('ticket:update:assigned') ||
        userPermissions.includes('*');

      if (!canManageAll && !(canDeleteScopedAttachment && isScopedUser)) {
        throw new AuthorizationError('You do not have permission to delete this attachment.');
      }

      if (!ticket.attachments.includes(normalizedAttachment)) {
        throw new NotFoundError('Attachment');
      }

      const linkedDocument = await documentModel.findByTicketIdAndPath(ticketId, normalizedAttachment);
      const nextAttachments = ticket.attachments.filter((item: string) => item !== normalizedAttachment);

      const transaction = await Database.beginTransaction();
      try {
        await Database.query(
          `UPDATE tickets
           SET attachments = $1,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $2`,
          [nextAttachments, ticketId],
          transaction
        );

        if (linkedDocument) {
          await documentModel.markDeleted(linkedDocument.id, transaction);
        }

        await Database.commitTransaction(transaction);
      } catch (error) {
        await Database.rollbackTransaction(transaction);
        throw error;
      }

      if (linkedDocument) {
        await deleteS3Object(linkedDocument.file_path);
      }

      await cacheDel(`ticket:${ticketId}`);

      logger.info('Ticket attachment deleted successfully', {
        ticketId,
        attachment: normalizedAttachment,
        deletedDocumentId: linkedDocument?.id ?? null,
        userId,
      });

      return ticketModel.findById(ticketId);
    } catch (error: any) {
      throw error;
    }
  };
};

export default deleteTicketAttachmentUsecase;
