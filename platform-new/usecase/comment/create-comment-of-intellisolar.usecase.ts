const createCommentOfIntellisolarUsecaseFactory = ({
  commentModel,
  ticketModel,
  NotFoundError,
  ValidationError,
  logger,
}: any) => {
  return async (data: Record<string, any>, user: { id: string }) => {
    const ticketId = typeof data.entity_id === 'string' ? data.entity_id.trim() : '';
    const ticket = await ticketModel.findOne({ where: { ticket_id: ticketId } });

    if (!ticket) {
      logger.warn('No CRM ticket found for intellisolar comment sync', { ticketId });
      throw new NotFoundError(`No CRM ticket found for ticket_id '${ticketId}'. It must be synced/created first.`);
    }

    const commentId = typeof data.comment_id === 'string' ? data.comment_id.trim() : '';
    if (!commentId) {
      throw new ValidationError('comment_id is required.');
    }

    const existingComment = await commentModel.findById(commentId);
    if (existingComment) {
      return existingComment;
    }

    const comment = typeof data.comment === 'string' ? data.comment.trim() : '';
    const hasAudio = data.audio && typeof data.audio === 'object' && !Array.isArray(data.audio);
    const files = Array.isArray(data.attachments_ids) ? data.attachments_ids : null;

    if (!comment && !hasAudio && (!files || files.length === 0)) {
      throw new ValidationError('Provide comment text, audio, or files.');
    }

    const createdComment = await commentModel.create({
      id: commentId,
      entity_name: 'ticket',
      entity_id: ticket.id,
      comment: comment || null,
      audio: hasAudio ? data.audio : null,
      files,
      created_by: user.id,
    });

    if (!createdComment) {
      throw new ValidationError('Failed to create comment.');
    }

    logger.info('CRM comment synced from Intellisolar create', { ticketId, commentId });
    return createdComment;
  };
};

export default createCommentOfIntellisolarUsecaseFactory;
