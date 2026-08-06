import { permissionModel } from '../../models';
import { logger } from '../../utils/logger';
import getAllPermissionsUsecaseFactory from './getAllPermissions.usecase';

export const getAllPermissionsUsecase = getAllPermissionsUsecaseFactory({
  permissionModel,
  logger,
});
