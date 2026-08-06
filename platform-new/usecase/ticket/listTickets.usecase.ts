import { buildTicketStatusTiming } from './helpers';

const EMPTY_STATUS_COUNTS = {
  open: 0,
  in_progress: 0,
  on_hold: 0,
  resolved: 0,
  closed: 0,
};

const listTicketsUsecase = ({ ticketModel, getPaginationMeta, logger }: any) => {
  return async (filters: any, userId: string, userRole: string, userPermissions: string[] = []) => {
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
      logger.warn('User lacks ticket read permissions, returning empty list', { userId });
      const requestedPage = Math.max(Number(filters.page ?? 1), 1);
      const requestedLimit = Math.min(Math.max(Number(filters.limit ?? 10), 1), 100);
      const pagination = getPaginationMeta(0, {
        page: requestedPage,
        limit: requestedLimit,
        sortBy: filters.sortBy ?? 'created_at',
        sortOrder: filters.sortOrder ?? 'desc',
      });
      return { tickets: [], pagination, statusCounts: EMPTY_STATUS_COUNTS };
    }

    const scopedFilters = { ...filters };
    if (!canReadAll) {
      scopedFilters.for_user_id = userId;
      // Enforce scoped visibility for assigned/own readers.
      delete scopedFilters.created_by;
      delete scopedFilters.assigned_to;
      delete scopedFilters.updated_by;
    }

    const { tickets, total, statusCounts = EMPTY_STATUS_COUNTS } = await ticketModel.findAll(scopedFilters);
    const ticketsWithMetrics = tickets.map((ticket: any) => ({
      ...ticket,
      status_metrics: buildTicketStatusTiming(ticket).summary,
    }));

    logger.info('Tickets fetched', {
      userId,
      total,
      page: scopedFilters.page ?? 1,
      scopedToUser: !canReadAll,
    });

    const requestedPage = Math.max(Number(filters.page ?? 1), 1);
    const requestedLimit = Math.min(Math.max(Number(filters.limit ?? 10), 1), 100);
    const pagination = getPaginationMeta(total, {
      page: requestedPage,
      limit: requestedLimit,
      sortBy: filters.sortBy ?? 'created_at',
      sortOrder: filters.sortOrder ?? 'desc',
    });

    return { tickets: ticketsWithMetrics, pagination, statusCounts };
  };
};

export default listTicketsUsecase;
