import { deleteS3Object } from "../../utils/s3";
import { isInventoryBase64Image, isInventoryS3Key, uploadInventoryImageToS3 } from "./inventoryImage.helpers";

const UPDATABLE_FIELDS = [
  'name',
  'category',
  'company_name',
  'seller_name',
  'model_number',
  'image',
  'description',
  'stock',
  'price',
  'uom',
  'is_serialized',
  'is_active',
];

const updateInventoryUsecase = ({ inventoryModel, NotFoundError, ValidationError, logger, uploadS3Object, uuidv7 }: any) => {
  return async (id: string, data: any, userId?: string) => {
    const existing = await inventoryModel.findById(id);

    if (!existing) {
      logger.warn('Inventory item not found for update', { id });
      throw new NotFoundError('Inventory item');
    }

    const hasUpdate = UPDATABLE_FIELDS.some((field) => data[field] !== undefined);
    if (!hasUpdate) {
      throw new ValidationError('No valid fields provided for update');
    }

    let nextImage = data.image;

    if (isInventoryBase64Image(data?.image)) {
      nextImage = await uploadInventoryImageToS3({
        image: data.image,
        uploadS3Object,
        uuidv7,
      });

      if (isInventoryS3Key(existing.image)) {
        await deleteS3Object(existing.image);
      }
    }

    const updated = await inventoryModel.updateById(id, {
      ...data,
      image: nextImage,
      updated_by: userId ?? data?.updated_by,
    });
    if (!updated) {
      throw new NotFoundError('Inventory item');
    }

    logger.info('Inventory item updated', { id });
    return updated;
  };
};

export default updateInventoryUsecase;
