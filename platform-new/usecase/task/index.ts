import { taskModel, userModel, projectModel } from '../../models';
import { getPaginationMeta } from '../../utils/pagination';
import { logger } from '../../utils/logger';
import { NotFoundError, AuthorizationError, ValidationError } from '../../utils/errors';
import { sendNotificationUsecase, sendNotificationsUsecase } from '../notification';
import { canReadAllProjects } from '../project/projectPermissions';
import createTaskUsecaseFactory from './createTask.usecase';
import getTaskByIdUsecaseFactory from './getTaskById.usecase';
import updateTaskUsecaseFactory from './updateTask.usecase';
import listTasksUsecaseFactory from './listTasks.usecase';
import getTaskStatisticsUsecaseFactory from './getTaskStatistics.usecase';
import assignTaskUsecaseFactory from './assignTask.usecase';
import updateTaskStatusUsecaseFactory from './updateTaskStatus.usecase';
import bulkUpdateTasksUsecaseFactory from './bulkUpdateTasks.usecase';
import trackTaskTimeUsecaseFactory from './trackTaskTime.usecase';
import bulkDeleteTasksUsecaseFactory from './bulkDeleteTasks.usecase';
import getTaskHistoryUsecaseFactory from './getTaskHistory.usecase';
import getMyTasksUsecaseFactory from './getMyTasks.usecase';
import listAssignableUsersUsecaseFactory from './listAssignableUsers.usecase';
import listProjectsUsecaseFactory from './listProjects.usecase';
import notifyTaskAssignmentUsecaseFactory from './notifyTaskAssignment.usecase';
import notifyTaskCompletionUsecaseFactory from './notifyTaskCompletion.usecase';
import notifyTaskEventUsecaseFactory from './notifyTaskEvent.usecase';
import sendTaskDeadlineNotificationsUsecaseFactory from './sendTaskDeadlineNotifications.usecase';
import validateTaskAssigneeUsecaseFactory from './validateTaskAssignee.usecase';
import { notificationModel } from '../../models';

const shared = { taskModel, userModel, NotFoundError, AuthorizationError, ValidationError, logger };
const validateTaskAssigneeUsecase = validateTaskAssigneeUsecaseFactory(shared);
const notifyTaskAssignmentUsecase = notifyTaskAssignmentUsecaseFactory({
  userModel,
  sendNotificationUsecase,
  sendNotificationsUsecase,
  logger,
});
const notifyTaskCompletionUsecase = notifyTaskCompletionUsecaseFactory({
  userModel,
  sendNotificationUsecase,
  logger,
});
const notifyTaskEventUsecase = notifyTaskEventUsecaseFactory({
  userModel,
  sendNotificationUsecase,
  sendNotificationsUsecase,
  logger,
});

export const createTaskUsecase = createTaskUsecaseFactory({
  ...shared,
  validateTaskAssigneeUsecase,
  notifyTaskAssignmentUsecase,
});
export const getTaskByIdUsecase = getTaskByIdUsecaseFactory({ ...shared, projectModel });
export const updateTaskUsecase = updateTaskUsecaseFactory({
  ...shared,
  projectModel,
  validateTaskAssigneeUsecase,
  notifyTaskAssignmentUsecase,
  notifyTaskCompletionUsecase,
  notifyTaskEventUsecase,
});
export const listTasksUsecase = listTasksUsecaseFactory({ taskModel, getPaginationMeta, logger });
export const getTaskStatisticsUsecase = getTaskStatisticsUsecaseFactory(shared);
export const assignTaskUsecase = assignTaskUsecaseFactory({
  ...shared,
  validateTaskAssigneeUsecase,
  notifyTaskAssignmentUsecase,
});
export const updateTaskStatusUsecase = updateTaskStatusUsecaseFactory({ ...shared, updateTaskUsecase });
export const bulkUpdateTasksUsecase = bulkUpdateTasksUsecaseFactory({ ...shared, updateTaskUsecase });
export const trackTaskTimeUsecase = trackTaskTimeUsecaseFactory(shared);
export const bulkDeleteTasksUsecase = bulkDeleteTasksUsecaseFactory(shared);
export const getTaskHistoryUsecase = getTaskHistoryUsecaseFactory(shared);
export const getMyTasksUsecase = getMyTasksUsecaseFactory({ taskModel, getPaginationMeta, logger });
export const listAssignableUsersUsecase = listAssignableUsersUsecaseFactory(shared);
export const listProjectsUsecase = listProjectsUsecaseFactory({
  ...shared,
  projectModel,
  canReadAllProjects,
});
export const sendTaskDeadlineNotificationsUsecase = sendTaskDeadlineNotificationsUsecaseFactory({
  taskModel,
  userModel,
  notificationModel,
  sendNotificationUsecase,
  sendNotificationsUsecase,
  logger,
});
