import { Database } from "../../config/db";
import { companyModel, orderModel, projectModel, inventoryTypesModel, userModel } from "../../models";
import { getPaginationMeta } from "../../utils/pagination";
import { logger } from "../../utils/logger";
import { AuthorizationError, ConflictError, NotFoundError, ValidationError } from "../../utils/errors";
import createOrderUsecaseFactory from "./createOrder.usecase";
import listOrdersUsecaseFactory from "./listOrders.usecase";
import getOrderSummaryUsecaseFactory from "./getOrderSummary.usecase";
import getOrderByIdUsecaseFactory from "./getOrderById.usecase";
import updateOrderUsecaseFactory from "./updateOrder.usecase";
import addOrderItemsUsecaseFactory from "./addOrderItems.usecase";
import updateOrderItemUsecaseFactory from "./updateOrderItem.usecase";
import listProjectsUsecaseFactory from "./listProjects.usecase";
import listInventoryUsecaseFactory from "./listInventory.usecase";
import listInventoryTypesUsecaseFactory from "./listInventoryTypes.usecase";
import listOrderItemsBySerialUsecaseFactory from "./listOrderItemsBySerial.usecase";
import deleteOrdersUsecaseFactory from "./deleteOrders.usecase";
import deleteOrderItemUsecaseFactory from "./deleteOrderItem.usecase";

const shared = {
  Database,
  orderModel,
  projectModel,
  inventoryTypesModel,
  companyModel,
  userModel,
  NotFoundError,
  AuthorizationError,
  ValidationError,
  ConflictError,
  logger,
};

export const createOrderUsecase = createOrderUsecaseFactory(shared);
export const listOrdersUsecase = listOrdersUsecaseFactory({ orderModel, getPaginationMeta, AuthorizationError, logger });
export const getOrderSummaryUsecase = getOrderSummaryUsecaseFactory({ orderModel, AuthorizationError, logger });
export const getOrderByIdUsecase = getOrderByIdUsecaseFactory(shared);
export const updateOrderUsecase = updateOrderUsecaseFactory(shared);
export const addOrderItemsUsecase = addOrderItemsUsecaseFactory(shared);
export const updateOrderItemUsecase = updateOrderItemUsecaseFactory(shared);
export const listOrderProjectsUsecase = listProjectsUsecaseFactory({ orderModel, projectModel, AuthorizationError, logger });
export const listOrderInventoryUsecase = listInventoryUsecaseFactory({ orderModel, AuthorizationError, logger });
export const listOrderInventoryTypesUsecase = listInventoryTypesUsecaseFactory({ inventoryTypesModel, AuthorizationError, logger });
export const listOrderItemsBySerialUsecase = listOrderItemsBySerialUsecaseFactory({ orderModel, AuthorizationError, logger });
export const deleteOrdersUsecase = deleteOrdersUsecaseFactory({ orderModel, AuthorizationError, logger });
export const deleteOrderItemUsecase = deleteOrderItemUsecaseFactory({ orderModel, NotFoundError, AuthorizationError, logger });
