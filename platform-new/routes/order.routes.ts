import { Router } from "express";
import { authenticate, validate, isAuthorizedAny } from "../middleware";
import {
  addOrderItems,
  createOrder,
  deleteOrderItem,
  deleteOrders,
  getOrderById,
  getOrderSummary,
  listOrderInventory,
  listOrderInventoryTypes,
  listOrderItemsBySerial,
  listOrderProjects,
  listOrders,
  updateOrder,
  updateOrderItem,
} from "../controller/order";
import {
  addOrderItemsEntity,
  bulkDeleteOrderEntity,
  createOrderEntity,
  orderFiltersEntity,
  orderIdEntity,
  projectOrderContextEntity,
  orderItemIdEntity,
  updateOrderEntity,
  updateOrderItemEntity,
  inventoryTypeFiltersEntity,
  orderSerialFiltersEntity,
  orderSerialNumberEntity,
} from "../entities/order";

const router = Router();

router.use(authenticate);

router.get(
  "/projects",
  isAuthorizedAny(["order:create", "order:read", "order:update", "order:read:own", "order:update:own"]),
  listOrderProjects
);

router.get(
  "/inventory",
  isAuthorizedAny(["order:create", "order:read", "order:update", "order:read:own", "order:update:own"]),
  listOrderInventory
);

router.get(
  "/inventory-types",
  isAuthorizedAny(["order:create", "order:read", "order:update", "order:read:own", "order:update:own"]),
  validate(inventoryTypeFiltersEntity),
  listOrderInventoryTypes
);

router.get(
  "/serials/:serial_number",
  isAuthorizedAny(["order:create", "order:read", "order:update", "order:read:own", "order:update:own"]),
  validate([ ...orderSerialNumberEntity, ...orderSerialFiltersEntity ]),
  listOrderItemsBySerial
);

router.get(
  "/",
  isAuthorizedAny(["order:read", "order:read:own"]),
  validate(orderFiltersEntity),
  listOrders
);

router.get(
  "/summary",
  isAuthorizedAny(["order:read", "order:read:own"]),
  validate(orderFiltersEntity),
  getOrderSummary
);

router.post(
  "/project/:projectId",
  isAuthorizedAny(["order:create"]),
  validate([...projectOrderContextEntity, ...createOrderEntity]),
  createOrder
);

router.post(
  "/",
  isAuthorizedAny(["order:create"]),
  validate(createOrderEntity),
  createOrder
);

router.delete(
  "/",
  isAuthorizedAny(["order:delete"]),
  validate(bulkDeleteOrderEntity),
  deleteOrders
);

router.get(
  "/:id",
  isAuthorizedAny(["order:read", "order:read:own"]),
  validate(orderIdEntity),
  getOrderById
);

router.delete(
  "/:id",
  isAuthorizedAny(["order:delete"]),
  validate(orderIdEntity),
  deleteOrders
);

router.put(
  "/:id",
  isAuthorizedAny(["order:update", "order:update:own"]),
  validate([...orderIdEntity, ...updateOrderEntity]),
  updateOrder
);

router.post(
  "/:id/items",
  isAuthorizedAny(["order:update", "order:update:own"]),
  validate([...orderIdEntity, ...addOrderItemsEntity]),
  addOrderItems
);

router.patch(
  "/:id/items/:itemId",
  isAuthorizedAny(["order:update", "order:update:own"]),
  validate([...orderIdEntity, ...orderItemIdEntity, ...updateOrderItemEntity]),
  updateOrderItem
);

router.delete(
  "/:id/items/:itemId",
  isAuthorizedAny(["order:update", "order:update:own"]),
  validate([...orderIdEntity, ...orderItemIdEntity]),
  deleteOrderItem
);

export default router;
