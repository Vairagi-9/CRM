import { Router } from "express";
import { authenticate, validate, isAuthorizedAny } from "../middleware";
import {
  gstLookup,
  prefillInvoice,
  createInvoice,
  listInvoices,
  getOrderInvoiceHistory,
  listProjectOrders,
  getInvoiceById,
  updateInvoice,
  getInvoicePdf,
  deleteInvoice,
} from "../controller/invoice";
import {
  invoiceIdEntity,
  gstLookupEntity,
  prefillInvoiceEntity,
  createInvoiceEntity,
  updateInvoiceEntity,
  invoiceFiltersEntity,
  orderInvoiceHistoryEntity,
  projectOrdersEntity,
} from "../entities/invoice";

const router = Router();

router.use(authenticate);

const INVOICE_READ_PERMISSIONS = [
  "invoice:read",
  "invoice:read:assigned",
  "invoice:manage",
];

const INVOICE_CREATE_PERMISSIONS = [
  "invoice:create",
  "invoice:create:assigned",
  "invoice:manage",
];

const INVOICE_UPDATE_PERMISSIONS = [
  "invoice:update",
  "invoice:update:assigned",
  "invoice:manage",
];

const INVOICE_DELETE_PERMISSIONS = [
  "invoice:delete",
];

// Invoice listing with project-based visibility rules.
router.get(
  "/",
  isAuthorizedAny(INVOICE_READ_PERMISSIONS),
  validate(invoiceFiltersEntity),
  listInvoices,
);

// Project-scoped order dropdown helper for invoice creation.
router.get(
  "/orders",
  isAuthorizedAny(INVOICE_CREATE_PERMISSIONS),
  validate(projectOrdersEntity),
  listProjectOrders,
);

// Fetch previously created invoices for the selected order.
router.get(
  "/order-history",
  isAuthorizedAny(INVOICE_READ_PERMISSIONS),
  validate(orderInvoiceHistoryEntity),
  getOrderInvoiceHistory,
);

// Fetch one invoice by id.
router.get(
  "/:id",
  isAuthorizedAny(INVOICE_READ_PERMISSIONS),
  validate(invoiceIdEntity),
  getInvoiceById,
);

// Fetch the stored invoice PDF, and backfill it once if it is missing.
router.get(
  "/:id/pdf",
  isAuthorizedAny(INVOICE_READ_PERMISSIONS),
  validate(invoiceIdEntity),
  getInvoicePdf,
);

// Fetch customer details from GSTIN.
router.post(
  "/gstin-lookup",
  isAuthorizedAny(INVOICE_CREATE_PERMISSIONS),
  validate(gstLookupEntity),
  gstLookup,
);

// Build an editable invoice draft from project, order, and optional GST.
router.post(
  "/prefill",
  isAuthorizedAny(INVOICE_CREATE_PERMISSIONS),
  validate(prefillInvoiceEntity),
  prefillInvoice,
);

// Create a new invoice entry for the selected project order and payment tranche.
router.post(
  "/",
  isAuthorizedAny(INVOICE_CREATE_PERMISSIONS),
  validate(createInvoiceEntity),
  createInvoice,
);

// Update editable invoice fields and recalculate totals.
router.put(
  "/:id",
  isAuthorizedAny(INVOICE_UPDATE_PERMISSIONS),
  validate([...invoiceIdEntity, ...updateInvoiceEntity]),
  updateInvoice,
);

// Delete an invoice.
router.delete(
  "/:id",
  isAuthorizedAny(INVOICE_DELETE_PERMISSIONS),
  validate(invoiceIdEntity),
  deleteInvoice,
);

export default router;
