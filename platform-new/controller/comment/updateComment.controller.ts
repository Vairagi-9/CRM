import { syncCommentUpdateToIntellisolar } from '../../utils/intellisolarSync';

const updateCommentController = ({ updateCommentUsecase, ticketModel, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info('PATCH /api/comments/:id - update comment request', {
      commentId: id,
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    const comment = await updateCommentUsecase(id, req.body, user.id, user.permissions);

    if (comment?.entity_name === 'ticket') {
      const ticket = await ticketModel.findById(comment.entity_id);
      if (ticket?.ticket_id) {
        try {
          await syncCommentUpdateToIntellisolar({
            comment_id: comment.id,
            ...(Object.prototype.hasOwnProperty.call(req.body, 'comment') ? { comment: req.body.comment } : {}),
            ...(Object.prototype.hasOwnProperty.call(req.body, 'audio') ? { audio: req.body.audio } : {}),
            ...(Object.prototype.hasOwnProperty.call(req.body, 'files') ? { attachments_ids: req.body.files } : {}),
          });
        } catch (syncError) {
          logger.error('Failed to sync CRM comment update to Intellisolar', {
            commentId: comment.id,
            ticketId: comment.entity_id,
            intellisolarTicketId: ticket.ticket_id,
            error: syncError instanceof Error ? syncError.message : String(syncError),
          });
        }
      }
    }

    logger.info('PATCH /api/comments/:id - comment updated', {
      commentId: id,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.success(res, comment, 'Comment updated successfully');
  });
};

export default updateCommentController;
