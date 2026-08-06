import { Router } from 'express';
import { authenticate, validate, isAuthorized, isAuthorizedAny } from '../middleware';
import {
  createUser,
  getUsers,
  getUserById,
  getProfile,
  updateUser,
  bulkDeleteUsers,
  toggleUserStatus,
  toggleUserEmailSent,
  getMyReportees,
} from '../controller/user';
import {
  createUserEntity,
  updateUserEntity,
  userIdEntity,
  userFiltersEntity,
  bulkDeleteUsersEntity,
  toggleUserStatusEntity,
  toggleUserEmailSentEntity,
  myReporteesFiltersEntity,
} from '../entities/user';

const router = Router();

router.use(authenticate);

router.get('/profile', getProfile);

router.get('/my-reportees',
  validate(myReporteesFiltersEntity),
  getMyReportees
);

router.get('/',
  validate(userFiltersEntity),
  isAuthorizedAny(['user:read', 'user:read:own']),
  getUsers
);

router.get('/:id',
  validate(userIdEntity),
  isAuthorizedAny(['user:read', 'user:read:own']),
  getUserById
);

router.post('/',
  validate(createUserEntity),
  isAuthorized('user:create'),
  createUser
);

router.put('/:id',
  validate([...userIdEntity, ...updateUserEntity]),
  (req: any, res: any, next: any) =>
    req.currentUser?.id === req.params.id
      ? next()
      : isAuthorized('user:update')(req, res, next),
  updateUser
);

router.post('/bulk-delete',
  validate(bulkDeleteUsersEntity),
  isAuthorized('user:delete'),
  bulkDeleteUsers
);

router.put('/:id/toggle-status',
  validate(toggleUserStatusEntity),
  isAuthorized('user:update'),
  toggleUserStatus
);

router.put('/:id/toggle-email-sent',
  validate(toggleUserEmailSentEntity),
  isAuthorized('user:update'),
  toggleUserEmailSent
);

export default router;
