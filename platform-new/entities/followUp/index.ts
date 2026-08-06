import { ExpressValidatorWrapper } from "../validator/express-validator-wrapper";
import createFollowUpEntityFactory from "./createFollowUp.entity";
import followUpFiltersEntityFactory from "./followUpFilters.entity";
import followUpIdEntityFactory from "./followUpId.entity";
import myFollowUpsFiltersEntityFactory from "./myFollowUpsFilters.entity";

const ExpressValidator = ExpressValidatorWrapper;

export const createFollowUpEntity = createFollowUpEntityFactory(ExpressValidator);
export const followUpFiltersEntity = followUpFiltersEntityFactory(ExpressValidator);
export const followUpIdEntity = followUpIdEntityFactory(ExpressValidator);
export const myFollowUpsFiltersEntity = myFollowUpsFiltersEntityFactory(ExpressValidator);
