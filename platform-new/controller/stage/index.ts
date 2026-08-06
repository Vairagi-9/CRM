import { ApiResponseHandler } from "../../utils/apiResponse";
import { asyncHandler } from "../../utils/asyncHandler";
import { logger } from "../../utils/logger";
import * as stageUsecase from "../../usecase/stage";

import listStagesController from "./listStages.controller";
import getStageByIdController from "./getStageById.controller";
import createStageController from "./createStage.controller";
import updateStageController from "./updateStage.controller";
import reorderStagesController from "./reorderStages.controller";
import deleteStageController from "./deleteStage.controller";
import listStageDefaultActivitiesController from "./listStageDefaultActivities.controller";
import createStageDefaultActivityController from "./createStageDefaultActivity.controller";
import updateStageDefaultActivityController from "./updateStageDefaultActivity.controller";
import deleteStageDefaultActivityController from "./deleteStageDefaultActivity.controller";

const dependencies = {
  ...stageUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
};

export const listStages = listStagesController(dependencies);
export const getStageById = getStageByIdController(dependencies);
export const createStage = createStageController(dependencies);
export const updateStage = updateStageController(dependencies);
export const reorderStages = reorderStagesController(dependencies);
export const deleteStage = deleteStageController(dependencies);
export const listStageDefaultActivities = listStageDefaultActivitiesController(dependencies);
export const createStageDefaultActivity = createStageDefaultActivityController(dependencies);
export const updateStageDefaultActivity = updateStageDefaultActivityController(dependencies);
export const deleteStageDefaultActivity = deleteStageDefaultActivityController(dependencies);
