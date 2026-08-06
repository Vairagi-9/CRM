const PERMISSIONS_CACHE_TTL = 150;
const PERMISSIONS_CACHE_KEY = 'permissions:all:grouped-by-module';

const makePermissionModel = ({ Database, cacheGet, cacheSet }: any) => {
  const groupByModule = (permissions: any[]) =>
    permissions.reduce((acc: Record<string, any[]>, permission) => {
      const moduleName = permission.module || 'general';

      if (!acc[moduleName]) {
        acc[moduleName] = [];
      }

      acc[moduleName].push(permission);
      return acc;
    }, {});

  const listAllGroupedByModule = async () => {
    const cached = await cacheGet?.(PERMISSIONS_CACHE_KEY);
    if (cached) {
      return cached;
    }

    const result = await Database.query(
      `SELECT
        id,
        name,
        display_name,
        module,
        roles,
        parent_permission_id,
        is_active,
        is_default,
        created_at,
        updated_at
      FROM permissions
      WHERE is_active = true
      ORDER BY module ASC NULLS LAST, display_name ASC, name ASC`,
    );

    const permissions = result.rows;
    const grouped_permissions = groupByModule(permissions);

    const payload = {
      grouped_permissions,
      total: permissions.length,
      modules: Object.keys(grouped_permissions).length,
    };

    await cacheSet?.(PERMISSIONS_CACHE_KEY, payload, PERMISSIONS_CACHE_TTL);

    return payload;
  };

  return {
    listAllGroupedByModule,
  };
};

export default makePermissionModel;
