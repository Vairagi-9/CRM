import { ApiResponseHandler } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { logger } from '../../utils/logger';
import * as inventoryUsecase from '../../usecase/inventory';

import createInventoryController from './createInventory.controller';
import listInventoryController from './listInventory.controller';
import listInventoryByProjectController from './listInventoryByProject.controller';
import listProjectHistoryByInventoryController from './listInventoryHistoryByInventory.controller';
import getInventoryByIdController from './getInventoryById.controller';
import updateInventoryController from './updateInventory.controller';
import bulkDeleteInventoryController from './bulkDeleteInventory.controller';
import createInventoryTypeController from './createInventoryType.controller';
import listInventoryTypesController from './listInventoryTypes.controller';
import getInventoryTypeByIdController from './getInventoryTypeById.controller';
import updateInventoryTypeController from './updateInventoryType.controller';
import deleteInventoryTypeController from './deleteInventoryType.controller';
import addInventoryMovementController from './addInventoryMovement.controller';
import listInventoryMovementsController from './listInventoryMovements.controller';
import listInventoryMovementsByInventoryController from './listInventoryMovementsByInventory.controller';
import getInventoryMovementByIdController from './getInventoryMovementById.controller';
import listInventoryMovementsBySerialController from './listInventoryMovementsBySerial.controller';
import getInventoryRepairSummaryController from './getInventoryRepairSummary.controller';

const dependencies = {
  ...inventoryUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
};

export const createInventory = createInventoryController(dependencies);
export const listInventory = listInventoryController(dependencies);
export const listInventoryByProject = listInventoryByProjectController(dependencies);
export const listProjectHistoryByInventory = listProjectHistoryByInventoryController(dependencies);
export const getInventoryById = getInventoryByIdController(dependencies);
export const updateInventory = updateInventoryController(dependencies);
export const bulkDeleteInventory = bulkDeleteInventoryController(dependencies);
export const createInventoryType = createInventoryTypeController(dependencies);
export const listInventoryTypes = listInventoryTypesController(dependencies);
export const getInventoryTypeById = getInventoryTypeByIdController(dependencies);
export const updateInventoryType = updateInventoryTypeController(dependencies);
export const deleteInventoryType = deleteInventoryTypeController(dependencies);
export const addInventoryMovement = addInventoryMovementController(dependencies);
export const listInventoryMovements = listInventoryMovementsController(dependencies);
export const listInventoryMovementsByInventory = listInventoryMovementsByInventoryController(dependencies);
export const listInventoryMovementsBySerial = listInventoryMovementsBySerialController(dependencies);
export const getInventoryMovementById = getInventoryMovementByIdController(dependencies);
export const getInventoryRepairSummary = getInventoryRepairSummaryController(dependencies);
