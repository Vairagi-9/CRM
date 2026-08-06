const EDIT_WINDOW_MS = 5 * 60 * 1000;

const updateCommentUsecase = ({
  commentModel,
  AuthorizationError,
  NotFoundError,
  ValidationError,
  logger,
}: any) => {
  return async (id: string, data: any, userId: string, userPermissions: string[] = []) => {
    const hasCommentField = Object.prototype.hasOwnProperty.call(data || {}, 'comment');
    const hasAudioField = Object.prototype.hasOwnProperty.call(data || {}, 'audio');
    const hasFilesField = Object.prototype.hasOwnProperty.call(data || {}, 'files');
    const commentText = typeof data.comment === 'string' ? data.comment.trim() : '';

    if (!commentText && !hasAudioField && !hasFilesField) {
      throw new ValidationError('Provide comment text or audio removal');
    }

    const existingComment = await commentModel.findById(id);

    if (!existingComment) {
      logger.warn('Comment not found for update', { commentId: id, userId });
      throw new NotFoundError('Comment');
    }

    const canManage =
      userPermissions.includes('*') ||
      userPermissions.includes('comment:manage');

    const canUpdateOwn = userPermissions.includes('comment:update:own');
    const isOwner = existingComment.created_by === userId;

    if (!canManage) {
      if (!canUpdateOwn || !isOwner) {
        logger.warn('Unauthorized comment update attempt', {
          commentId: id,
          userId,
          createdBy: existingComment.created_by,
        });
        throw new AuthorizationError('You do not have permission to update this comment');
      }

      const createdAtMs = new Date(existingComment.created_at).getTime();
      const isWithinEditWindow = !Number.isNaN(createdAtMs) && (Date.now() - createdAtMs) <= EDIT_WINDOW_MS;

      if (!isWithinEditWindow) {
        throw new AuthorizationError('Comments can only be updated within 5 minutes of creation');
      }
    }

    if (hasAudioField && data.audio !== null) {
      throw new ValidationError('Audio cannot be updated after comment creation. Delete it instead.');
    }

    const updatePayload: Record<string, any> = {
      updated_by: userId,
    };

    if (hasCommentField) {
      updatePayload.comment = commentText || null;
    }

    if (hasAudioField) {
      updatePayload.audio = null;
    }

    if (hasFilesField) {
      updatePayload.files = Array.isArray(data.files) ? data.files : null;
    }

    const updatedComment = await commentModel.update(id, updatePayload);

    if (!updatedComment) {
      logger.warn('Comment not found after update', { commentId: id, userId });
      throw new NotFoundError('Comment');
    }

    logger.info('Comment updated successfully', {
      commentId: id,
      userId,
      managedUpdate: canManage,
    });

    return updatedComment;
  };
};

export default updateCommentUsecase;
