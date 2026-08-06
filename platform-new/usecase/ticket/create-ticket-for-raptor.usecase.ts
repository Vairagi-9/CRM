const createTicketForRaptorUsecaseFactory = ({
  ticketModel,
  projectModel,
  userModel,
  AppError,
  sendNotificationsUsecase,
  ValidationError,
  logger,
}: any) => {
  return async (data: any, user: { id: string; role?: string; permissions?: string[] }) => {
    try {
      const userId = user?.id;
      const userPermissions = user?.permissions || [];

      const canCreate = userPermissions.includes('*') || (user.role === 'admin' && userPermissions.includes('ticket:create'));

      if(!canCreate){
        throw new AppError("You are not authorised.",403);
      }

      logger.info('Raptor ticket: loading project and assignee', {
        projectId: data.project_id,
        assigneeId: data.assigned_to,
        userId,
      });

      const [project, assigneeUser] = await Promise.all([
        projectModel.findById(data.project_id),
        userModel.getUserById(data.assigned_to),
      ]);


      if (!project) {
        throw new ValidationError('Project not found');
      }

      if (!assigneeUser) {
        throw new ValidationError('Assignee not found');
      }


      const ticket = await ticketModel.create({
        ticket_id: data.ticket_id,
        title:data.title,
        description:data.description,
        project_id:project.id,
        name:data.name,
        email:data.email,
        phone_number:data.phone_number,
        status: data.status || 'open',
        priority: data.priority || 'medium',
        attachments:data.attachments_ids ?? [],
        assigned_to: assigneeUser.id,
        created_by: userId
      });

      if (!ticket) {
        throw new ValidationError('Failed to create ticket');
      }

      logger.info('Raptor ticket: ticket record created', { ticketId: ticket.id, userId });

      if (ticket.project_id) {
        // Push delivery must never keep the API response open. Any delivery
        // failure is logged independently and does not affect ticket creation.
        void sendNotificationsUsecase({
          userIds: [assigneeUser.id],
          title: 'Ticket Created',
          body: `A new ticket for ${project.name} has been assigned to you.`,
          data: {
            type: 'ticket_created',
            ticketId: ticket.id,
            projectId: ticket.project_id
          }
        }).catch((error: unknown) => {
          logger.error('Raptor ticket: notification delivery failed', {
            ticketId: ticket.id,
            error: error instanceof Error ? error.message : String(error),
          });
        });
      }

      return ticket;
    } catch (error: any) {
      throw error;
    }
  };
};

export default createTicketForRaptorUsecaseFactory;
