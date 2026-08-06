import { Router } from "express";
import { authenticate, validate, isAuthorizedAny } from "../middleware";
import {
  listStages,
  getStageById,
  createStage,
  updateStage,
  reorderStages,
  deleteStage,
  listStageDefaultActivities,
  createStageDefaultActivity,
  updateStageDefaultActivity,
  deleteStageDefaultActivity,
} from "../controller/stage";
import {
  createStageEntity,
  updateStageEntity,
  stageIdEntity,
  reorderStagesEntity,
  createStageDefaultActivityEntity,
  updateStageDefaultActivityEntity,
  stageDefaultActivityIdEntity,
} from "../entities/stage";

const STAGE_READ_PERMISSIONS = [
  "stage:read",
];

const router = Router();

router.use(authenticate);

// List all active stages in their current order.
router.get("/", isAuthorizedAny(STAGE_READ_PERMISSIONS), listStages);

// Create a new stage in the stage pipeline.
router.post(
  "/",
  isAuthorizedAny(["stage:create"]),
  validate(createStageEntity),
  createStage,
);

// Reorder the full stage list after drag-and-drop from frontend.
router.put(
  "/reorder",
  isAuthorizedAny(["stage:reorder"]),
  validate(reorderStagesEntity),
  reorderStages,
);

// Fetch one stage by id.
router.get(
  "/:id",
  isAuthorizedAny(STAGE_READ_PERMISSIONS),
  validate(stageIdEntity),
  getStageById,
);

router.get(
  "/:id/default-activities",
  isAuthorizedAny(STAGE_READ_PERMISSIONS),
  validate(stageIdEntity),
  listStageDefaultActivities,
);

router.post(
  "/:id/default-activities",
  isAuthorizedAny(["stage:update"]),
  validate([...stageIdEntity, ...createStageDefaultActivityEntity]),
  createStageDefaultActivity,
);

router.put(
  "/:id/default-activities/:templateId",
  isAuthorizedAny(["stage:update"]),
  validate([...stageIdEntity, ...stageDefaultActivityIdEntity, ...updateStageDefaultActivityEntity]),
  updateStageDefaultActivity,
);

router.delete(
  "/:id/default-activities/:templateId",
  isAuthorizedAny(["stage:update"]),
  validate([...stageIdEntity, ...stageDefaultActivityIdEntity]),
  deleteStageDefaultActivity,
);

// Update stage name or move it to another order position.
router.put(
  "/:id",
  isAuthorizedAny(["stage:update"]),
  validate([...stageIdEntity, ...updateStageEntity]),
  updateStage,
);

// Soft delete a stage if no active project is still using or referencing it.
router.delete(
  "/:id",
  isAuthorizedAny(["stage:delete"]),
  validate(stageIdEntity),
  deleteStage,
);

export default router;
