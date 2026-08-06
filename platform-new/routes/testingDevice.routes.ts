import { Router } from 'express';
import { authenticate, validate, isAuthorizedAny } from '../middleware';
import {
  createTestingDevice,
  listTestingDevices,
  getTestingDeviceById,
  updateTestingDevice,
  bulkDeleteTestingDevices,
} from '../controller/testingDevice';
import {
  createTestingDeviceEntity,
  updateTestingDeviceEntity,
  testingDeviceIdEntity,
  testingDeviceFiltersEntity,
  bulkDeleteTestingDevicesEntity,
} from '../entities/testingDevice';

const router = Router();

router.use(authenticate);

router.get('/',
  isAuthorizedAny(['testing:read', 'testing:manage']),
  validate(testingDeviceFiltersEntity),
  listTestingDevices,
);

router.post('/',
  isAuthorizedAny(['testing:create', 'testing:manage']),
  validate(createTestingDeviceEntity),
  createTestingDevice,
);

router.delete('/',
  isAuthorizedAny(['testing:delete', 'testing:manage']),
  validate(bulkDeleteTestingDevicesEntity),
  bulkDeleteTestingDevices,
);

router.get('/:id',
  isAuthorizedAny(['testing:read', 'testing:manage']),
  validate(testingDeviceIdEntity),
  getTestingDeviceById,
);

router.put('/:id',
  isAuthorizedAny(['testing:update', 'testing:manage']),
  validate([...testingDeviceIdEntity, ...updateTestingDeviceEntity]),
  updateTestingDevice,
);

export default router;
