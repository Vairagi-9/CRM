import { Router } from "express";
import { authenticate, validate, isAuthorizedAny, contactImportLimiter } from "../middleware";
import contactImportUpload from "../utils/contactImportUpload";
import {
  createContact,
  getContactById,
  listContacts,
  updateContact,
  getContactsCount,
  getContactSummary,
  importContacts,
  deleteContacts,
} from "../controller/contact";
import {
  createContactEntity,
  updateContactEntity,
  contactIdEntity,
  contactFiltersEntity,
  deleteContactEntity,
} from "../entities/contact";

const router = Router();
const withMyContactType = (req: any, _res: any, next: any) => {
  req.query = {
    ...req.query,
    contact_type: "my_contact",
  };

  next();
};

router.use(authenticate);

// GET /api/contacts/summary
router.get(
  "/summary",
  isAuthorizedAny(["contact:read", "contact:read:assigned", "contact:manage"]),
  validate(contactFiltersEntity),
  getContactSummary,
);

// GET /api/contacts
router.get(
  "/",
  isAuthorizedAny(["contact:read", "contact:read:assigned", "contact:manage"]),
  validate(contactFiltersEntity),
  listContacts,
);

// GET /api/contacts/my
router.get(
  "/my",
  isAuthorizedAny(["contact:read", "contact:read:assigned", "contact:manage"]),
  withMyContactType,
  validate(contactFiltersEntity),
  listContacts,
);

// GET /api/contacts/count
router.get(
  "/count",
  isAuthorizedAny(["contact:read", "contact:read:assigned", "contact:manage"]),
  validate(contactFiltersEntity),
  getContactsCount,
);

// GET /api/contacts/my/count
router.get(
  "/my/count",
  isAuthorizedAny(["contact:read", "contact:read:assigned", "contact:manage"]),
  withMyContactType,
  validate(contactFiltersEntity),
  getContactsCount,
);

// GET /api/contacts/my/summary
router.get(
  "/my/summary",
  isAuthorizedAny(["contact:read", "contact:read:assigned", "contact:manage"]),
  withMyContactType,
  validate(contactFiltersEntity),
  getContactSummary,
);

// POST /api/contacts
router.post(
  "/",
  isAuthorizedAny(["contact:create", "contact:manage"]),
  validate(createContactEntity),
  createContact,
);

// POST /api/contacts/import
router.post(
  "/import",
  isAuthorizedAny(["contact:create", "contact:manage"]),
  contactImportLimiter,
  contactImportUpload.single("file"),
  importContacts,
);

// DELETE /api/contacts/bulk-delete
router.delete(
  "/bulk-delete",
  isAuthorizedAny(["contact:delete", "contact:or:delete", "contact:manage"]),
  validate(deleteContactEntity),
  deleteContacts,
);

// GET /api/contacts/:id
router.get(
  "/:id",
  isAuthorizedAny(["contact:read", "contact:read:assigned", "contact:manage"]),
  validate([...contactIdEntity, ...contactFiltersEntity]),
  getContactById,
);

// PATCH /api/contacts/:id
router.patch(
  "/:id",
  isAuthorizedAny(["contact:update", "contact:update:assigned", "contact:manage"]),
  validate([...contactIdEntity, ...updateContactEntity]),
  updateContact,
);

export default router;
 
