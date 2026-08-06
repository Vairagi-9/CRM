const createTicketForRaptorController = ({createTicketForRaptorUsecase,ApiResponseHandler, asyncHandler, logger }:any)=>{
    return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;

    logger.info('POST /api/createTicketForRaptor - create ticket request', { userId: user.id, role: user.role, requestId: res.locals.requestId });

    const ticket = await createTicketForRaptorUsecase(req.body, {
      id: user.id,
      role: user.role,
      permissions: user.permissions,
    });

    logger.info('POST /api/createTicketForRaptor - ticket created', { ticketId: ticket?.id, userId: user.id, requestId: res.locals.requestId });
    return ApiResponseHandler.created(res, ticket, 'Ticket created successfully');
  });
};

export default createTicketForRaptorController;


