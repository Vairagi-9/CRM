import { ExpressValidatorWrapper } from '../validator/express-validator-wrapper';
import createTestingDeviceEntityFactory from './createTestingDevice.entity';
import updateTestingDeviceEntityFactory from './updateTestingDevice.entity';
import testingDeviceIdEntityFactory from './testingDeviceId.entity';
import testingDeviceFiltersEntityFactory from './testingDeviceFilters.entity';
import bulkDeleteTestingDevicesEntityFactory from './bulkDeleteTestingDevices.entity';

const ExpressValidator = ExpressValidatorWrapper;

export const createTestingDeviceEntity = createTestingDeviceEntityFactory(ExpressValidator);
export const updateTestingDeviceEntity = updateTestingDeviceEntityFactory(ExpressValidator);
export const testingDeviceIdEntity = testingDeviceIdEntityFactory(ExpressValidator);
export const testingDeviceFiltersEntity = testingDeviceFiltersEntityFactory(ExpressValidator);
export const bulkDeleteTestingDevicesEntity = bulkDeleteTestingDevicesEntityFactory(ExpressValidator);
