const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const bulkDeleteTestingDevicesUsecase = ({ testingDeviceModel, logger }: any) => {
  return async (testingDeviceIds: unknown[]) => {
    const requestedIds = Array.isArray(testingDeviceIds) ? testingDeviceIds : [];
    logger.info('Bulk delete testing devices started', { count: requestedIds.length });

    const deleted: string[] = [];
    const failed: { id: string; reason: string }[] = [];
    const processedIds = new Set<string>();

    for (const rawId of requestedIds) {
      const id = typeof rawId === 'string' ? rawId.trim() : '';

      if (!id) {
        failed.push({ id: String(rawId ?? ''), reason: 'Missing testing device ID' });
        continue;
      }

      if (!UUID_REGEX.test(id)) {
        failed.push({ id, reason: 'Invalid testing device ID format' });
        continue;
      }

      if (processedIds.has(id)) {
        failed.push({ id, reason: 'Duplicate testing device ID' });
        continue;
      }

      processedIds.add(id);

      try {
        const item = await testingDeviceModel.findById(id);
        if (!item) {
          failed.push({ id, reason: 'Testing device not found' });
          continue;
        }

        await testingDeviceModel.deleteById(id);
        deleted.push(id);
      } catch (error: any) {
        logger.error('Unexpected error during testing device bulk delete', { id, error: error?.message });
        failed.push({ id, reason: 'Internal error' });
      }
    }

    logger.info('Bulk delete testing devices completed', { deleted: deleted.length, failed: failed.length });
    return { deleted: deleted.length, deletedIds: deleted, failed };
  };
};

export default bulkDeleteTestingDevicesUsecase;

