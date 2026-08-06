import { assertUuid } from './helpers';

const getTicketAttachmentUrlUsecase = ({
  ticketModel,
  createDownloadPresignedUrl,
  NotFoundError,
  ValidationError,
  logger,
}: any) => {
  return async (
    ticketId: string,
    attachmentPath: string,
    userId: string,
    _userRole: string,
    _userPermissions: string[]
  ) => {
    assertUuid(ticketId, 'id', ValidationError);

    const normalizedPath = typeof attachmentPath === 'string' ? attachmentPath.trim() : '';
    if (!normalizedPath) {
      throw new ValidationError('attachment path is required');
    }

    const ticket = await ticketModel.findById(ticketId);

    if (!ticket) {
      logger.warn('Ticket not found for attachment preview', { ticketId, userId });
      throw new NotFoundError('Ticket');
    }

    const ticketAttachments = Array.isArray(ticket.attachments) ? ticket.attachments : [];
    if (!ticketAttachments.includes(normalizedPath)) {
      logger.warn('Attachment path does not belong to ticket', { ticketId, userId, attachmentPath: normalizedPath });
      throw new NotFoundError('Attachment');
    }

    const downloadUrl = await createDownloadPresignedUrl(normalizedPath);

    logger.info('Generated ticket attachment URL', { ticketId, userId, attachmentPath: normalizedPath });
    return { downloadUrl, path: normalizedPath };
  };
};

export default getTicketAttachmentUrlUsecase;
