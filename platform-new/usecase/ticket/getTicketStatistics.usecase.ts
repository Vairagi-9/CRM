const STATUSES = ['open', 'in_progress', 'on_hold', 'resolved', 'closed'];
const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
const DEPARTMENTS = ['sales', 'installation', 'technical', 'after_sales_support', 'account_finance', 'management', 'other'];

const getTicketStatisticsUsecase = ({ ticketModel, logger }: any) => {
  return async (userId: string, userRole: string, userPermissions: string[], projectId?: string) => {
    logger.info('Fetching ticket statistics', { userId, projectId });

    const filters: any = { limit: 5000 };

    if (projectId) filters.project_id = projectId;

    const canReadAll =
      userRole === 'super_admin' ||
      userPermissions.includes('*') ||
      userPermissions.includes('ticket:manage') ||
      userPermissions.includes('ticket:read:all');
    const canReadScoped =
      canReadAll ||
      userPermissions.includes('ticket:read:assigned') ||
      userPermissions.includes('ticket:read:own');

    if (!canReadScoped) {
      logger.warn('User lacks ticket read permissions, returning empty statistics', { userId });
      return {
        total: 0,
        byStatus: Object.fromEntries(STATUSES.map((s) => [s, 0])),
        byPriority: Object.fromEntries(PRIORITIES.map((p) => [p, 0])),
        byDepartment: Object.fromEntries(DEPARTMENTS.map((d) => [d, 0])),
        overdue: 0,
      };
    }

    if (!canReadAll) {
      filters.for_user_id = userId;
    }

    const { tickets } = await ticketModel.findAll(filters);

    const statistics: any = {
      total: tickets.length,
      byStatus: {},
      byPriority: {},
      byDepartment: {},
      overdue: 0,
    };

    STATUSES.forEach((s) => (statistics.byStatus[s] = 0));
    PRIORITIES.forEach((p) => (statistics.byPriority[p] = 0));
    DEPARTMENTS.forEach((d) => (statistics.byDepartment[d] = 0));

    for (const ticket of tickets) {
      statistics.byStatus[ticket.status] = (statistics.byStatus[ticket.status] ?? 0) + 1;
      statistics.byPriority[ticket.priority] = (statistics.byPriority[ticket.priority] ?? 0) + 1;
      statistics.byDepartment[ticket.department] = (statistics.byDepartment[ticket.department] ?? 0) + 1;

      const isTerminal = ticket.status === 'resolved' || ticket.status === 'closed';
      if (!isTerminal && ticket.due_date) {
        if (new Date(ticket.due_date) < new Date()) statistics.overdue++;
      }
    }

    logger.info('Ticket statistics computed', { userId, total: statistics.total, overdue: statistics.overdue });
    return statistics;
  };
};

export default getTicketStatisticsUsecase;
