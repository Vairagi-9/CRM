import { Router } from "express";
import { authenticate, validate, contactImportLimiter, isAuthorized, isAuthorizedAny } from "../middleware";
import contactImportUpload from "../utils/contactImportUpload";
import {
  getImportFileById,
  importContactsToFile,
  listFileContactsByImportFile,
  listImportFiles,
  getImportFileAnalytics,
  getImportFileStateAnalytics,
  updateFileContact,
  bulkDeleteImportFiles,
  bulkDeleteFileContacts,
} from "../controller/importFile";
import { 
  importFileFiltersEntity, 
  importFileIdEntity,
  fileContactFiltersEntity,
  importContactsToFileEntity,
  fileContactIdParam,
  updateFileContactEntity,
  importFileStateAnalyticsFiltersEntity,
  bulkDeleteImportFilesEntity,
  bulkDeleteFileContactsEntity,
} from "../entities/importFile";

const router = Router();

router.use(authenticate);

// List import files (read own or all)
router.get(
  "/",
  isAuthorizedAny(['import-file:read:own', 'import-file:read:all', 'import-file:manage']),
  validate(importFileFiltersEntity),
  listImportFiles,
);

// Import contacts from file (create permission)
router.post(
  "/import",
  isAuthorizedAny(['import-file:create','import-file:manage']),
  contactImportLimiter,
  contactImportUpload.single("file"),
  validate(importContactsToFileEntity),
  importContactsToFile,
);

// Get import file state analytics (read own or all)
router.get(
  "/analytics/state",
  isAuthorizedAny(['import-file:read:own', 'import-file:read:all', 'import-file:manage']),
  validate(importFileStateAnalyticsFiltersEntity),
  getImportFileStateAnalytics,
);

// Get import file by ID (read own or all)
router.get(
  "/:id",
  isAuthorizedAny(['import-file:read:own', 'import-file:read:all', 'import-file:manage']),
  validate(importFileIdEntity),
  getImportFileById,
);

// Get import file analytics (read own or all)
router.get(
  "/:id/analytics",
  isAuthorizedAny(['import-file:read:own', 'import-file:read:all', 'import-file:manage']),
  validate(importFileIdEntity),
  getImportFileAnalytics,
);

// List file contacts by import file (read own or all)
router.get(
  "/:id/contacts",
  isAuthorizedAny(['file-contact:read:own', 'file-contact:read:all', 'file-contact:manage']),
  validate([...importFileIdEntity, ...fileContactFiltersEntity]),
  listFileContactsByImportFile,
);

// Update file contact (update own or all)
router.put(
  "/contacts/:id",
  isAuthorizedAny(['file-contact:update:own', 'file-contact:update:all', 'file-contact:manage']),
  validate([...fileContactIdParam, ...updateFileContactEntity]),
  updateFileContact,
);

// Bulk delete import files (delete own or all)
router.post(
  "/bulk-delete",
  isAuthorizedAny(['import-file:delete:own', 'import-file:delete:all', 'import-file:manage']),
  validate(bulkDeleteImportFilesEntity),
  bulkDeleteImportFiles,
);

// Bulk delete file contacts (explicit permission required)
router.delete(
  "/contacts/bulk-delete",
  isAuthorized('contact:or:delete'),
  validate(bulkDeleteFileContactsEntity),
  bulkDeleteFileContacts,
);

export default router;
