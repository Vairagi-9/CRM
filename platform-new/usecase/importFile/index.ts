import { getPaginationMeta } from "../../utils/pagination";
import { logger } from "../../utils/logger";
import { AuthorizationError, NotFoundError, ValidationError } from "../../utils/errors";
import { companyCrudModel, fileContactModel, importFileModel, userModel } from "../../models";
import { sendNotificationsUsecase } from "../notification";
import { Database } from "../../config/db";
import importContactsToFileUsecaseFactory from "./importContactsToFile.usecase";
import listImportFilesUsecaseFactory from "./listImportFiles.usecase";
import getImportFileByIdUsecaseFactory from "./getImportFileById.usecase";
import listFileContactsByImportFileUsecaseFactory from "./listFileContactsByImportFile.usecase";
import getImportFileAnalyticsUsecaseFactory from "./getImportFileAnalytics.usecase";
import getImportFileStateAnalyticsUsecaseFactory from "./getImportFileStateAnalytics.usecase";
import updateFileContactUsecaseFactory from "./updateFileContact.usecase";
import bulkDeleteImportFilesUsecaseFactory from "./bulkDeleteImportFiles.usecase";
import bulkDeleteFileContactsUsecaseFactory from "./bulkDeleteFileContacts.usecase";

const shared = {
  importFileModel,
  fileContactModel,
  companyCrudModel,
  AuthorizationError,
  NotFoundError,
  ValidationError,
  logger,
  Database,
};

export const importContactsToFileUsecase = importContactsToFileUsecaseFactory(shared);
export const listImportFilesUsecase = listImportFilesUsecaseFactory({
  ...shared,
  getPaginationMeta,
});
export const getImportFileByIdUsecase = getImportFileByIdUsecaseFactory(shared);
export const listFileContactsByImportFileUsecase = listFileContactsByImportFileUsecaseFactory({
  ...shared,
  getPaginationMeta,
});
export const getImportFileAnalyticsUsecase = getImportFileAnalyticsUsecaseFactory(shared);
export const getImportFileStateAnalyticsUsecase = getImportFileStateAnalyticsUsecaseFactory(shared);
export const updateFileContactUsecase = updateFileContactUsecaseFactory({
  ...shared,
  userModel,
  sendNotificationsUsecase,
});
export const bulkDeleteImportFilesUsecase = bulkDeleteImportFilesUsecaseFactory(shared);
export const bulkDeleteFileContactsUsecase = bulkDeleteFileContactsUsecaseFactory(shared);
