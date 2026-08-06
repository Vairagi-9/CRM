import { ApiResponseHandler } from "../../utils/apiResponse";
import { getPaginationParams } from "../../utils/pagination";
import { asyncHandler } from "../../utils/asyncHandler";
import { logger } from "../../utils/logger";
import * as followUpUsecase from "../../usecase/followUp";

import createContactFollowUpController from "./createContactFollowUp.controller";
import listContactFollowUpsController from "./listContactFollowUps.controller";
import getFollowUpByIdController from "./getFollowUpById.controller";
import listMyFollowUpsController from "./listMyFollowUps.controller";

const dependencies = {
  ...followUpUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
  logger,
};

export const createContactFollowUp = createContactFollowUpController(dependencies);
export const listContactFollowUps = listContactFollowUpsController(dependencies);
export const getFollowUpById = getFollowUpByIdController(dependencies);
export const listMyFollowUps = listMyFollowUpsController(dependencies);
