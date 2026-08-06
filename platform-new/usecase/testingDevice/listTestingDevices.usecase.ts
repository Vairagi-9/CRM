const listTestingDevicesUsecase = ({ testingDeviceModel, logger }: any) => {
  return async (filters: any) => {
    logger.info('Listing testing devices', { filters });
    return testingDeviceModel.list(filters);
  };
};

export default listTestingDevicesUsecase;

