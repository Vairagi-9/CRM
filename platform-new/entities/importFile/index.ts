import { ExpressValidatorWrapper } from "../validator/express-validator-wrapper";
import importFileIdEntityFactory from "./importFileId.entity";
import importFileFiltersEntityFactory from "./importFileFilters.entity";
import fileContactFiltersEntityFactory from "./fileContactFilters.entity";
import updateFileContactEntityFactory from "./updateFileContact.entity";
import importContactsToFileEntityFactory from "./importContactsToFile.entity";
import importFileStateAnalyticsFiltersEntityFactory from "./importFileStateAnalyticsFilters.entity";
import bulkDeleteImportFilesEntityFactory from "./bulkDeleteImportFiles.entity";
import bulkDeleteFileContactsEntityFactory from "./bulkDeleteFileContacts.entity";

export * from "./updateFileContact.entity";

const ExpressValidator = ExpressValidatorWrapper;

export const importFileIdEntity = importFileIdEntityFactory(ExpressValidator);
export const importFileFiltersEntity = importFileFiltersEntityFactory(ExpressValidator);
export const fileContactFiltersEntity = fileContactFiltersEntityFactory(ExpressValidator);
export const updateFileContactEntity = updateFileContactEntityFactory(ExpressValidator);
export const importContactsToFileEntity = importContactsToFileEntityFactory(ExpressValidator);
export const importFileStateAnalyticsFiltersEntity = importFileStateAnalyticsFiltersEntityFactory(ExpressValidator);
export const bulkDeleteImportFilesEntity = bulkDeleteImportFilesEntityFactory(ExpressValidator);
export const bulkDeleteFileContactsEntity = bulkDeleteFileContactsEntityFactory(ExpressValidator);
