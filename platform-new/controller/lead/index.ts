import { ApiResponseHandler } from "../../utils/apiResponse";
import { getPaginationParams } from "../../utils/pagination";
import { asyncHandler } from "../../utils/asyncHandler";
import { logger } from "../../utils/logger";
import * as leadUsecase from "../../usecase/lead";

import transferFileContactsToLeadController from "./transferFileContactsToLead.controller";
import listLeadsController from "./listLeads.controller";
import updateLeadController from "./updateLead.controller";
import getLeadByIdController from "./getLeadById.controller";
import bulkDeleteLeadsController from "./bulkDeleteLeads.controller";

const dependencies = {
  ...leadUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
  logger,
};

export const transferFileContactsToLead = transferFileContactsToLeadController(dependencies);
export const listLeads = listLeadsController(dependencies);
export const updateLead = updateLeadController(dependencies);
export const getLeadById = getLeadByIdController(dependencies);
export const bulkDeleteLeads = bulkDeleteLeadsController(dependencies);
