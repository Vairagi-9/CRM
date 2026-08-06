import { Router } from 'express';
import { authenticate, isAuthorized, validate } from '../middleware';
import { getAllPermissions } from '../controller/permission';
import { getAllPermissionsEntity } from '../entities/permission';

const router = Router();

router.use(authenticate);

router.get(
  '/permissions',
  validate(getAllPermissionsEntity),
  isAuthorized('user:read'),
  getAllPermissions,
);

export default router;
