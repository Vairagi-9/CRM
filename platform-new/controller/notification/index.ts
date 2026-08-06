import { ApiResponseHandler } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { logger } from '../../utils/logger';
import { getPaginationParams } from '../../utils/pagination';
import * as notificationUsecase from '../../usecase/notification';

import registerTokenController from './registerToken.controller';
import listNotificationsController from './listNotifications.controller';
import markAsReadController from './markAsRead.controller';
import markAllAsReadController from './markAllAsRead.controller';

const dependencies = {
  ...notificationUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
  logger,
};

export const registerToken = registerTokenController(dependencies);
export const listNotifications = listNotificationsController(dependencies);
export const markAsRead = markAsReadController(dependencies);
export const markAllAsRead = markAllAsReadController(dependencies);
