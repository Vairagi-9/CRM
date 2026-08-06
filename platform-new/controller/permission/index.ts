import { ApiResponseHandler } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { logger } from '../../utils/logger';
import { getAllPermissionsUsecase } from '../../usecase/permission';
import getAllPermissionsController from './getAllPermissions.controller';

export const getAllPermissions = getAllPermissionsController({
  getAllPermissionsUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
});
