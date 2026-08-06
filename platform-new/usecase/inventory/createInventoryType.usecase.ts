const createInventoryTypeUsecase = ({ inventoryTypesModel, logger }: any) => {
  return async (data: any, userId?: string) => {
    logger.info('Creating inventory type', { type_name: data?.type_name, userId });

    return inventoryTypesModel.create({
      ...data,
      created_by: userId ?? data?.created_by,
      updated_by: userId ?? data?.updated_by,
    });
  };
};

export default createInventoryTypeUsecase;
