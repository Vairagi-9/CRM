import { resolveInventoryImageUrl } from "./inventoryImage.helpers";

const getInventoryByIdUsecase = ({ inventoryModel, NotFoundError, logger, createDownloadPresignedUrl }: any) => {
  return async (id: string) => {
    logger.info('Getting inventory by id', { id });
    const item = await inventoryModel.findById(id);
    if (!item) {
      throw new NotFoundError('Inventory item');
    }
    return {
      ...item,
      image: await resolveInventoryImageUrl({
        image: item.image,
        createDownloadPresignedUrl,
      }),
    };
  };
};

export default getInventoryByIdUsecase;
