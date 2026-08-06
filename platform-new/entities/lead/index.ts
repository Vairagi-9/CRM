import { ExpressValidatorWrapper } from "../validator/express-validator-wrapper";
import leadFiltersEntityFactory from "./leadFilters.entity";
import transferFileContactsToLeadEntityFactory from "./transferFileContactsToLead.entity";
import updateLeadEntityFactory from "./updateLead.entity";
import leadIdEntityFactory from "./leadId.entity";
import bulkDeleteLeadsEntityFactory from "./bulkDeleteLeads.entity";

const ExpressValidator = ExpressValidatorWrapper;

export const leadFiltersEntity = leadFiltersEntityFactory(ExpressValidator);
export const transferFileContactsToLeadEntity = transferFileContactsToLeadEntityFactory(ExpressValidator);
export const updateLeadEntity = updateLeadEntityFactory(ExpressValidator);
export const leadIdEntity = leadIdEntityFactory(ExpressValidator);
export const bulkDeleteLeadsEntity = bulkDeleteLeadsEntityFactory(ExpressValidator);
