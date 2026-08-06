import { ApiResponseHandler } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { logger } from '../../utils/logger';
import * as activityUsecase from '../../usecase/activity';

import createActivityController from './create-activity.controller';
import deleteActivityController from './delete-activity.controller';
import listActivitiesController from './list-activities.controller';
import listCreatedByMeController from './list-created-by-me.controller';
import updateActivityController from './update-activity.controller';
import getActivityStatisticsController from './get-activity-statistics.controller';
import getActivityByIdController from './get-activity-by-id.controller';



const dependencies = {
  ...activityUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
};

export const createActivity = createActivityController(dependencies);
export const deleteActivity = deleteActivityController(dependencies);
export const listActivities = listActivitiesController(dependencies);
export const listCreatedByMe = listCreatedByMeController(dependencies);
export const updateActivity = updateActivityController(dependencies);
export const getActivityStatistics = getActivityStatisticsController(dependencies);
export const getActivityById = getActivityByIdController(dependencies);
