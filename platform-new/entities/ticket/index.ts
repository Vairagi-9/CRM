import { ExpressValidatorWrapper } from '../validator/express-validator-wrapper';
import createTicketEntityFactory from './createTicket.entity';
import updateTicketEntityFactory from './updateTicket.entity';
import ticketIdEntityFactory from './ticketId.entity';
import ticketFiltersEntityFactory from './ticketFilters.entity';
import bulkOperationEntityFactory from './bulkOperation.entity';
import deleteTicketAttachmentEntityFactory from './deleteTicketAttachment.entity';
import addTicketFeedbackEntityFactory from './addTicketFeedback.entity';
import replyTicketFeedbackEntityFactory from './replyTicketFeedback.entity';
import createTicketForRaptorEntityFactory from "./createTicketForRaptor.entity";
import updateTicketOfIntellisolarEntityFactory from "./update-ticket-of-intellisolar.entity";
 
const ExpressValidator = ExpressValidatorWrapper;

export const createTicketEntity = createTicketEntityFactory(ExpressValidator);
export const updateTicketEntity = updateTicketEntityFactory(ExpressValidator);
export const ticketIdEntity = ticketIdEntityFactory(ExpressValidator);
export const ticketFiltersEntity = ticketFiltersEntityFactory(ExpressValidator);
export const bulkOperationEntity = bulkOperationEntityFactory(ExpressValidator);
export const deleteTicketAttachmentEntity = deleteTicketAttachmentEntityFactory(ExpressValidator);
export const addTicketFeedbackEntity = addTicketFeedbackEntityFactory(ExpressValidator);
export const replyTicketFeedbackEntity = replyTicketFeedbackEntityFactory(ExpressValidator);
export const createTicketForRaptorEntity = createTicketForRaptorEntityFactory(ExpressValidator);
export const updateTicketOfIntellisolarEntity = updateTicketOfIntellisolarEntityFactory(ExpressValidator);
