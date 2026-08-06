import { ApiResponseHandler } from '../../utils/apiResponse';
import { getPaginationParams } from '../../utils/pagination';
import { asyncHandler } from '../../utils/asyncHandler';
import { logger } from '../../utils/logger';
import * as taskUsecase from '../../usecase/task';
import { serializeTaskDetail, serializeTaskListItem } from './taskResponse';

import createTaskController from './createTask.controller';
import getTaskByIdController from './getTaskById.controller';
import updateTaskController from './updateTask.controller';
import listTasksController from './listTasks.controller';
import getTaskStatisticsController from './getTaskStatistics.controller';
import assignTaskController from './assignTask.controller';
import updateTaskStatusController from './updateTaskStatus.controller';
import bulkUpdateTasksController from './bulkUpdateTasks.controller';
import trackTaskTimeController from './trackTaskTime.controller';
import bulkDeleteTasksController from './bulkDeleteTasks.controller';
import getTaskHistoryController from './getTaskHistory.controller';
import getMyTasksController from './getMyTasks.controller';
import listAssignableUsersController from './listAssignableUsers.controller';
import listProjectsController from './listProjects.controller';

const dependencies = {
  ...taskUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
  logger,
  serializeTaskDetail,
  serializeTaskListItem,
};

export const createTask = createTaskController(dependencies);
export const getTaskById = getTaskByIdController(dependencies);
export const updateTask = updateTaskController(dependencies);
export const listTasks = listTasksController(dependencies);
export const getTaskStatistics = getTaskStatisticsController(dependencies);
export const assignTask = assignTaskController(dependencies);
export const updateTaskStatus = updateTaskStatusController(dependencies);
export const bulkUpdateTasks = bulkUpdateTasksController(dependencies);
export const trackTaskTime = trackTaskTimeController(dependencies);
export const bulkDeleteTasks = bulkDeleteTasksController(dependencies);
export const getTaskHistory = getTaskHistoryController(dependencies);
export const getMyTasks = getMyTasksController(dependencies);
export const listAssignableUsers = listAssignableUsersController(dependencies);
export const listProjects = listProjectsController(dependencies);
