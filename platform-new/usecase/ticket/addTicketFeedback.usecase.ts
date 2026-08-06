import { assertUuid } from './helpers';

const addTicketFeedbackUsecase = ({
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

      const ticket = await ticketModel.findById(id);
      if (!ticket) {
        logger.warn('Ticket not found for feedback', { ticketId: id, userId });
        throw new NotFoundError('Ticket');
      }

      const canManageAny =
        userRole === 'super_admin' ||
        userRole === 'admin' ||
        userPermissions.includes('ticket:manage') ||
        userPermissions.includes('*');

      if (!canManageAny && ticket.created_by !== userId) {
        throw new AuthorizationError('You can only submit feedback for your own ticket');
      }

      if (!['resolved', 'closed'].includes(String(ticket.status))) {
        throw new ValidationError('Feedback can be added only for resolved or closed tickets');
      }

      if (ticket.feedback) {
        throw new ConflictError('Feedback already submitted for this ticket');
      }

      const rating = Number(data?.rating);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        throw new ValidationError('rating must be an integer between 1 and 5');
      }

      let description: string | null = null;
      if (data?.description !== undefined && data?.description !== null) {
        description = String(data.description).trim();
        if (!description.length) {
          description = null;
        }
        if (description && description.length > 5000) {
          throw new ValidationError('description must be at most 5000 characters');
        }
      }

      const feedbackPayload = {
        rating,
        description,
        created_at: new Date().toISOString(),
      };

      const updated = await ticketModel.addFeedback(id, feedbackPayload);
      if (!updated) {
        throw new ConflictError('Feedback already submitted for this ticket');
      }

      logger.info('Ticket feedback added', { ticketId: id, userId });
      return updated;
    } catch (error: any) {
      throw error;
    }
  };
};

export default addTicketFeedbackUsecase;
