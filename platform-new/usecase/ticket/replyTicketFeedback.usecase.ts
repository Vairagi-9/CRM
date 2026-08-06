import { assertUuid } from './helpers';

const replyTicketFeedbackUsecase = ({
  ticketModel,
  NotFoundError,
  AuthorizationError,
  ValidationError,
  ConflictError,
  logger,
}: any) => {
  return async (
    id: string,
    data: any,
    userId: string,
    userRole: string,
    userPermissions: string[]
  ) => {
    try {
      assertUuid(id, 'id', ValidationError);

      const canReply =
        userRole === 'super_admin' ||
        userRole === 'admin' ||
        userPermissions.includes('ticket:feedback:reply') ||
        userPermissions.includes('ticket:manage') ||
        userPermissions.includes('*');

      if (!canReply) {
        throw new AuthorizationError('Only admin or super admin can reply to feedback');
      }

      const ticket = await ticketModel.findById(id);
      if (!ticket) {
        logger.warn('Ticket not found for feedback reply', { ticketId: id, userId });
        throw new NotFoundError('Ticket');
      }

      if (!ticket.feedback) {
        throw new ValidationError('Feedback does not exist for this ticket');
      }

      if (ticket.feedback?.company_reply) {
        throw new ConflictError('Company reply already added for this ticket');
      }

      const message = String(data?.message ?? '').trim();
      if (!message) {
        throw new ValidationError('message is required');
      }
      if (message.length > 5000) {
        throw new ValidationError('message must be at most 5000 characters');
      }

      const replyPayload = {
        message,
        created_at: new Date().toISOString(),
        created_by: userId,
      };

      const updated = await ticketModel.replyFeedback(id, replyPayload);
      if (!updated) {
        throw new ConflictError('Company reply already added for this ticket');
      }

      logger.info('Ticket feedback reply added', { ticketId: id, userId });
      return updated;
    } catch (error: any) {
      throw error;
    }
  };
};

export default replyTicketFeedbackUsecase;

