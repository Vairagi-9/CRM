import { isInventoryBase64Image, uploadInventoryImageToS3 } from "./inventoryImage.helpers";

const createInventoryUsecase = ({ inventoryModel, logger, uploadS3Object, uuidv7 }: any) => {
  return async (data: any, userId?: string) => {
    logger.info('Creating inventory item', { name: data?.name, userId });

    const image = isInventoryBase64Image(data?.image)
      ? await uploadInventoryImageToS3({
          image: data.image,
          uploadS3Object,
          uuidv7,
        })
      : data?.image;

    return inventoryModel.create({
      ...data,
      image,
      created_by: userId ?? data?.created_by,
      updated_by: userId ?? data?.updated_by,
    });
  };
};

export default createInventoryUsecase;
