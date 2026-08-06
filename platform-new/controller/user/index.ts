import { ApiResponseHandler } from '../../utils/apiResponse';
import { getPaginationParams } from '../../utils/pagination';
import { asyncHandler } from '../../utils/asyncHandler';
import { logger } from '../../utils/logger';
import * as userUsecase from '../../usecase/user';

import createUserController from './create-user.controller';
import getUsersController from './get-users.controller';
import getUserByIdController from './get-user-by-id.controller';
import getProfileController from './get-profile.controller';
import updateUserController from './update-user.controller';
import bulkDeleteUsersController from './bulk-delete-users.controller';
import toggleUserStatusController from './toggle-user-status.controller';
import toggleUserEmailSentController from './toggle-user-email-sent.controller';
import getMyReporteesController from './get-my-reportees.controller';

const dependencies = {
  ...userUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
  logger,
};

export const createUser = createUserController(dependencies);
export const getUsers = getUsersController(dependencies);
export const getUserById = getUserByIdController(dependencies);
export const getProfile = getProfileController(dependencies);
export const updateUser = updateUserController(dependencies);
export const bulkDeleteUsers = bulkDeleteUsersController(dependencies);
export const toggleUserStatus = toggleUserStatusController(dependencies);
export const toggleUserEmailSent = toggleUserEmailSentController(dependencies);
export const getMyReportees = getMyReporteesController(dependencies);
