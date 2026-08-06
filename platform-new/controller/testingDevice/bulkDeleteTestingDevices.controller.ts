const bulkDeleteTestingDevicesController = ({ bulkDeleteTestingDevicesUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const { testingDeviceIds } = req.body;
    logger.info('DELETE /testing-devices - bulk delete', {
      count: testingDeviceIds?.length,
      requestId: res.locals.requestId,
    });

    const result = await bulkDeleteTestingDevicesUsecase(testingDeviceIds);

    const failureSummary = result.failed.reduce((summary: Record<string, number>, entry: { id: string; reason: string }) => {
      summary[entry.reason] = (summary[entry.reason] ?? 0) + 1;
      return summary;
    }, {} as Record<string, number>);

    const summaryParts = [`${result.deleted} deleted`];
    Object.entries(failureSummary).forEach(([reason, count]) => {
      summaryParts.push(`${count} ${reason.toLowerCase()}`);
    });

    return ApiResponseHandler.success(
      res,
      result,
      `Bulk delete completed: ${summaryParts.join(', ')}`
    );
  });
};

export default bulkDeleteTestingDevicesController;

