import { testingDeviceModel } from '../../models';
import { logger } from '../../utils/logger';
import { NotFoundError } from '../../utils/errors';

import createTestingDeviceUsecaseFactory from './createTestingDevice.usecase';
import listTestingDevicesUsecaseFactory from './listTestingDevices.usecase';
import getTestingDeviceByIdUsecaseFactory from './getTestingDeviceById.usecase';
import updateTestingDeviceUsecaseFactory from './updateTestingDevice.usecase';
import bulkDeleteTestingDevicesUsecaseFactory from './bulkDeleteTestingDevices.usecase';

export const createTestingDeviceUsecase = createTestingDeviceUsecaseFactory({
  testingDeviceModel,
  logger,
});

export const listTestingDevicesUsecase = listTestingDevicesUsecaseFactory({
  testingDeviceModel,
  logger,
});

export const getTestingDeviceByIdUsecase = getTestingDeviceByIdUsecaseFactory({
  testingDeviceModel,
  NotFoundError,
  logger,
});

export const updateTestingDeviceUsecase = updateTestingDeviceUsecaseFactory({
  testingDeviceModel,
  NotFoundError,
  logger,
});

export const bulkDeleteTestingDevicesUsecase = bulkDeleteTestingDevicesUsecaseFactory({
  testingDeviceModel,
  logger,
});
