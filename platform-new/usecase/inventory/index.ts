import { inventoryModel, inventoryTypesModel, inventoryMovementsModel } from '../../models';
import { logger } from '../../utils/logger';
import { NotFoundError, ValidationError } from '../../utils/errors';
import { createDownloadPresignedUrl, uploadS3Object } from '../../utils/s3';
import createInventoryUsecaseFactory from './createInventory.usecase';
import listInventoryUsecaseFactory from './listInventory.usecase';
import listInventoryByProjectUsecaseFactory from './listInventoryByProject.usecase';
import listProjectHistoryByInventoryUsecaseFactory from './listInventoryHistoryByInventory.usecase';
import getInventoryByIdUsecaseFactory from './getInventoryById.usecase';
import updateInventoryUsecaseFactory from './updateInventory.usecase';
import bulkDeleteInventoryUsecaseFactory from './bulkDeleteInventory.usecase';
import createInventoryTypeUsecaseFactory from './createInventoryType.usecase';
import updateInventoryTypeUsecaseFactory from './updateInventoryType.usecase';
import getInventoryTypeByIdUsecaseFactory from './getInventoryTypeById.usecase';
import listInventoryTypesUsecaseFactory from './listInventoryTypes.usecase';
import deleteInventoryTypeUsecaseFactory from './deleteInventoryType.usecase';
import addInventoryMovementUsecaseFactory from './addInventoryMovement.usecase';
import listInventoryMovementsUsecaseFactory from './listInventoryMovements.usecase';
import listInventoryMovementsByInventoryUsecaseFactory from './listInventoryMovementsByInventory.usecase';
import getInventoryMovementByIdUsecaseFactory from './getInventoryMovementById.usecase';
import listInventoryMovementsBySerialUsecaseFactory from './listInventoryMovementsBySerial.usecase';
import getInventoryRepairSummaryUsecaseFactory from './getInventoryRepairSummary.usecase';
import { v7 as uuidv7 } from 'uuid';

export const createInventoryUsecase = createInventoryUsecaseFactory({
  inventoryModel,
  logger,
  uploadS3Object,
  uuidv7,
});

export const listInventoryUsecase = listInventoryUsecaseFactory({
  inventoryModel,
  logger,
  createDownloadPresignedUrl,
});

export const listInventoryByProjectUsecase = listInventoryByProjectUsecaseFactory({
  inventoryModel,
  logger,
  createDownloadPresignedUrl,
});

export const listProjectHistoryByInventoryUsecase = listProjectHistoryByInventoryUsecaseFactory({
  inventoryModel,
  logger,
});

export const getInventoryByIdUsecase = getInventoryByIdUsecaseFactory({
  inventoryModel,
  NotFoundError,
  logger,
  createDownloadPresignedUrl,
});

export const updateInventoryUsecase = updateInventoryUsecaseFactory({
  inventoryModel,
  NotFoundError,
  ValidationError,
  logger,
  uploadS3Object,
  uuidv7,
});

export const bulkDeleteInventoryUsecase = bulkDeleteInventoryUsecaseFactory({
  inventoryModel,
  logger,
});

export const createInventoryTypeUsecase = createInventoryTypeUsecaseFactory({
  inventoryTypesModel,
  logger,
});

export const updateInventoryTypeUsecase = updateInventoryTypeUsecaseFactory({
  inventoryTypesModel,
  NotFoundError,
  logger,
});

export const getInventoryTypeByIdUsecase = getInventoryTypeByIdUsecaseFactory({
  inventoryTypesModel,
  NotFoundError,
  logger,
});

export const listInventoryTypesUsecase = listInventoryTypesUsecaseFactory({
  inventoryTypesModel,
  logger,
});

export const deleteInventoryTypeUsecase = deleteInventoryTypeUsecaseFactory({
  inventoryTypesModel,
  NotFoundError,
  logger,
});

export const addInventoryMovementUsecase = addInventoryMovementUsecaseFactory({
  inventoryMovementsModel,
  inventoryModel,
  NotFoundError,
  ValidationError,
  logger,
});

export const listInventoryMovementsUsecase = listInventoryMovementsUsecaseFactory({
  inventoryMovementsModel,
  logger,
});

export const listInventoryMovementsByInventoryUsecase = listInventoryMovementsByInventoryUsecaseFactory({
  inventoryMovementsModel,
  logger,
});

export const listInventoryMovementsBySerialUsecase = listInventoryMovementsBySerialUsecaseFactory({
  inventoryMovementsModel,
  logger,
});

export const getInventoryMovementByIdUsecase = getInventoryMovementByIdUsecaseFactory({
  inventoryMovementsModel,
  NotFoundError,
  logger,
});

export const getInventoryRepairSummaryUsecase = getInventoryRepairSummaryUsecaseFactory({
  inventoryMovementsModel,
  logger,
});
