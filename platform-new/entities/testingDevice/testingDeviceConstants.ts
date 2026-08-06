export const TESTING_DEVICE_STATUSES = [
  'in_production',
  'panel_ready',
  'testing_in_progress',
  'testing_completed',
] as const;

export type TestingDeviceStatus = (typeof TESTING_DEVICE_STATUSES)[number];

