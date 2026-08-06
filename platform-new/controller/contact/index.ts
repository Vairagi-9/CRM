import { ApiResponseHandler } from "../../utils/apiResponse";
import { getPaginationParams } from "../../utils/pagination";
import { asyncHandler } from "../../utils/asyncHandler";
import { logger } from "../../utils/logger";
import * as contactUsecase from "../../usecase/contact";

import createContactController from "./createContact.controller";
import getContactByIdController from "./getContactById.controller";
import listContactsController from "./listContacts.controller";
import updateContactController from "./updateContact.controller";
import getContactsCountController from "./getContactsCount.controller";
import getContactSummaryController from "./getContactSummary.controller";
import importContactsController from "./importContacts.controller";
import deleteContactController from "./deleteContact.controller";

const dependencies = {
  ...contactUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
  logger,
};

export const createContact = createContactController(dependencies);
export const getContactById = getContactByIdController(dependencies);
export const listContacts = listContactsController(dependencies);
export const updateContact = updateContactController(dependencies);
export const getContactsCount = getContactsCountController(dependencies);
export const getContactSummary = getContactSummaryController(dependencies);
export const importContacts = importContactsController(dependencies);
export const deleteContacts = deleteContactController(dependencies);
