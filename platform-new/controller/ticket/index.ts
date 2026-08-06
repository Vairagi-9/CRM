import { ApiResponseHandler } from '../../utils/apiResponse';
import { getPaginationParams } from '../../utils/pagination';
import { asyncHandler } from '../../utils/asyncHandler';
import { logger } from '../../utils/logger';
import * as ticketUsecase from '../../usecase/ticket';

import createTicketController from './createTicket.controller';
import getTicketByIdController from './getTicketById.controller';
import getTicketHistoryController from './getTicketHistory.controller';
import listTicketsController from './listTickets.controller';
import updateTicketController from './updateTicket.controller';
import deleteTicketController from './deleteTicket.controller';
import deleteTicketAttachmentController from './deleteTicketAttachment.controller';
import getTicketStatisticsController from './getTicketStatistics.controller';
import bulkUpdateTicketsController from './bulkUpdateTickets.controller';
import bulkDeleteTicketsController from './bulkDeleteTickets.controller';
import reassignTicketController from './reassignTicket.controller';
import createTicketForRaptorController from "./create-ticket-for-raptor.controller";
import updateTicketOfIntellisolarController from "./update-ticket-of-intellisolar.controller";

const dependencies = {
  ...ticketUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
  logger,
};

export const createTicket = createTicketController(dependencies);
export const getTicketById = getTicketByIdController(dependencies);
export const getTicketHistory = getTicketHistoryController(dependencies);
export const listTickets = listTicketsController(dependencies);
export const updateTicket = updateTicketController(dependencies);
export const deleteTicket = deleteTicketController(dependencies);
export const deleteTicketAttachment = deleteTicketAttachmentController(dependencies);
export const getTicketStatistics = getTicketStatisticsController(dependencies);
export const bulkUpdateTickets = bulkUpdateTicketsController(dependencies);
export const bulkDeleteTickets = bulkDeleteTicketsController(dependencies);
export const reassignTicket = reassignTicketController(dependencies);
export const createTicketForRaptor = createTicketForRaptorController(dependencies);
export const updateTicketForIntellisolar = updateTicketOfIntellisolarController(dependencies);
