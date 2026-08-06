import { ExpressValidatorWrapper } from "../validator/express-validator-wrapper";
import createContactEntityFactory from "./createContact.entity";
import updateContactEntityFactory from "./updateContact.entity";
import contactIdEntityFactory from "./contactId.entity";
import contactFiltersEntityFactory from "./contactFilters.entity";
import deleteContactEntityFactory from "./deleteContact.entity";

const ExpressValidator = ExpressValidatorWrapper;

export const createContactEntity = createContactEntityFactory(ExpressValidator);
export const updateContactEntity = updateContactEntityFactory(ExpressValidator);
export const contactIdEntity = contactIdEntityFactory(ExpressValidator);
export const contactFiltersEntity = contactFiltersEntityFactory(ExpressValidator);
export const deleteContactEntity = deleteContactEntityFactory(ExpressValidator);
