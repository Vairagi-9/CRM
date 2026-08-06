const updateTicketOfItellisolarController = ({updateTicketOfIntellisolarUsecase,ApiResponseHandler, asyncHandler, logger }:any)=>{
    return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;

    logger.info('PATCH /api/updateTicketOfIntellisolar - update ticket request', { userId: user.id, role: user.role, requestId: res.locals.requestId });

    const ticket = await updateTicketOfIntellisolarUsecase(req.params.ticket_id, req.body, {
      id: user.id
    });

    logger.info('PATCH /api/updateTicketOfIntellisolar - ticket updated ', { ticketId: ticket?.id, userId: user.id, requestId: res.locals.requestId });
    return ApiResponseHandler.success(res, ticket, 'Ticket updated successfully');
  });
};

export default updateTicketOfItellisolarController;


