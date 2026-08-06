import { syncTicketUpdateToIntellisolar } from '../../utils/intellisolarSync';

const updateTicketController = ({ updateTicketUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const { id } = req.params;

    logger.info('PATCH /api/updateTicket/:id - update ticket request', { ticketId: id, userId: user.id, role: user.role, requestId: res.locals.requestId });

    const ticket = await updateTicketUsecase(id, req.body, user.id, user.role, user.permissions);

    if (ticket?.ticket_id) {
      try {
        await syncTicketUpdateToIntellisolar(ticket.ticket_id, req.body);
      } catch (syncError) {
        logger.error('Failed to sync CRM ticket update to Intellisolar', {
          ticketId: id,
          intellisolarTicketId: ticket.ticket_id,
          error: syncError instanceof Error ? syncError.message : String(syncError),
        });
      }
    }

    logger.info('PATCH /api/updateTicket/:id - ticket updated', { ticketId: id, userId: user.id, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, ticket, 'Ticket updated successfully');
  });
};

export default updateTicketController;
