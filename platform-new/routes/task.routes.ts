import { Router } from 'express';
import { authenticate, validate, isAuthorizedAny } from '../middleware';
import {
  createTask, getTaskById, updateTask, listTasks,
  getTaskStatistics, assignTask, updateTaskStatus,
  bulkDeleteTasks,
  bulkUpdateTasks, trackTaskTime, getTaskHistory, getMyTasks, listAssignableUsers, listProjects,
} from '../controller/task';
import {
  createTaskEntity, updateTaskEntity, taskIdEntity,
  taskFiltersEntity, timeTrackingEntity, bulkOperationEntity,
  assignTaskEntity, updateTaskStatusEntity, bulkDeleteTaskEntity
} from '../entities/task';

const router = Router();

router.use(authenticate);

router.get('/statistics',
  isAuthorizedAny(['task:read:all', 'task:read:assigned', 'task:manage']),
  validate(taskFiltersEntity),
  getTaskStatistics
);


router.get('/my',
  isAuthorizedAny(['task:read:all', 'task:read:assigned', 'task:manage']),
  validate(taskFiltersEntity),
  getMyTasks
);

router.get('/assignees',
  isAuthorizedAny(['task:create', 'task:assign', 'task:update:all', 'task:manage']),
  listAssignableUsers
);

router.get('/projects',
  isAuthorizedAny(['task:create', 'task:update:all', 'task:update:own', 'task:update:assigned', 'task:read:all', 'task:read:assigned', 'task:manage']),
  listProjects
);

router.get('/',
  isAuthorizedAny(['task:read:all', 'task:read:assigned', 'task:manage']),
  validate(taskFiltersEntity),
  listTasks
);

router.post('/',
  isAuthorizedAny(['task:create', 'task:manage', '*']),
  validate(createTaskEntity),
  createTask
);

router.post('/bulk/update',
  isAuthorizedAny(['task:update:all', 'task:update:own', 'task:update:assigned', 'task:manage']),
  validate(bulkOperationEntity),
  bulkUpdateTasks
);

router.delete('/',
  isAuthorizedAny(['task:delete', 'task:manage']),
  validate(bulkDeleteTaskEntity),
  bulkDeleteTasks
);

router.get('/:id',
  isAuthorizedAny(['task:read:all', 'task:read:assigned', 'task:manage']),
  validate(taskIdEntity),
  getTaskById
);

router.patch('/:id',
  isAuthorizedAny(['task:update:all', 'task:update:own', 'task:update:assigned', 'task:manage']),
  validate([...taskIdEntity, ...updateTaskEntity]),
  updateTask
);

router.get('/:id/history',
  isAuthorizedAny(['task:read:all', 'task:read:assigned', 'task:manage']),
  validate(taskIdEntity),
  getTaskHistory
);


router.patch('/:id/status',
  isAuthorizedAny(['task:update:all', 'task:update:own', 'task:update:assigned', 'task:manage']),
  validate([...taskIdEntity, ...updateTaskStatusEntity]),
  updateTaskStatus
);

router.post('/:id/assign',
  isAuthorizedAny(['task:assign', 'task:manage']),
  validate(assignTaskEntity),
  assignTask
);

router.post('/:id/track-time',
  isAuthorizedAny(['task:track-time', 'task:manage']),
  validate([...taskIdEntity, ...timeTrackingEntity]),
  trackTaskTime
);

export default router;
