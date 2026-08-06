const createTestingDeviceUsecase = ({ testingDeviceModel, logger }: any) => {
  return async (data: any, userId?: string) => {
    logger.info('Creating testing device', { userId });
    return testingDeviceModel.create({
      project_id: data?.project_id ?? null,
      type: data?.type ?? null,
      device: data?.device ?? null,
      rs_no: data?.rs_no ?? null,
      serial_number: data?.serial_number ?? null,
      imei_number: data?.imei_number ?? null,
      mac_no: data?.mac_no ?? null,
      router_no: data?.router_no ?? null,
      sim_number: data?.sim_number ?? null,
      status: data?.status ?? null,
      created_by: userId ?? data?.created_by,
      updated_by: userId ?? data?.updated_by,
    });
  };
};

export default createTestingDeviceUsecase;
