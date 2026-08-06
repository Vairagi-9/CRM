import { activityModel, projectModel, userModel, taskModel } from '../../models';
import { getPaginationParams, getPaginationMeta } from '../../utils/pagination';
import { logger } from '../../utils/logger';
import { NotFoundError, AuthorizationError, ValidationError } from '../../utils/errors';
import createActivityUsecaseFactory from './create-activity.usecase';
import deleteActivityUsecaseFactory from './delete-activity.usecase';
import listActivitiesUsecaseFactory from './list-activities.usecase';
import listCreatedByMeUsecaseFactory from './list-created-by-me.usecase';
import updateActivityUsecaseFactory from './update-activity.usecase';
import getActivityStatisticsUsecaseFactory from './get-activity-statistics.usecase';
import getActivityByIdUsecaseFactory from './get-activity-by-id.usecase';
import listRecentActivitiesDashboardUsecaseFactory from './list-recent-activities-dashboard.usecase';
import { sendNotificationsUsecase } from '../notification';


const shared = { activityModel, projectModel, userModel, taskModel, sendNotificationsUsecase, NotFoundError, AuthorizationError, ValidationError, logger };

export const createActivityUsecase = createActivityUsecaseFactory(shared);
export const deleteActivityUsecase = deleteActivityUsecaseFactory(shared);
export const listActivitiesUsecase = listActivitiesUsecaseFactory({ activityModel,projectModel, getPaginationParams, getPaginationMeta, NotFoundError, ValidationError, logger });
export const listCreatedByMeUsecase = listCreatedByMeUsecaseFactory({ activityModel, getPaginationParams, getPaginationMeta, logger });
export const updateActivityUsecase = updateActivityUsecaseFactory(shared);
export const getActivityStatisticsUsecase = getActivityStatisticsUsecaseFactory(shared);
export const getActivityByIdUsecase = getActivityByIdUsecaseFactory(shared);
export const listRecentActivitiesDashboardUsecase = listRecentActivitiesDashboardUsecaseFactory(shared);
