import { ApiResponseHandler } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { logger } from '../../utils/logger';
import * as testingDeviceUsecase from '../../usecase/testingDevice';

import createTestingDeviceController from './createTestingDevice.controller';
import listTestingDevicesController from './listTestingDevices.controller';
import getTestingDeviceByIdController from './getTestingDeviceById.controller';
import updateTestingDeviceController from './updateTestingDevice.controller';
import bulkDeleteTestingDevicesController from './bulkDeleteTestingDevices.controller';

const dependencies = {
  ...testingDeviceUsecase,
  ApiResponseHandler,
  asyncHandler,
  logger,
};

export const createTestingDevice = createTestingDeviceController(dependencies);
export const listTestingDevices = listTestingDevicesController(dependencies);
export const getTestingDeviceById = getTestingDeviceByIdController(dependencies);
export const updateTestingDevice = updateTestingDeviceController(dependencies);
export const bulkDeleteTestingDevices = bulkDeleteTestingDevicesController(dependencies);
