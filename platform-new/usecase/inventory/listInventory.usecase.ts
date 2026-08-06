import { resolveInventoryImageUrl } from "./inventoryImage.helpers";

const listInventoryUsecase = ({ inventoryModel, logger, createDownloadPresignedUrl }: any) => {
  return async (filters: any) => {
    logger.info('Listing inventory', { filters });
    const result = await inventoryModel.list(filters);

    result.items = await Promise.all(
      result.items.map(async (item: any) => ({
        ...item,
        image: await resolveInventoryImageUrl({
          image: item.image,
          createDownloadPresignedUrl,
        }),
      })),
    );

    return result;
  };
};

export default listInventoryUsecase;
