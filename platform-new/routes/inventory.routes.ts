import { Router } from 'express';
import { authenticate, validate, isAuthorizedAny } from '../middleware';
import {
  createInventory,
  listInventory,
  listInventoryByProject,
  listProjectHistoryByInventory,
  getInventoryById,
  updateInventory,
  bulkDeleteInventory,
  createInventoryType,
  listInventoryTypes,
  getInventoryTypeById,
  updateInventoryType,
  deleteInventoryType,
  addInventoryMovement,
  listInventoryMovements,
  listInventoryMovementsByInventory,
  listInventoryMovementsBySerial,
  getInventoryMovementById,
  getInventoryRepairSummary,
} from '../controller/inventory';
import {
  createInventoryEntity,
  inventoryFiltersEntity,
  inventoryIdEntity,
  inventoryProjectIdEntity,
  inventoryProjectFiltersEntity,
  inventoryHistoryFiltersEntity,
  updateInventoryEntity,
  bulkDeleteInventoryEntity,
  inventoryTypeIdEntity,
  createInventoryTypeEntity,
  updateInventoryTypeEntity,
  inventoryTypeFiltersEntity,
  inventoryMovementIdEntity,
  createInventoryMovementEntity,
  inventoryMovementFiltersEntity,
  inventorySerialNumberEntity,
} from '../entities/inventory';

const router = Router();

router.use(authenticate);

router.get('/',
  isAuthorizedAny(['inventory:read', 'inventory:manage']),
  validate(inventoryFiltersEntity),
  listInventory
);

router.get('/types',
  isAuthorizedAny(['inventory:read', 'inventory:manage']),
  validate(inventoryTypeFiltersEntity),
  listInventoryTypes
);

router.post('/types',
  isAuthorizedAny(['inventory:create', 'inventory:manage']),
  validate(createInventoryTypeEntity),
  createInventoryType
);

router.get('/types/:id',
  isAuthorizedAny(['inventory:read', 'inventory:manage']),
  validate(inventoryTypeIdEntity),
  getInventoryTypeById
);

router.put('/types/:id',
  isAuthorizedAny(['inventory:update', 'inventory:manage']),
  validate([...inventoryTypeIdEntity, ...updateInventoryTypeEntity]),
  updateInventoryType
);

router.delete('/types/:id',
  isAuthorizedAny(['inventory:delete', 'inventory:manage']),
  validate(inventoryTypeIdEntity),
  deleteInventoryType
);

router.get('/movements',
  isAuthorizedAny(['inventory:read', 'inventory:manage']),
  validate(inventoryMovementFiltersEntity),
  listInventoryMovements
);

router.get('/movements/repair-summary',
  isAuthorizedAny(['inventory:read', 'inventory:manage']),
  getInventoryRepairSummary
);

router.post('/movements',
  isAuthorizedAny(['inventory:create', 'inventory:manage']),
  validate(createInventoryMovementEntity),
  addInventoryMovement
);

router.get('/movements/:id',
  isAuthorizedAny(['inventory:read', 'inventory:manage']),
  validate(inventoryMovementIdEntity),
  getInventoryMovementById
);

router.get('/serials/:serial_number/history',
  isAuthorizedAny(['inventory:read', 'inventory:manage']),
  validate([ ...inventorySerialNumberEntity, ...inventoryMovementFiltersEntity ]),
  listInventoryMovementsBySerial
);

router.get('/project/:projectId',
  isAuthorizedAny(['inventory:read', 'inventory:manage']),
  validate([...inventoryProjectIdEntity, ...inventoryProjectFiltersEntity]),
  listInventoryByProject
);

router.get('/:id/history',
  isAuthorizedAny(['inventory:read', 'inventory:manage']),
  validate([...inventoryIdEntity, ...inventoryHistoryFiltersEntity]),
  listProjectHistoryByInventory
);

router.post('/',
  isAuthorizedAny(['inventory:create', 'inventory:manage']),
  validate(createInventoryEntity),
  createInventory
);

router.delete('/',
  isAuthorizedAny(['inventory:delete', 'inventory:manage']),
  validate(bulkDeleteInventoryEntity),
  bulkDeleteInventory
);

router.get('/:id/movements',
  isAuthorizedAny(['inventory:read', 'inventory:manage']),
  validate([...inventoryIdEntity, ...inventoryMovementFiltersEntity]),
  listInventoryMovementsByInventory
);

router.get('/:id',
  isAuthorizedAny(['inventory:read', 'inventory:manage']),
  validate(inventoryIdEntity),
  getInventoryById
);

router.put('/:id',
  isAuthorizedAny(['inventory:update', 'inventory:manage']),
  validate([...inventoryIdEntity, ...updateInventoryEntity]),
  updateInventory
);

export default router;
