import { syncCommentCreateToIntellisolar } from '../../utils/intellisolarSync';

const createCommentController = ({ createCommentUsecase, ticketModel, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;

    logger.info('POST /api/comments - create comment request', {
      userId: user.id,
      role: user.role,
      requestId: res.locals.requestId,
    });

    const comment = await createCommentUsecase(req.body, {
      id: user.id,
      role: user.role,
      permissions: user.permissions,
    });

    if (comment?.entity_name === 'ticket') {
      const ticket = await ticketModel.findById(comment.entity_id);
      if (ticket?.ticket_id) {
        try {
          await syncCommentCreateToIntellisolar({
            comment_id: comment.id,
            entity_name: 'ticket',
            entity_id: ticket.ticket_id,
            comment: req.body.comment ?? null,
            audio: req.body.audio ?? null,
            attachments_ids: Array.isArray(req.body.files) ? req.body.files : null,
          });
        } catch (syncError) {
          logger.error('Failed to sync CRM comment create to Intellisolar', {
            commentId: comment.id,
            ticketId: comment.entity_id,
            intellisolarTicketId: ticket.ticket_id,
            error: syncError instanceof Error ? syncError.message : String(syncError),
          });
        }
      }
    }

    logger.info('POST /api/comments - comment created', {
      commentId: comment?.id,
      userId: user.id,
      requestId: res.locals.requestId,
    });

    return ApiResponseHandler.created(res, comment, 'Comment created successfully');
  });
};

export default createCommentController;
