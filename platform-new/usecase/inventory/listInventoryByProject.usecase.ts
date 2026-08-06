import { resolveInventoryImageUrl } from "./inventoryImage.helpers";

const listInventoryByProjectUsecase = ({ inventoryModel, logger, createDownloadPresignedUrl }: any) => {
  return async (projectId: string, filters: any) => {
    logger.info('Listing inventory by project', { projectId, filters });
    const result = await inventoryModel.listByProject(projectId, filters);

    result.items = await Promise.all(
      result.items.map(async (item: any) => ({
        ...item,
        inventory_image: await resolveInventoryImageUrl({
          image: item.inventory_image,
          createDownloadPresignedUrl,
        }),
      })),
    );

    return result;
  };
};

export default listInventoryByProjectUsecase;
