const getTestingDeviceByIdUsecase = ({ testingDeviceModel, NotFoundError, logger }: any) => {
  return async (id: string) => {
    logger.info('Get testing device by id', { id });
    const item = await testingDeviceModel.findById(id, { includeHistory: true });
    if (!item) throw new NotFoundError('Testing device not found');
    return item;
  };
};

export default getTestingDeviceByIdUsecase;

