import { ExpressValidatorWrapper } from "../validator/express-validator-wrapper";
import invoiceIdEntityFactory from "./invoiceId.entity";
import gstLookupEntityFactory from "./gstLookup.entity";
import prefillInvoiceEntityFactory from "./prefillInvoice.entity";
import createInvoiceEntityFactory from "./createInvoice.entity";
import updateInvoiceEntityFactory from "./updateInvoice.entity";
import invoiceFiltersEntityFactory from "./invoiceFilters.entity";
import projectOrdersEntityFactory from "./projectOrders.entity";
import orderInvoiceHistoryEntityFactory from "./orderInvoiceHistory.entity";
import {
  isGstin,
  isInvoiceItemsArray,
} from "./invoiceValidators";

const ExpressValidator = ExpressValidatorWrapper;
const invoiceEntityDependencies = {
  isGstin,
  isInvoiceItemsArray,
};

export const invoiceIdEntity = invoiceIdEntityFactory(ExpressValidator);
export const gstLookupEntity = gstLookupEntityFactory(
  ExpressValidator,
  invoiceEntityDependencies,
);
export const prefillInvoiceEntity =
  prefillInvoiceEntityFactory(ExpressValidator, invoiceEntityDependencies);
export const createInvoiceEntity =
  createInvoiceEntityFactory(ExpressValidator, invoiceEntityDependencies);
export const updateInvoiceEntity =
  updateInvoiceEntityFactory(ExpressValidator, invoiceEntityDependencies);
export const invoiceFiltersEntity =
  invoiceFiltersEntityFactory(ExpressValidator);
export const projectOrdersEntity = projectOrdersEntityFactory(ExpressValidator);
export const orderInvoiceHistoryEntity =
  orderInvoiceHistoryEntityFactory(ExpressValidator);
