import { invoiceModel, projectModel, userModel } from "../../models";
import { sendNotificationsUsecase } from "../notification";
import {
  getPaginationMeta,
  logger,
  NotFoundError,
  AuthorizationError,
  ValidationError,
} from "../../utils";
import gstLookupUsecaseFactory from "./gstLookup.usecase";
import prefillInvoiceUsecaseFactory from "./prefillInvoice.usecase";
import createInvoiceUsecaseFactory from "./createInvoice.usecase";
import listInvoicesUsecaseFactory from "./listInvoices.usecase";
import getInvoiceSummaryUsecaseFactory from "./getInvoiceSummary.usecase";
import getOrderInvoiceHistoryUsecaseFactory from "./getOrderInvoiceHistory.usecase";
import listProjectOrdersUsecaseFactory from "./listProjectOrders.usecase";
import getInvoiceByIdUsecaseFactory from "./getInvoiceById.usecase";
import updateInvoiceUsecaseFactory from "./updateInvoice.usecase";
import getInvoicePdfUsecaseFactory from "./getInvoicePdf.usecase";
import deleteInvoiceUsecaseFactory from "./deleteInvoice.usecase";
import invoiceAccessFactory from "./invoiceAccess";
import { lookupGstinDetails } from "./gstLookup";
import {
  buildInvoicePdfKey,
  buildInvoiceSnapshotKey,
  downloadInvoicePdfBuffer,
  downloadInvoiceSnapshot,
  uploadInvoicePdfBuffer,
  uploadInvoiceSnapshot,
} from "./invoiceStorage";
import {
  buildInvoiceSnapshot,
  buildPrefillInvoiceItems,
  DEFAULT_INVOICE_ITEM_COLUMNS,
  DEFAULT_INVOICE_TITLE,
  calculateInvoiceAmounts,
  mergeInvoiceSnapshot,
  normalizeInvoiceItems,
  normalizeInvoiceItemColumns,
  normalizeInvoiceSellerDetails,
  resolveInvoiceAmounts,
  buildSubtotalWarnings,
} from "./invoiceHelpers";
import { generateInvoicePdfBuffer } from "./invoicePdf";
import { HKRP_SELLER_DETAILS } from "./invoiceStaticData";
import { notifyInvoiceProjectUsers } from "./invoiceNotifications";
import { InvoiceStatus } from "../../enums";
import { Database } from "../../config/db";

const shared = {
  invoiceModel,
  projectModel,
  userModel,
  sendNotificationsUsecase,
  notifyInvoiceProjectUsers,
  NotFoundError,
  AuthorizationError,
  ValidationError,
  Database,
  InvoiceStatus,
  lookupGstinDetails,
  buildInvoicePdfKey,
  buildInvoiceSnapshotKey,
  downloadInvoicePdfBuffer,
  downloadInvoiceSnapshot,
  uploadInvoicePdfBuffer,
  uploadInvoiceSnapshot,
  buildInvoiceSnapshot,
  buildPrefillInvoiceItems,
  DEFAULT_INVOICE_ITEM_COLUMNS,
  DEFAULT_INVOICE_TITLE,
  calculateInvoiceAmounts,
  buildSubtotalWarnings,
  mergeInvoiceSnapshot,
  normalizeInvoiceItems,
  normalizeInvoiceItemColumns,
  normalizeInvoiceSellerDetails,
  resolveInvoiceAmounts,
  generateInvoicePdfBuffer,
  HKRP_SELLER_DETAILS,
  logger,
};

const ensureInvoiceProjectAccess = invoiceAccessFactory(shared);

export const gstLookupUsecase = gstLookupUsecaseFactory(shared);
export const getInvoiceByIdUsecase = getInvoiceByIdUsecaseFactory({
  ...shared,
  ensureInvoiceProjectAccess,
});
export const prefillInvoiceUsecase = prefillInvoiceUsecaseFactory({
  ...shared,
  ensureInvoiceProjectAccess,
});
export const createInvoiceUsecase = createInvoiceUsecaseFactory({
  ...shared,
  ensureInvoiceProjectAccess,
});
export const listInvoicesUsecase = listInvoicesUsecaseFactory({
  invoiceModel,
  getPaginationMeta,
  logger,
});
export const getInvoiceSummaryUsecase = getInvoiceSummaryUsecaseFactory({
  invoiceModel,
});
export const getOrderInvoiceHistoryUsecase = getOrderInvoiceHistoryUsecaseFactory({
  invoiceModel,
  ensureInvoiceProjectAccess,
});
export const listProjectOrdersUsecase = listProjectOrdersUsecaseFactory({
  ...shared,
  ensureInvoiceProjectAccess,
});
export const updateInvoiceUsecase = updateInvoiceUsecaseFactory({
  ...shared,
  getInvoiceByIdUsecase,
  ensureInvoiceProjectAccess,
});
export const getInvoicePdfUsecase = getInvoicePdfUsecaseFactory({
  ...shared,
  getInvoiceByIdUsecase,
});
export const deleteInvoiceUsecase = deleteInvoiceUsecaseFactory({
  ...shared,
  getInvoiceByIdUsecase,
  ensureInvoiceProjectAccess,
});
