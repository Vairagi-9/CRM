import { ApiResponseHandler } from "../../utils/apiResponse";
import { getPaginationParams } from "../../utils/pagination";
import { asyncHandler } from "../../utils/asyncHandler";
import { logger } from "../../utils/logger";
import * as orderUsecase from "../../usecase/order";

import createOrderController from "./createOrder.controller";
import listOrdersController from "./listOrders.controller";
import getOrderSummaryController from "./getOrderSummary.controller";
import getOrderByIdController from "./getOrderById.controller";
import updateOrderController from "./updateOrder.controller";
import addOrderItemsController from "./addOrderItems.controller";
import updateOrderItemController from "./updateOrderItem.controller";
import listProjectsController from "./listProjects.controller";
import listInventoryController from "./listInventory.controller";
import listInventoryTypesController from "./listInventoryTypes.controller";
import listOrderItemsBySerialController from "./listOrderItemsBySerial.controller";
import deleteOrdersController from "./deleteOrders.controller";
import deleteOrderItemController from "./deleteOrderItem.controller";

const dependencies = {
  ...orderUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
  logger,
};

export const createOrder = createOrderController(dependencies);
export const listOrders = listOrdersController(dependencies);
export const getOrderSummary = getOrderSummaryController(dependencies);
export const getOrderById = getOrderByIdController(dependencies);
export const updateOrder = updateOrderController(dependencies);
export const addOrderItems = addOrderItemsController(dependencies);
export const updateOrderItem = updateOrderItemController(dependencies);
export const listOrderProjects = listProjectsController(dependencies);
export const listOrderInventory = listInventoryController(dependencies);
export const listOrderInventoryTypes = listInventoryTypesController(dependencies);
export const listOrderItemsBySerial = listOrderItemsBySerialController(dependencies);
export const deleteOrders = deleteOrdersController(dependencies);
export const deleteOrderItem = deleteOrderItemController(dependencies);
