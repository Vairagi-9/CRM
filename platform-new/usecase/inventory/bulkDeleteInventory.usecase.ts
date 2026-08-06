import { deleteS3Object } from "../../utils/s3";
import { isInventoryS3Key } from "./inventoryImage.helpers";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const bulkDeleteInventoryUsecase = ({ inventoryModel, logger }: any) => {
  return async (inventoryIds: unknown[]) => {
    const requestedIds = Array.isArray(inventoryIds) ? inventoryIds : [];
    logger.info('Bulk delete inventory started', { count: requestedIds.length });

    const deleted: string[] = [];
    const failed: { id: string; reason: string }[] = [];
    const processedIds = new Set<string>();

    for (const rawId of requestedIds) {
      const id = typeof rawId === 'string' ? rawId.trim() : '';

      if (!id) {
        failed.push({ id: String(rawId ?? ''), reason: 'Missing inventory ID' });
        continue;
      }

      if (!UUID_REGEX.test(id)) {
        failed.push({ id, reason: 'Invalid inventory ID format' });
        continue;
      }

      if (processedIds.has(id)) {
        failed.push({ id, reason: 'Duplicate inventory ID' });
        continue;
      }

      processedIds.add(id);

      try {
        const item = await inventoryModel.findById(id);

        if (!item) {
          failed.push({ id, reason: 'Inventory item not found' });
          continue;
        }

        if (isInventoryS3Key(item.image)) {
          await deleteS3Object(item.image);
        }

        await inventoryModel.deleteById(id);
        deleted.push(id);
      } catch (error: any) {
        logger.error('Unexpected error during inventory bulk delete', { id, error: error.message });
        failed.push({ id, reason: 'Internal error' });
      }
    }

    logger.info('Bulk delete inventory completed', { deleted: deleted.length, failed: failed.length });
    return { deleted: deleted.length, deletedIds: deleted, failed };
  };
};

export default bulkDeleteInventoryUsecase;
