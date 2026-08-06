import { Router } from 'express';
import { authenticate, validate, isAuthorized, isAuthorizedAny } from '../middleware';
import { createActivity, deleteActivity, listActivities, listCreatedByMe, updateActivity,getActivityStatistics,getActivityById } from '../controller/activity';
import { createActivityEntity, deleteActivityEntity, listActivitiesEntity, listCreatedByMeEntity, updateActivityEntity,getActivityStatisticsEntity,getActivityByIdEntity } from '../entities/activity';

const router = Router();
router.use(authenticate);

// Get activity statistics
router.get('/activities/statistics',
  isAuthorizedAny(['activity:read:all', 'activity:read:own', 'activity:manage']),
  validate(getActivityStatisticsEntity),
  getActivityStatistics
);

// List activities created by me
router.get('/activities/created-by-me',
  isAuthorizedAny(['activity:read:all', 'activity:read:own']),
  validate(listCreatedByMeEntity),
  listCreatedByMe
);


// Get activity by ID
router.get('/activities/:activityId',
  isAuthorizedAny(['activity:read:all', 'activity:read:own', 'activity:manage']),
  validate(getActivityByIdEntity),
  getActivityById
);

// Update activity (following task module pattern with proper permissions and validation)
router.patch('/activities/:activityId',
  isAuthorizedAny(['activity:update:all', 'activity:update:own', 'activity:manage']),
  validate(updateActivityEntity),
  updateActivity
);


// List activities for a specific project (with proper authorization)
router.get('/projects/:projectId/activities',
  isAuthorizedAny(['activity:read:all', 'activity:read:own', 'activity:manage']),
  validate(listActivitiesEntity),
  listActivities
);

// Create activity
router.post('/projects/:projectId/activities',
  isAuthorizedAny(['activity:create','activity:manage']),
  validate(createActivityEntity),
  createActivity
);


// Bulk delete endpoint (alternative route)
router.delete('/activities',
  isAuthorizedAny(['activity:delete:all', 'activity:delete:own', 'activity:manage']),
  validate(deleteActivityEntity),
  deleteActivity
);

export default router;
