import { Database } from '../../config/db';
import { cacheGet, cacheSet, cacheDel } from '../../config/redis';
import { v7 as uuidv7 } from 'uuid';
import { getPaginationMeta } from '../../utils/pagination';
import { logger } from '../../utils/logger';
import { NotFoundError, AuthorizationError, ValidationError, ConflictError, AppError } from '../../utils/errors';
import { deleteS3Object } from '../../utils/s3';
import makeTicketModelFactory from '../../models/ticket.model';
import { userModel, documentModel, projectModel } from '../../models';
import { sendNotificationsUsecase } from '../notification';
import createTicketUsecaseFactory from './createTicket.usecase';
import getTicketByIdUsecaseFactory from './getTicketById.usecase';
import getTicketHistoryUsecaseFactory from './getTicketHistory.usecase';
import listTicketsUsecaseFactory from './listTickets.usecase';
import updateTicketUsecaseFactory from './updateTicket.usecase';
import deleteTicketUsecaseFactory from './deleteTicket.usecase';
import getTicketStatisticsUsecaseFactory from './getTicketStatistics.usecase';
import bulkUpdateTicketsUsecaseFactory from './bulkUpdateTickets.usecase';
import bulkDeleteTicketsUsecaseFactory from './bulkDeleteTickets.usecase';
import deleteTicketAttachmentUsecaseFactory from './deleteTicketAttachment.usecase';
import reassignTicketUsecaseFactory from './reassignTicket.usecase';
import createTicketForRaptorUsecaseFactory from './create-ticket-for-raptor.usecase';
import updateTicketOfIntellisolarUsecaseFactory from "./update-ticket-of-intellisolar";


const ticketModel = makeTicketModelFactory({ Database, uuidv7, cacheGet, cacheSet, cacheDel });

const shared = {
  ticketModel,
  projectModel,
  userModel,
  sendNotificationsUsecase,
  NotFoundError,
  AuthorizationError,
  ValidationError,
  ConflictError,
  AppError,
  logger,
};

export const createTicketUsecase = createTicketUsecaseFactory(shared);
export const getTicketByIdUsecase = getTicketByIdUsecaseFactory(shared);
export const getTicketHistoryUsecase = getTicketHistoryUsecaseFactory(shared);
export const listTicketsUsecase = listTicketsUsecaseFactory({ ticketModel, getPaginationMeta, logger });
export const updateTicketUsecase = updateTicketUsecaseFactory(shared);
export const deleteTicketUsecase = deleteTicketUsecaseFactory(shared);
export const getTicketStatisticsUsecase = getTicketStatisticsUsecaseFactory({ ticketModel, logger });
export const bulkUpdateTicketsUsecase = bulkUpdateTicketsUsecaseFactory({ ...shared, updateTicketUsecase });
export const bulkDeleteTicketsUsecase = bulkDeleteTicketsUsecaseFactory(shared);
export const reassignTicketUsecase = reassignTicketUsecaseFactory(shared);
export const deleteTicketAttachmentUsecase = deleteTicketAttachmentUsecaseFactory({
  ...shared,
  documentModel,
  Database,
  deleteS3Object,
  cacheDel,
});
export const createTicketForRaptorUsecase = createTicketForRaptorUsecaseFactory(shared);
export const updateTicketOfIntellisolarUsecase: any = updateTicketOfIntellisolarUsecaseFactory(shared);
