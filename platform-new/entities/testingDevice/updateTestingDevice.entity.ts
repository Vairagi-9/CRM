import { TESTING_DEVICE_STATUSES } from './testingDeviceConstants';

const updateTestingDeviceEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      { name: 'project_id', body: true, nullable: true, message: 'Invalid project_id' },
      { name: 'tested_by', body: true, nullable: true, message: 'Invalid tested_by' },
    ],
    validations,
  );

  ExpressValidator.stringValidator(
    [
      { name: 'type', body: true, nullable: true, maxLength: 255, message: 'type too long' },
      { name: 'device', body: true, nullable: true, maxLength: 255, message: 'device too long' },
      { name: 'rs_no', body: true, nullable: true, maxLength: 255, message: 'rs_no too long' },
      { name: 'serial_number', body: true, nullable: true, maxLength: 255, message: 'serial_number too long' },
      { name: 'imei_number', body: true, nullable: true, maxLength: 255, message: 'imei_number too long' },
      { name: 'mac_no', body: true, nullable: true, maxLength: 255, message: 'mac_no too long' },
      { name: 'router_no', body: true, nullable: true, maxLength: 255, message: 'router_no too long' },
      { name: 'sim_number', body: true, nullable: true, maxLength: 255, message: 'sim_number too long' },
      {
        name: 'status',
        body: true,
        nullable: true,
        message: 'Invalid status',
        customValidators: [
          (value: string) => {
            if (value && !TESTING_DEVICE_STATUSES.includes(value as any)) {
              throw new Error('Invalid status');
            }
            return true;
          },
        ],
      },
    ],
    validations,
  );

  return validations;
};

export default updateTestingDeviceEntity;

