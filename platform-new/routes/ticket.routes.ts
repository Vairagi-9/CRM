import { Router } from 'express';
import { authenticate, validate, isAuthorized, isAuthorizedAny } from '../middleware';
import {
  createTicket,
  getTicketById,
  getTicketHistory,
  listTickets,
  updateTicket,
  deleteTicket,
  deleteTicketAttachment,
  getTicketStatistics,
  bulkUpdateTickets,
  bulkDeleteTickets,
  reassignTicket,
  createTicketForRaptor,
  updateTicketForIntellisolar
} from '../controller/ticket';
import {
  createTicketEntity,
  updateTicketEntity,
  ticketIdEntity,
  ticketFiltersEntity,
  bulkOperationEntity,
  deleteTicketAttachmentEntity,
  createTicketForRaptorEntity,
  updateTicketOfIntellisolarEntity,
  addTicketFeedbackEntity,
  replyTicketFeedbackEntity
} from '../entities/ticket';

const router = Router();

router.use(authenticate);

router.get('/ticketStatistics',
  validate(ticketFiltersEntity),
  getTicketStatistics
);

router.get('/allTickets',
  isAuthorizedAny(['ticket:read:all', 'ticket:read:assigned', 'ticket:read:own', 'ticket:manage']),
  validate(ticketFiltersEntity),
  listTickets
);

router.post('/createTicket',
  isAuthorized('ticket:create'),
  validate(createTicketEntity),
  createTicket
);

router.get('/getTicket/:id',
  validate(ticketIdEntity),
  getTicketById
);

router.get('/getTicketHistory/:id',
  validate(ticketIdEntity),
  getTicketHistory
);

router.patch('/updateTicket/:id',
  isAuthorizedAny(['ticket:update:all', 'ticket:update:assigned', 'ticket:manage', 'ticket:status:resolved:close']),
  validate([...ticketIdEntity, ...updateTicketEntity]),
  updateTicket
);

router.patch('/reassignTicket/:id',
  isAuthorizedAny(['ticket:update:all', 'ticket:update:assigned', 'ticket:manage']),
  validate([...ticketIdEntity, ...updateTicketEntity]),
  reassignTicket
);

router.delete('/deleteTicketAttachment/:id',
  isAuthorizedAny(['ticket:attachment:delete', 'ticket:update:all', 'ticket:manage']),
  validate([...ticketIdEntity, ...deleteTicketAttachmentEntity]),
  deleteTicketAttachment
);

router.post('/bulkUpdateTickets',
  isAuthorizedAny(['ticket:update:all', 'ticket:manage']),
  validate([...bulkOperationEntity, ...updateTicketEntity]),
  bulkUpdateTickets
);

router.post('/bulkDeleteTickets',
  isAuthorizedAny(['ticket:delete:all', 'ticket:delete', 'ticket:manage']),
  validate(bulkOperationEntity),
  bulkDeleteTickets
);

router.delete('/deleteTicket/:id',
  isAuthorizedAny(['ticket:delete:all', 'ticket:delete', 'ticket:manage']),
  validate(ticketIdEntity),
  deleteTicket
);

router.post('/createTicketForRaptor',
  isAuthorized(['sync:intellisolar:ticket:create']),
  validate(createTicketForRaptorEntity),
  createTicketForRaptor
);

router.patch('/updateTicketOfIntellisolar/:ticket_id',
  isAuthorized(['sync:intellisolar:ticket:update']),
  validate(updateTicketOfIntellisolarEntity),
  updateTicketForIntellisolar
)

  
export default router;
                                                              
