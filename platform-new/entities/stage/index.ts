import { ExpressValidatorWrapper } from "../validator/express-validator-wrapper";
import createStageEntityFactory from "./createStage.entity";
import updateStageEntityFactory from "./updateStage.entity";
import stageIdEntityFactory from "./stageId.entity";
import reorderStagesEntityFactory from "./reorderStages.entity";
import createStageDefaultActivityEntityFactory from "./createStageDefaultActivity.entity";
import updateStageDefaultActivityEntityFactory from "./updateStageDefaultActivity.entity";
import stageDefaultActivityIdEntityFactory from "./stageDefaultActivityId.entity";

const ExpressValidator = ExpressValidatorWrapper;

export const createStageEntity = createStageEntityFactory(ExpressValidator);
export const updateStageEntity = updateStageEntityFactory(ExpressValidator);
export const stageIdEntity = stageIdEntityFactory(ExpressValidator);
export const reorderStagesEntity =
  reorderStagesEntityFactory(ExpressValidator);
export const createStageDefaultActivityEntity =
  createStageDefaultActivityEntityFactory(ExpressValidator);
export const updateStageDefaultActivityEntity =
  updateStageDefaultActivityEntityFactory(ExpressValidator);
export const stageDefaultActivityIdEntity =
  stageDefaultActivityIdEntityFactory(ExpressValidator);
