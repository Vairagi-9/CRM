const updateTestingDeviceUsecase = ({ testingDeviceModel, NotFoundError, logger }: any) => {
  return async (id: string, data: any, userId?: string) => {
    logger.info('Update testing device', { id, userId });
    const updated = await testingDeviceModel.updateById(id, {
      ...data,
      updated_by: userId ?? data?.updated_by,
    });
    if (!updated) throw new NotFoundError('Testing device not found');
    return updated;
  };
};

export default updateTestingDeviceUsecase;

