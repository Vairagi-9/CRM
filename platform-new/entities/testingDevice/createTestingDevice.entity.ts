import { TESTING_DEVICE_STATUSES } from './testingDeviceConstants';

const createTestingDeviceEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      { name: 'project_id', body: true, message: 'project_id is required' },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      { name: 'type', body: true, nullable: true, maxLength: 255, message: 'type too long' },
    ],
    validations,
  );

  return validations;
};

export default createTestingDeviceEntity;
