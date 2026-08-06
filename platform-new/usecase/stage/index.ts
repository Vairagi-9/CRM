import { stageModel } from "../../models";
import { logger } from "../../utils/logger";
import { NotFoundError, ValidationError } from "../../utils/errors";
import listStagesUsecaseFactory from "./listStages.usecase";
import getStageByIdUsecaseFactory from "./getStageById.usecase";
import createStageUsecaseFactory from "./createStage.usecase";
import updateStageUsecaseFactory from "./updateStage.usecase";
import reorderStagesUsecaseFactory from "./reorderStages.usecase";
import deleteStageUsecaseFactory from "./deleteStage.usecase";
import listStageDefaultActivitiesUsecaseFactory from "./listStageDefaultActivities.usecase";
import createStageDefaultActivityUsecaseFactory from "./createStageDefaultActivity.usecase";
import updateStageDefaultActivityUsecaseFactory from "./updateStageDefaultActivity.usecase";
import deleteStageDefaultActivityUsecaseFactory from "./deleteStageDefaultActivity.usecase";

const shared = { stageModel, NotFoundError, ValidationError, logger };

export const listStagesUsecase = listStagesUsecaseFactory(shared);
export const getStageByIdUsecase = getStageByIdUsecaseFactory(shared);
export const createStageUsecase = createStageUsecaseFactory(shared);
export const updateStageUsecase = updateStageUsecaseFactory(shared);
export const reorderStagesUsecase = reorderStagesUsecaseFactory(shared);
export const deleteStageUsecase = deleteStageUsecaseFactory(shared);
export const listStageDefaultActivitiesUsecase = listStageDefaultActivitiesUsecaseFactory(shared);
export const createStageDefaultActivityUsecase = createStageDefaultActivityUsecaseFactory(shared);
export const updateStageDefaultActivityUsecase = updateStageDefaultActivityUsecaseFactory(shared);
export const deleteStageDefaultActivityUsecase = deleteStageDefaultActivityUsecaseFactory(shared);
