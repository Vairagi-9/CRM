const getAllPermissionsUsecaseFactory = ({ permissionModel, logger }: any) => {
  return async () => {
    logger.info('Fetching all permissions grouped by module');

    const permissions = await permissionModel.listAllGroupedByModule();

    logger.info('Permissions fetched successfully', {
      total: permissions.total,
      modules: permissions.modules,
    });

    return permissions;
  };
};

export default getAllPermissionsUsecaseFactory;
