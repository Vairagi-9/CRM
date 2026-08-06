import { buildTicketStatusTiming } from './helpers';

const myTicketsUsecase = ({ ticketModel, getPaginationMeta, logger }: any) => {
  return async (filters: any, userId: string) => {
    // Enforce current-user scope for this endpoint regardless of role.
    const scopedFilters = {
      ...filters,
      for_user_id: userId,
    };

    delete scopedFilters.assigned_to;
    delete scopedFilters.created_by;

    const { tickets, total } = await ticketModel.findAll(scopedFilters);
    const ticketsWithMetrics = tickets.map((ticket: any) => ({
      ...ticket,
      status_metrics: buildTicketStatusTiming(ticket).summary,
    }));

    logger.info('My tickets fetched', {
      userId,
      total,
      page: scopedFilters.page ?? 1,
    });

    const requestedPage = Math.max(Number(scopedFilters.page ?? 1), 1);
    const requestedLimit = Math.min(Math.max(Number(scopedFilters.limit ?? 10), 1), 100);
    const pagination = getPaginationMeta(total, {
      page: requestedPage,
      limit: requestedLimit,
      sortBy: scopedFilters.sortBy ?? 'created_at',
      sortOrder: scopedFilters.sortOrder ?? 'desc',
    });

    return { tickets: ticketsWithMetrics, pagination };
  };
};

export default myTicketsUsecase;
