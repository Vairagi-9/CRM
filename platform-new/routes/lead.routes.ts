import { Router } from "express";
import { authenticate, validate, isAuthorized, isAuthorizedAny } from "../middleware";
import { listLeads, transferFileContactsToLead, updateLead, getLeadById, bulkDeleteLeads } from "../controller/lead";
import { leadFiltersEntity, transferFileContactsToLeadEntity, updateLeadEntity, leadIdEntity, bulkDeleteLeadsEntity } from "../entities/lead";

const router = Router();
router.use(authenticate);

router.get(
  "/",
  isAuthorizedAny(['lead:read:all', 'lead:read:accessible', 'lead:read:own', 'lead:read:assigned', 'lead:manage']),
  validate(leadFiltersEntity),
  listLeads,
);

router.get(
  "/:id",
  isAuthorizedAny(['lead:read:all', 'lead:read:accessible', 'lead:read:own', 'lead:read:assigned', 'lead:manage']),
  validate(leadIdEntity),
  getLeadById,
);

router.patch(
  "/:id",
  isAuthorizedAny(['lead:update:all', 'lead:update:accessible', 'lead:update:own', 'lead:manage']),
  validate(updateLeadEntity),
  updateLead,
);

// Transfer contacts (file_contact, organization, my_contact) to leads
router.post(
  "/transfer",
  isAuthorizedAny(['lead:create','lead:update:all', 'lead:update:accessible', 'lead:update:own', 'lead:manage']),
  validate(transferFileContactsToLeadEntity),
  transferFileContactsToLead,
);

// Bulk delete leads (explicit permission required)
router.delete(
  "/bulk-delete",
  isAuthorized('contact:or:delete'),
  validate(bulkDeleteLeadsEntity),
  bulkDeleteLeads,
);

export default router;
