import { ApiResponseHandler, getPaginationParams, asyncHandler, logger } from "../../utils";
import * as invoiceUsecase from "../../usecase/invoice";

import gstLookupController from "./gstLookup.controller";
import prefillInvoiceController from "./prefillInvoice.controller";
import createInvoiceController from "./createInvoice.controller";
import listInvoicesController from "./listInvoices.controller";
import getOrderInvoiceHistoryController from "./getOrderInvoiceHistory.controller";
import listProjectOrdersController from "./listProjectOrders.controller";
import getInvoiceByIdController from "./getInvoiceById.controller";
import updateInvoiceController from "./updateInvoice.controller";
import getInvoicePdfController from "./getInvoicePdf.controller";
import deleteInvoiceController from "./deleteInvoice.controller";

const dependencies = {
  ...invoiceUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
  logger,
};

export const gstLookup = gstLookupController(dependencies);
export const prefillInvoice = prefillInvoiceController(dependencies);
export const createInvoice = createInvoiceController(dependencies);
export const listInvoices = listInvoicesController(dependencies);
export const getOrderInvoiceHistory = getOrderInvoiceHistoryController(dependencies);
export const listProjectOrders = listProjectOrdersController(dependencies);
export const getInvoiceById = getInvoiceByIdController(dependencies);
export const updateInvoice = updateInvoiceController(dependencies);
export const getInvoicePdf = getInvoicePdfController(dependencies);
export const deleteInvoice = deleteInvoiceController(dependencies);
