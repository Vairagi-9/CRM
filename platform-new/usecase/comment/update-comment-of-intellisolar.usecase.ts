const updateCommentOfIntellisolarUsecaseFactory = ({
  commentModel,
  NotFoundError,
  ValidationError,
  logger,
}: any) => {
  return async (data: Record<string, any>, user: { id: string }) => {
    const commentId = typeof data.comment_id === 'string' ? data.comment_id.trim() : '';
    const existingComment = commentId ? await commentModel.findById(commentId) : null;

    if (!existingComment) {
      logger.warn('No CRM comment found for intellisolar comment sync', { commentId });
      throw new NotFoundError(`No CRM comment found for comment_id '${commentId}'. It must be synced/created first.`);
    }

    const updateData: Record<string, any> = {};

    if ('comment' in data) {
      updateData.comment = typeof data.comment === 'string' ? data.comment.trim() || null : data.comment ?? null;
    }
    
    if (Object.keys(updateData).length === 0) {
      return existingComment;
    }

    updateData.updated_by = user.id;

    const updatedComment = await commentModel.update(commentId, updateData);

    if (!updatedComment) {
      throw new ValidationError('Failed to update comment.');
    }

    logger.info('CRM comment synced from Intellisolar update', { commentId, fields: Object.keys(updateData) });
    return updatedComment;
  };
};

export default updateCommentOfIntellisolarUsecaseFactory;
