import { ApiResponseHandler } from "../../utils/apiResponse";
import { getPaginationParams } from "../../utils/pagination";
import { asyncHandler } from "../../utils/asyncHandler";
import { logger } from "../../utils/logger";
import * as importFileUsecase from "../../usecase/importFile";

import importContactsToFileController from "./importContactsToFile.controller";
import listImportFilesController from "./listImportFiles.controller";
import getImportFileByIdController from "./getImportFileById.controller";
import listFileContactsByImportFileController from "./listFileContactsByImportFile.controller";
import getImportFileAnalyticsController from "./getImportFileAnalytics.controller";
import getImportFileStateAnalyticsController from "./getImportFileStateAnalytics.controller";
import updateFileContactController from "./updateFileContact.controller";
import bulkDeleteImportFilesController from "./bulkDeleteImportFiles.controller";
import bulkDeleteFileContactsController from "./bulkDeleteFileContacts.controller";

const dependencies = {
  ...importFileUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
  logger,
};

export const importContactsToFile = importContactsToFileController(dependencies);
export const listImportFiles = listImportFilesController(dependencies);
export const getImportFileById = getImportFileByIdController(dependencies);
export const listFileContactsByImportFile = listFileContactsByImportFileController(dependencies);
export const getImportFileAnalytics = getImportFileAnalyticsController(dependencies);
export const getImportFileStateAnalytics = getImportFileStateAnalyticsController(dependencies);
export const updateFileContact = updateFileContactController(dependencies);
export const bulkDeleteImportFiles = bulkDeleteImportFilesController(dependencies);
export const bulkDeleteFileContacts = bulkDeleteFileContactsController(dependencies);
