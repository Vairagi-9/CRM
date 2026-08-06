import { UserRole } from '../enums/role.enum';
import { UserRow, UserSession } from '../types/common.types';
import { NotFoundError, ConflictError } from '../utils/errors';

const USER_AUTH_CACHE_TTL = 150;

const EFFECTIVE_PERMISSIONS_SQL = `
  CASE
    WHEN u.permissions IS NULL THEN
      CASE
        WHEN r.name = 'super_admin' THEN ARRAY['*']::text[]
        ELSE COALESCE(
          ARRAY(
            SELECT p.name
            FROM permissions p
            WHERE r.name = ANY(p.roles)
            AND p.is_active = true
          ),
          ARRAY[]::text[]
        )
      END
    ELSE u.permissions
  END
`;

const USER_SORT_COLUMNS: Record<string, string> = {
  created_at: 'u.created_at',
  updated_at: 'u.updated_at',
  first_name: 'u.first_name',
  last_name: 'u.last_name',
  email: 'u.email',
  role_name: 'r.name',
  is_active: 'u.is_active',
};

const makeUserModel = ({ Database, cacheGet, cacheSet, cacheDel }: any) => {
  const isUuidLike = (value: unknown) => {
    if (typeof value !== 'string') return false;
    const normalized = value.trim();
    if (!normalized) return false;
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(normalized);
  };

  const normalizeSessions = (sessions: any): UserSession[] => {
    if (!Array.isArray(sessions)) return [];
    return sessions.map((s) => {
      if (typeof s === 'string') {
        try {
          return JSON.parse(s);
        } catch {
          return null;
        }
      }
      return s;
    }).filter(Boolean) as UserSession[];
  };

  const mapAuthRow = (row: Record<string, any>): UserRow => ({
    id: row.id,
    email: row.email,
    first_name: row.first_name,
    last_name: row.last_name,
    full_name: row.full_name,
    department: row.department ?? null,
    manager_id: row.manager_id ?? null,
    role: row.role as UserRole,
    is_active: row.is_active,
    permissions: Array.isArray(row.permissions) ? row.permissions : [],
    sessions: normalizeSessions(row.sessions),
  });

  const mapUserResponse = (row: Record<string, any>) => ({
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    fullName: row.full_name,
    email: row.email,
    employeeId: row.employee_id,
    designation: row.designation,
    department: row.department,
    avatarUrl: row.avatar_url,
    phoneNumbers: row.phone_numbers,
    address: row.address,
    roleId: row.role_id,
    roleName: row.role_name,
    managerId: row.manager_id,
    managerName: row.manager_name ?? null,
    managerEmail: row.manager_email ?? null,
    isActive: row.is_active,
    permissions: row.permissions || [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    createdBy: row.created_by,
    createdByName: row.created_by_name ?? null,
    updatedBy: row.updated_by,
    updatedByName: row.updated_by_name ?? null,
    emailSent: row.email_sent,
    emailSentDate: row.email_sent_date,
  });

  const normalizeDateFilter = (value: unknown, options?: { endOfDay?: boolean }) => {
    if (!value) return undefined;
    if (value instanceof Date) {
      if (options?.endOfDay) {
        const date = new Date(value.getTime());
        date.setUTCHours(23, 59, 59, 999);
        return date;
      }
      return value;
    }
    if (typeof value !== 'string') return value;

    const trimmed = value.trim();
    if (!trimmed) return undefined;

    // If date-only, expand to start/end of day in UTC for inclusive filtering.
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      if (options?.endOfDay) {
        return new Date(`${trimmed}T23:59:59.999Z`);
      }
      return new Date(`${trimmed}T00:00:00.000Z`);
    }

    return new Date(trimmed);
  };

  // used by auth middleware
  const findForAuth = async (userId: string): Promise<UserRow | null> => {
  const cacheKey = `user:auth:v2:${userId}`;

  try {
    const cached = await cacheGet(cacheKey);
    if (cached) return cached;
  } catch {}

  const result = await Database.query(
    `SELECT
      u.id, u.email, u.first_name, u.last_name, u.full_name,
      u.department,
      u.manager_id,
      u.is_active, u.sessions,
      r.name AS role,
      CASE
        WHEN u.permissions IS NULL THEN
          CASE
            WHEN r.name = 'super_admin' THEN ARRAY['*']::text[]
            ELSE COALESCE(
              ARRAY(
                SELECT p.name
                FROM permissions p
                WHERE r.name = ANY(p.roles)
                AND p.is_active = true
              ), ARRAY[]::text[]
            )
          END
        ELSE u.permissions
      END AS permissions
     FROM users u
     LEFT JOIN roles r ON u.role_id = r.id
     WHERE u.id = $1`,
    [userId]
  );

  if (!result.rows[0]) return null;

  const user = mapAuthRow(result.rows[0]);

  try {
    await cacheSet(cacheKey, user, USER_AUTH_CACHE_TTL);
  } catch {}

  return user;
};

  const invalidateAuthCache = async (userId: string): Promise<void> => {
    await cacheDel(`user:auth:v2:${userId}`);
  };

  const getRoleByName = async (name: UserRole): Promise<{ id: string; name: string } | null> => {
    const result = await Database.query(
      'SELECT id, name FROM roles WHERE name = $1',
      [name]
    );

    return result.rows.length > 0 ? result.rows[0] : null;
  };

  const getRoleNameById = async (roleId?: string): Promise<string | null> => {
    if (!roleId) return null;
    const result = await Database.query(
      'SELECT name FROM roles WHERE id = $1',
      [roleId]
    );
    return result.rows.length > 0 ? result.rows[0].name : null;
  };

  const getPermissionsForRole = async (roleName?: string): Promise<string[]> => {
    if (!roleName) return [];
    if (roleName === 'super_admin') return ['*'];

    const result = await Database.query(
      `SELECT name
       FROM permissions
       WHERE $1 = ANY(roles)
       AND is_active = true`,
      [roleName]
    );

    return result.rows.map((r: any) => r.name);
  };

  const validateProvidedPermissions = async (permissions: string[]): Promise<string[]> => {
    if (permissions.length === 0) return [];
    const result = await Database.query(
      `SELECT name
       FROM permissions
       WHERE name = ANY($1::text[])
       AND is_active = true`,
      [permissions]
    );
    const existing = result.rows.map((r: any) => r.name);
    if (existing.length === 0) {
      throw new ConflictError('None of the provided permissions exist');
    }
    return existing;
  };

  const normalizePermissionsInput = (value: unknown): string[] | undefined => {
    if (value === undefined || value === null) return undefined;
    if (!Array.isArray(value)) return [];
    return value.filter((v) => typeof v === 'string') as string[];
  };

  const filterAssignablePermissions = (
    permissions: string[],
    allowedPermissions?: string[] | null,
  ): string[] => {
    const uniquePermissions = Array.from(new Set(permissions));
    if (!Array.isArray(allowedPermissions) || allowedPermissions.includes('*')) {
      return uniquePermissions;
    }

    const allowedSet = new Set(allowedPermissions);
    return uniquePermissions.filter((permission) => allowedSet.has(permission));
  };

  const mergeAssignablePermissionUpdates = async (
    userId: string,
    permissions: string[],
    allowedPermissions?: string[] | null,
  ): Promise<string[]> => {
    const assignablePermissions = filterAssignablePermissions(permissions, allowedPermissions);
    if (!Array.isArray(allowedPermissions) || allowedPermissions.includes('*')) {
      return assignablePermissions;
    }

    const existingUser = await getUserById(userId);
    const allowedSet = new Set(allowedPermissions);
    const preservedPermissions = ((existingUser?.permissions ?? []) as string[])
      .filter((permission) => !allowedSet.has(permission));

    return Array.from(new Set([...preservedPermissions, ...assignablePermissions]));
  };

  const createUser = async (userData: any, createdBy?: string, allowedPermissions?: string[] | null) => {
    const existing = await findByEmail(userData.email);
    if (existing) {
      throw new ConflictError('User with this email already exists');
    }

    let roleId = userData.roleId;
    let roleName = userData.roleName as string | undefined;
    if (userData.roleName && !roleId) {
      const role = await getRoleByName(userData.roleName);
      roleId = role?.id;
    }
    if (!roleName && roleId) {
      roleName = await getRoleNameById(roleId) || undefined;
    }

    const rolePermissions = await getPermissionsForRole(roleName);
    const providedPermissions = normalizePermissionsInput(userData.permissions);
    const hasProvidedPermissions = providedPermissions !== undefined;
    let finalPermissions = hasProvidedPermissions
      ? await validateProvidedPermissions(providedPermissions)
      : rolePermissions;
    finalPermissions = filterAssignablePermissions(finalPermissions, allowedPermissions);

    const fullName = `${userData.firstName} ${userData.lastName}`.trim();

    const result = await Database.query(
      `INSERT INTO users (
        first_name, last_name, full_name, email, password,
        role_id, designation, department, avatar_url, phone_numbers, address, permissions,
        manager_id, employee_id, is_active, created_at, updated_at, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, $16)
      RETURNING *`,
      [
        userData.firstName,
        userData.lastName,
        fullName,
        String(userData.email).toLowerCase(),
        userData.password ?? null,
        roleId,
        userData.designation ?? null,
        userData.department ?? null,
        userData.avatarUrl ?? null,
        userData.phoneNumbers || [],
        userData.address ? JSON.stringify(userData.address) : null,
        finalPermissions,
        userData.managerId ?? null,
        userData.employeeId ?? null,
        userData.isActive ?? true,
        createdBy,
      ]
    );

    const user = await getUserById(result.rows[0].id);

    await cacheDel(`user:email:${String(user?.email ?? userData.email).toLowerCase()}`);
    await invalidateAuthCache(result.rows[0].id);

    return user;
  };

  const updateUser = async (id: string, updates: any, updatedBy?: string, allowedPermissions?: string[] | null) => {
    const setClause: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    let roleId = updates.roleId;
    let roleName = updates.roleName as string | undefined;
    if (updates.roleName && !roleId) {
      const role = await getRoleByName(updates.roleName);
      roleId = role?.id;
    }
    if (!roleName && roleId) {
      roleName = await getRoleNameById(roleId) || undefined;
    }

    const fieldMapping: Record<string, string> = {
      firstName: 'first_name',
      lastName: 'last_name',
      password: 'password',
      roleId: 'role_id',
      managerId: 'manager_id',
      employeeId: 'employee_id',
      designation: 'designation',
      department: 'department',
      avatarUrl: 'avatar_url',
      phoneNumbers: 'phone_numbers',
      address: 'address',
      permissions: 'permissions',
      isActive: 'is_active',
      emailSent: 'email_sent',
    };

    const normalizedUpdates: Record<string, unknown> = { ...updates, roleId };
    const hasPermissionsUpdate = Object.prototype.hasOwnProperty.call(updates, 'permissions');
    if (hasPermissionsUpdate) {
      const providedPermissions = normalizePermissionsInput(updates.permissions) ?? [];
      normalizedUpdates.permissions = await mergeAssignablePermissionUpdates(
        id,
        await validateProvidedPermissions(providedPermissions),
        allowedPermissions,
      );
    }

    if (!hasPermissionsUpdate && roleName) {
      const rolePermissions = await getPermissionsForRole(roleName);
      normalizedUpdates.permissions = await mergeAssignablePermissionUpdates(id, rolePermissions, allowedPermissions);
    }

    for (const [key, value] of Object.entries(normalizedUpdates)) {
      if (value !== undefined && fieldMapping[key]) {
        if (key === 'address' && value) {
          setClause.push(`${fieldMapping[key]} = $${paramCount}::jsonb`);
          values.push(JSON.stringify(value));
        } else if (key === 'phoneNumbers' && value) {
          setClause.push(`${fieldMapping[key]} = $${paramCount}`);
          values.push(value);
        } else {
          setClause.push(`${fieldMapping[key]} = $${paramCount}`);
          values.push(value);
        }
        paramCount++;
      }
    }

    if (updates.firstName || updates.lastName) {
      const user = await getUserById(id);
      if (user) {
        const firstName = updates.firstName || user.firstName;
        const lastName = updates.lastName || user.lastName;
        setClause.push(`full_name = $${paramCount}`);
        values.push(`${firstName} ${lastName}`.trim());
        paramCount++;
      }
    }

    setClause.push(`updated_at = CURRENT_TIMESTAMP`);
    setClause.push(`updated_by = $${paramCount}`);
    values.push(updatedBy);
    paramCount++;

    values.push(id);

    const result = await Database.query(
      `UPDATE users
       SET ${setClause.join(', ')}
       WHERE id = $${paramCount}
       RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('User');
    }

    const user = await getUserById(id);

    await cacheDel(`user:id:${id}`);
    if (user?.email) {
      await cacheDel(`user:email:${user.email}`);
    }
    await invalidateAuthCache(id);

    return user;
  };

  const getMyReportees = async (filters: any, page: number = 1, limit: number = 10) => {
    const conditions: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    if (filters.managerId) {
      conditions.push(`u.manager_id = $${paramCount}`);
      values.push(filters.managerId);
      paramCount++;
    }

    if (filters.search) {
      conditions.push(`(
        u.first_name ILIKE $${paramCount} OR
        u.last_name ILIKE $${paramCount} OR
        COALESCE(u.full_name, '') ILIKE $${paramCount}
      )`);
      values.push(`%${filters.search}%`);
      paramCount++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countQuery = `SELECT COUNT(*) FROM users u ${whereClause}`;
    const countResult = await Database.query(countQuery, values);
    const total = parseInt(countResult.rows[0].count);

    const dataQuery = `
      SELECT u.id, u.full_name
      FROM users u
      ${whereClause}
      ORDER BY u.full_name ASC
      LIMIT $${paramCount} OFFSET $${paramCount + 1}
    `;
    values.push(limit, (page - 1) * limit);

    const result = await Database.query(dataQuery, values);

    return {
      users: result.rows.map((row: Record<string, any>) => ({
        id: row.id,
        fullName: row.full_name,
      })),
      total,
    };
  };

  const getAllUsers = async (filters: any, page: number = 1, limit: number = 10) => {
    let query = `
      SELECT
        u.id, u.first_name, u.last_name, u.full_name, u.email,
        u.address, u.phone_numbers, u.designation, u.department, u.avatar_url, u.is_active, u.employee_id,
        u.manager_id, m.full_name AS manager_name, m.email AS manager_email,
        creator.full_name AS created_by_name,
        updater.full_name AS updated_by_name,
        ${EFFECTIVE_PERMISSIONS_SQL} AS permissions, u.created_at, u.updated_at, u.created_by, u.updated_by,
        u.role_id, u.sessions, u.email_sent, u.email_sent_date,
        r.name as role_name
      FROM users u
      LEFT JOIN roles r ON u.role_id = r.id
      LEFT JOIN users m ON u.manager_id = m.id
      LEFT JOIN users creator ON u.created_by = creator.id
      LEFT JOIN users updater ON u.updated_by = updater.id
      WHERE 1=1
    `;

    const conditions: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    if (filters.search) {
      conditions.push(`(
        u.first_name ILIKE $${paramCount} OR
        u.last_name ILIKE $${paramCount} OR
        COALESCE(u.full_name, '') ILIKE $${paramCount} OR
        u.email ILIKE $${paramCount} OR
        u.employee_id ILIKE $${paramCount} OR
        COALESCE(array_to_string(u.phone_numbers, ' '), '') ILIKE $${paramCount}
      )`);
      values.push(`%${filters.search}%`);
      paramCount++;
    }

    if (filters.roleName) {
      conditions.push(`r.name = $${paramCount}`);
      values.push(filters.roleName);
      paramCount++;
    }

    if (filters.isActive !== undefined) {
      conditions.push(`u.is_active = $${paramCount}`);
      values.push(filters.isActive);
      paramCount++;
    }

    if (filters.department) {
      conditions.push(`u.department = $${paramCount}`);
      values.push(filters.department);
      paramCount++;
    }

    if (filters.designation) {
      conditions.push(`u.designation ILIKE $${paramCount}`);
      values.push(`%${filters.designation}%`);
      paramCount++;
    }

    if (filters.createdBy) {
      const createdBy = String(filters.createdBy).trim();
      if (isUuidLike(createdBy)) {
        conditions.push(`u.created_by = $${paramCount}`);
        values.push(createdBy);
      } else {
        conditions.push(`(
          COALESCE(creator.full_name, '') ILIKE $${paramCount}
          OR COALESCE(creator.email, '') ILIKE $${paramCount}
          OR u.created_by::text ILIKE $${paramCount}
        )`);
        values.push(`%${createdBy}%`);
      }
      paramCount++;
    }

    if (filters.updatedBy) {
      const updatedBy = String(filters.updatedBy).trim();
      if (isUuidLike(updatedBy)) {
        conditions.push(`u.updated_by = $${paramCount}`);
        values.push(updatedBy);
      } else {
        conditions.push(`(
          COALESCE(updater.full_name, '') ILIKE $${paramCount}
          OR COALESCE(updater.email, '') ILIKE $${paramCount}
          OR u.updated_by::text ILIKE $${paramCount}
        )`);
        values.push(`%${updatedBy}%`);
      }
      paramCount++;
    }

    if (filters.createdFrom) {
      conditions.push(`u.created_at >= $${paramCount}`);
      values.push(normalizeDateFilter(filters.createdFrom));
      paramCount++;
    }

    if (filters.createdTo) {
      conditions.push(`u.created_at <= $${paramCount}`);
      values.push(normalizeDateFilter(filters.createdTo, { endOfDay: true }));
      paramCount++;
    }

    if (filters.updatedFrom) {
      conditions.push(`u.updated_at >= $${paramCount}`);
      values.push(normalizeDateFilter(filters.updatedFrom));
      paramCount++;
    }

    if (filters.updatedTo) {
      conditions.push(`u.updated_at <= $${paramCount}`);
      values.push(normalizeDateFilter(filters.updatedTo, { endOfDay: true }));
      paramCount++;
    }

    if (filters.excludeUserId) {
      conditions.push(`u.id <> $${paramCount}`);
      values.push(filters.excludeUserId);
      paramCount++;
    }

    if (filters.excludeRole) {
      conditions.push(`COALESCE(r.name, '') <> $${paramCount}`);
      values.push(filters.excludeRole);
      paramCount++;
    }

    if (filters.emailSentFrom) {
      conditions.push(`u.email_sent_date >= $${paramCount}`);
      values.push(filters.emailSentFrom);
      paramCount++;
    }

    if (filters.emailSentTo) {
      conditions.push(`u.email_sent_date <= $${paramCount}`);
      values.push(filters.emailSentTo);
      paramCount++;
    }

    // Default: return active users only.
    // When `getAllUser` is passed, include both active and inactive users.
    if (!filters?.getAllUser && filters?.isActive === undefined) {
      conditions.push(`u.is_active = true`);
    }

    if (conditions.length > 0) {
      query += ` AND ${conditions.join(' AND ')}`;
    }

    const countQuery = `SELECT COUNT(*) FROM users u LEFT JOIN roles r ON u.role_id = r.id WHERE 1=1 ${conditions.length ? ' AND ' + conditions.join(' AND ') : ''}`;
    const countResult = await Database.query(countQuery, values);
    const total = parseInt(countResult.rows[0].count);

    const requestedSortBy = typeof filters.sortBy === 'string' ? filters.sortBy : undefined;
    const sortBy = requestedSortBy && USER_SORT_COLUMNS[requestedSortBy]
      ? USER_SORT_COLUMNS[requestedSortBy]
      : 'u.created_at';
    const sortOrder = filters.sortOrder === 'asc' ? 'ASC' : 'DESC';

    query += ` ORDER BY ${sortBy} ${sortOrder} LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    values.push(limit, (page - 1) * limit);

    const result = await Database.query(query, values);

    return {
      users: result.rows.map(mapUserResponse),
      total,
    };
  };

  const getUserById = async (id: string) => {
    const result = await Database.query(
      `SELECT
        u.id, u.first_name, u.last_name, u.full_name, u.email,
        u.address, u.phone_numbers, u.designation, u.department, u.avatar_url, u.is_active, u.employee_id,
        u.manager_id, m.full_name AS manager_name, m.email AS manager_email,
        creator.full_name AS created_by_name,
        updater.full_name AS updated_by_name,
        ${EFFECTIVE_PERMISSIONS_SQL} AS permissions, u.created_at, u.updated_at, u.created_by, u.updated_by,
        u.role_id, u.sessions, u.email_sent, u.email_sent_date,
        r.name as role_name
      FROM users u
      LEFT JOIN roles r ON u.role_id = r.id
      LEFT JOIN users m ON u.manager_id = m.id
      LEFT JOIN users creator ON u.created_by = creator.id
      LEFT JOIN users updater ON u.updated_by = updater.id
      WHERE u.id = $1`,
      [id]
    );

    if (result.rows.length === 0) return null;

    return mapUserResponse(result.rows[0]);
  };

  const findByEmployeeId = async (employeeId: string, excludeUserId?: string) => {
    let query = `SELECT id FROM users WHERE employee_id = $1`;
    let params: any[] = [employeeId];

    if (excludeUserId) {
      query += ` AND id != $2`;
      params.push(excludeUserId);
    }

    const result = await Database.query(query, params);
    return result.rows.length > 0 ? result.rows[0] : null;
  };

  const listActiveUserIds = async (): Promise<string[]> => {
    const result = await Database.query(
      `SELECT u.id
       FROM users u
       WHERE u.is_active = true`,
    );

    return result.rows
      .map((row: Record<string, any>) => String(row.id || "").trim())
      .filter(Boolean);
  };

  const findByEmail = async (email: string) => {
    const cacheKey = `user:email:${String(email).toLowerCase()}`;
    const cached = await cacheGet(cacheKey);
    if (cached) return cached;

    const result = await Database.query(
      `SELECT
        u.id, u.first_name, u.last_name, u.full_name, u.email, u.password,
        u.address, u.phone_numbers, u.designation, u.department, u.avatar_url, u.is_active, u.employee_id,
        u.reset_password_token, u.reset_password_token_expiry, u.reset_password_attempts,
        u.verify_email_token, ${EFFECTIVE_PERMISSIONS_SQL} AS permissions, u.created_at, u.updated_at,
        u.role_id, u.sessions, u.email_sent, u.email_sent_date,
        r.name as role_name
      FROM users u
      LEFT JOIN roles r ON u.role_id = r.id
      WHERE LOWER(u.email) = LOWER($1)`,
      [email]
    );

    if (result.rows.length === 0) return null;

    const user = result.rows[0];
    await cacheSet(cacheKey, user, 150);
    return user;
  };

  const isManagerAssignmentCircular = async (
    userId: string,
    managerId: string,
  ): Promise<boolean> => {
    const result = await Database.query(
      `WITH RECURSIVE manager_chain AS (
         SELECT id, manager_id
         FROM users
         WHERE id = $1
         UNION ALL
         SELECT u.id, u.manager_id
         FROM users u
         INNER JOIN manager_chain mc ON u.id = mc.manager_id
       )
       SELECT 1
       FROM manager_chain
       WHERE id = $2
       LIMIT 1`,
      [managerId, userId],
    );

    return result.rows.length > 0;
  };

  const isUserInManagerChain = async (
    userId: string,
    possibleManagerId: string,
  ): Promise<boolean> => {
    const result = await Database.query(
      `WITH RECURSIVE manager_chain AS (
         SELECT id, manager_id
         FROM users
         WHERE id = $1
         UNION ALL
         SELECT u.id, u.manager_id
         FROM users u
         INNER JOIN manager_chain mc ON u.id = mc.manager_id
       )
       SELECT 1
       FROM manager_chain
       WHERE id = $2
       LIMIT 1`,
      [userId, possibleManagerId],
    );

    return result.rows.length > 0;
  };

  const deleteUser = async (id: string): Promise<void> => {
    const result = await Database.query(
      'DELETE FROM users WHERE id = $1 RETURNING id, email',
      [id]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('User');
    }

    await cacheDel(`user:id:${id}`);
    await cacheDel(`user:email:${result.rows[0].email}`);
    await invalidateAuthCache(id);
  };

  const bulkDeleteUsers = async (ids: string[]): Promise<{ success: string[]; failed: string[] }> => {
    const success: string[] = [];
    const failed: string[] = [];

    for (const id of ids) {
      try {
        const result = await Database.query(
          'DELETE FROM users WHERE id = $1 RETURNING id, email',
          [id]
        );

        if (result.rows.length > 0) {
          success.push(id);
          await cacheDel(`user:id:${id}`);
          await cacheDel(`user:email:${result.rows[0].email}`);
          await invalidateAuthCache(id);
        } else {
          failed.push(id);
        }
      } catch (err) {
        console.error('bulkDeleteUsers delete failed', { id, err });
        failed.push(id);
      }
    }

    return { success, failed };
  };

  const toggleUserStatus = async (id: string, isActive: boolean, updatedBy?: string) => {
    return updateUser(id, { isActive }, updatedBy);
  };

  const toggleDailyEmailPreference = async (id: string, emailSent: boolean, updatedBy?: string) => {
    return updateUser(id, { emailSent }, updatedBy);
  };

  const addSession = async (userId: string, session: UserSession) => {
    await Database.query(
      `UPDATE users
       SET sessions = COALESCE(sessions, ARRAY[]::jsonb[]) || ARRAY[$1::jsonb],
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [JSON.stringify(session), userId]
    );

    await invalidateAuthCache(userId);
  };

  const removeSession = async (userId: string, sessionId: string) => {
    await Database.query(
      `UPDATE users
       SET sessions = COALESCE(
         (SELECT array_agg(s) FROM unnest(COALESCE(sessions, ARRAY[]::jsonb[])) s
          WHERE s->>'session_id' <> $1),
         ARRAY[]::jsonb[]
       ),
       updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [sessionId, userId]
    );

    await invalidateAuthCache(userId);
  };

  const removeExpiredSessions = async (userId: string) => {
    await Database.query(
      `UPDATE users
       SET sessions = COALESCE(
         (SELECT array_agg(s) FROM unnest(COALESCE(sessions, ARRAY[]::jsonb[])) s
          WHERE (s->>'expires_at')::timestamptz > NOW()),
         ARRAY[]::jsonb[]
       ),
       updated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [userId]
    );

    await invalidateAuthCache(userId);
  };

  const removeAllExpiredSessions = async () => {
    const result = await Database.query(
      `UPDATE users
       SET sessions = COALESCE(
         (SELECT array_agg(s) FROM unnest(COALESCE(sessions, ARRAY[]::jsonb[])) s
          WHERE (s->>'expires_at')::timestamptz > NOW()),
         ARRAY[]::jsonb[]
       ),
       updated_at = CURRENT_TIMESTAMP
       WHERE sessions IS NOT NULL
         AND EXISTS (
           SELECT 1 FROM unnest(sessions) s
           WHERE (s->>'expires_at')::timestamptz <= NOW()
         )
       RETURNING id`,
    );

    return result.rowCount ?? 0;
  };

  const clearSessions = async (userId: string) => {
    await Database.query(
      `UPDATE users
       SET sessions = ARRAY[]::jsonb[],
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [userId]
    );

    await invalidateAuthCache(userId);
  };

  const clearSessionsExcept = async (userId: string, sessionId: string) => {
    await Database.query(
      `UPDATE users
       SET sessions = COALESCE(
         (SELECT array_agg(s) FROM unnest(COALESCE(sessions, ARRAY[]::jsonb[])) s
          WHERE s->>'session_id' = $1),
         ARRAY[]::jsonb[]
       ),
       updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [sessionId, userId]
    );

    await invalidateAuthCache(userId);
  };

  const getUsersPendingDailyDigest = async ({
    localDate,
    includeClients = false,
    stageNearDays = 3,
    timeZone = "Asia/Kolkata",
  }: {
    localDate: string;
    includeClients?: boolean;
    stageNearDays?: number;
    timeZone?: string;
  }) => {
    const normalizeJsonArray = <T>(value: unknown): T[] =>
      Array.isArray(value) ? (value as T[]) : [];

    const result = await Database.query(
      `
        WITH pending_users AS (
          SELECT
            u.id,
            u.email,
            u.first_name,
            u.last_name,
            u.full_name,
            u.department,
            r.name AS role_name,
            u.created_at
          FROM users u
          LEFT JOIN roles r ON r.id = u.role_id
          WHERE u.is_active = true
            AND u.email_sent = true
            AND COALESCE(NULLIF(BTRIM(u.email), ''), NULL) IS NOT NULL
            AND ($2::boolean = true OR COALESCE(r.name, '') <> 'client')
            AND (u.email_sent_date IS NULL OR u.email_sent_date < $1::date)
        )
        SELECT
          pu.id,
          pu.email,
          pu.first_name,
          pu.last_name,
          pu.full_name,
          pu.role_name,
          pu.department,
          COALESCE(project_stats.total_assigned_projects, 0)::int AS total_assigned_projects,
          COALESCE(project_stats.near_stage_projects, '[]'::jsonb) AS near_stage_projects,
          COALESCE(task_stats.total_assigned_tasks, 0)::int AS total_assigned_tasks,
          COALESCE(task_stats.pending_tasks, 0)::int AS pending_tasks,
          COALESCE(task_stats.due_today_tasks, '[]'::jsonb) AS due_today_tasks,
          COALESCE(task_stats.overdue_tasks, '[]'::jsonb) AS overdue_tasks,
          COALESCE(follow_up_stats.due_today_follow_ups, '[]'::jsonb) AS due_today_follow_ups,
          COALESCE(lead_stats.total_assigned_leads, 0)::int AS total_assigned_leads,
          COALESCE(lead_stats.new_leads, 0)::int AS new_leads,
          COALESCE(lead_stats.follow_up_leads, 0)::int AS follow_up_leads,
          COALESCE(lead_stats.opportunity_leads, 0)::int AS opportunity_leads,
          COALESCE(lead_stats.assigned_leads, '[]'::jsonb) AS assigned_leads,
          (pu.department = 'after_sales_support') AS is_after_sales_support,
          COALESCE(dispatch_stats.summary, '{}'::jsonb) AS dispatch_summary,
          COALESCE(dispatch_stats.items, '[]'::jsonb) AS dispatch_items,
          COALESCE(testing_stats.summary, '{}'::jsonb) AS testing_summary,
          COALESCE(testing_stats.items, '[]'::jsonb) AS testing_devices
        FROM pending_users pu
        LEFT JOIN LATERAL (
          SELECT
            COUNT(*)::int AS total_assigned_projects,
            COALESCE(
              JSONB_AGG(
                JSONB_BUILD_OBJECT(
                  'id', p.id,
                  'name', p.name,
                  'stage_name', COALESCE(stage_entry.stage_name, s.name),
                  'expected_end_date', stage_entry.expected_end_date,
                  'days_remaining', (stage_entry.expected_end_date - $1::date)::int
                )
                ORDER BY stage_entry.expected_end_date ASC, p.name ASC
              ) FILTER (
                WHERE stage_entry.expected_end_date IS NOT NULL
                  AND stage_entry.expected_end_date >= $1::date
                  AND stage_entry.expected_end_date <= ($1::date + $3::int)
              ),
              '[]'::jsonb
            ) AS near_stage_projects
          FROM projects p
          LEFT JOIN stages s ON s.id = p.stage_id
          LEFT JOIN LATERAL (
            SELECT
              entry ->> 'stage_name' AS stage_name,
              NULLIF(entry ->> 'expected_end_date', '')::date AS expected_end_date
            FROM jsonb_array_elements(COALESCE(p.timeline -> 'timeline', '[]'::jsonb)) entry
            WHERE entry ->> 'stage_id' = p.stage_id::text
            ORDER BY COALESCE(NULLIF(entry ->> 'changed_at', ''), '1970-01-01T00:00:00Z') DESC
            LIMIT 1
          ) stage_entry ON true
          WHERE p.is_active = true
            AND pu.id = ANY(COALESCE(p.assigned_to, ARRAY[]::uuid[]))
        ) project_stats ON true
        LEFT JOIN LATERAL (
          SELECT
            COUNT(*)::int AS total_assigned_tasks,
            COUNT(*) FILTER (WHERE t.status IN ('todo', 'inprogress', 'pause'))::int AS pending_tasks,
            COALESCE(
              JSONB_AGG(
                JSONB_BUILD_OBJECT(
                  'id', t.id,
                  'title', t.title,
                  'priority', t.priority,
                  'due_date', t.due_date,
                  'project_name', p.name
                )
                ORDER BY t.due_date ASC, t.title ASC
              ) FILTER (
                WHERE t.due_date = $1::date
                  AND t.status NOT IN ('completed', 'cancelled')
              ),
              '[]'::jsonb
            ) AS due_today_tasks,
            COALESCE(
              JSONB_AGG(
                JSONB_BUILD_OBJECT(
                  'id', t.id,
                  'title', t.title,
                  'priority', t.priority,
                  'due_date', t.due_date,
                  'project_name', p.name,
                  'days_overdue', ($1::date - t.due_date)::int
                )
                ORDER BY t.due_date ASC, t.title ASC
              ) FILTER (
                WHERE t.due_date < $1::date
                  AND t.status NOT IN ('completed', 'cancelled')
              ),
              '[]'::jsonb
            ) AS overdue_tasks
          FROM tasks t
          LEFT JOIN projects p ON p.id = t.project_id
          WHERE t.assigned_to = pu.id
        ) task_stats ON true
        LEFT JOIN LATERAL (
          SELECT
            COALESCE(
              JSONB_AGG(
                JSONB_BUILD_OBJECT(
                  'id', f.id,
                  'title', f.title,
                  'description', f.description,
                  'status', f.status,
                  'follow_up_type', f.follow_up_type,
                  'follow_up_date', f.follow_up_date,
                  'next_follow_up_date', f.next_follow_up_date,
                  'contact_type', f.contact_type,
                  'contact_name', COALESCE(org_contact.name, my_contact.name, file_contact.name, lead_file_contact.name, lead_org_contact.name, lead_my_contact.name),
                  'contact_designation', COALESCE(org_contact.designation, my_contact.designation, file_contact.designation, lead_file_contact.designation, lead_org_contact.designation, lead_my_contact.designation),
                  'company_name', COALESCE(org_company.name, my_company.name, file_company.name, lead_file_company.name, lead_org_company.name, lead_my_company.name),
                  'lead_status', lead_contact.status,
                  'contact_emails', CASE
                    WHEN org_contact.id IS NOT NULL THEN COALESCE(to_jsonb(org_contact.emails), '[]'::jsonb)
                    WHEN my_contact.id IS NOT NULL THEN COALESCE(to_jsonb(my_contact.email), '[]'::jsonb)
                    WHEN file_contact.id IS NOT NULL THEN COALESCE(to_jsonb(file_contact.email), '[]'::jsonb)
                    WHEN lead_file_contact.id IS NOT NULL THEN COALESCE(to_jsonb(lead_file_contact.email), '[]'::jsonb)
                    WHEN lead_org_contact.id IS NOT NULL THEN COALESCE(to_jsonb(lead_org_contact.emails), '[]'::jsonb)
                    ELSE COALESCE(to_jsonb(lead_my_contact.email), '[]'::jsonb)
                  END,
                  'contact_phone_numbers', CASE
                    WHEN org_contact.id IS NOT NULL THEN COALESCE(to_jsonb(org_contact.phone_numbers), '[]'::jsonb)
                    WHEN my_contact.id IS NOT NULL THEN COALESCE(to_jsonb(my_contact.phone_no), '[]'::jsonb)
                    WHEN file_contact.id IS NOT NULL THEN COALESCE(to_jsonb(file_contact.phone_no), '[]'::jsonb)
                    WHEN lead_file_contact.id IS NOT NULL THEN COALESCE(to_jsonb(lead_file_contact.phone_no), '[]'::jsonb)
                    WHEN lead_org_contact.id IS NOT NULL THEN COALESCE(to_jsonb(lead_org_contact.phone_numbers), '[]'::jsonb)
                    ELSE COALESCE(to_jsonb(lead_my_contact.phone_no), '[]'::jsonb)
                  END,
                  'project_names', COALESCE(project_links.project_names, '[]'::jsonb)
                )
                ORDER BY f.next_follow_up_date ASC NULLS LAST, f.created_at ASC, f.id ASC
              ),
              '[]'::jsonb
            ) AS due_today_follow_ups
          FROM follow_ups f
          LEFT JOIN contacts org_contact
            ON f.contact_type = 'organization'
           AND org_contact.id::text = f.contact_id
          LEFT JOIN companies org_company
            ON org_company.id = org_contact.company_id
          LEFT JOIN my_contacts my_contact
            ON f.contact_type = 'my_contact'
           AND my_contact.id::text = f.contact_id
          LEFT JOIN companies my_company
            ON my_company.id = my_contact.company_id
          LEFT JOIN file_contacts file_contact
            ON f.contact_type = 'file_contact'
           AND file_contact.id::text = f.contact_id
           AND file_contact.deleted_at IS NULL
          LEFT JOIN companies file_company
            ON file_company.id = file_contact.company_id
          LEFT JOIN leads lead_contact
            ON f.contact_type = 'lead'
           AND lead_contact.id::text = f.contact_id
          LEFT JOIN file_contacts lead_file_contact
            ON COALESCE(lead_contact.contact_type, 'file_contact') = 'file_contact'
           AND lead_file_contact.id::text = lead_contact.contact_id
           AND lead_file_contact.deleted_at IS NULL
          LEFT JOIN companies lead_file_company
            ON lead_file_company.id = lead_file_contact.company_id
          LEFT JOIN contacts lead_org_contact
            ON lead_contact.contact_type = 'organization'
           AND lead_org_contact.id::text = lead_contact.contact_id
          LEFT JOIN companies lead_org_company
            ON lead_org_company.id = lead_org_contact.company_id
          LEFT JOIN my_contacts lead_my_contact
            ON lead_contact.contact_type = 'my_contact'
           AND lead_my_contact.id::text = lead_contact.contact_id
           AND lead_my_contact.deleted_at IS NULL
          LEFT JOIN companies lead_my_company
            ON lead_my_company.id = lead_my_contact.company_id
          LEFT JOIN LATERAL (
            SELECT
              COALESCE(
                JSONB_AGG(project_ref.name ORDER BY project_ref.name ASC),
                '[]'::jsonb
              ) AS project_names
            FROM (
              SELECT DISTINCT p.name
              FROM projects p
              WHERE p.is_active = true
                AND f.contact_type = 'organization'
                AND f.contact_id IS NOT NULL
                AND f.contact_id::text = ANY(COALESCE(p.contacts_id, ARRAY[]::uuid[])::text[])
            ) project_ref
          ) project_links ON true
          WHERE f.created_by = pu.id
            AND f.next_follow_up_date IS NOT NULL
            AND (f.next_follow_up_date AT TIME ZONE $4)::date = $1::date
        ) follow_up_stats ON true
        LEFT JOIN LATERAL (
          SELECT
            COUNT(*)::int AS total_assigned_leads,
            COUNT(*) FILTER (WHERE l.status = 'new')::int AS new_leads,
            COUNT(*) FILTER (WHERE l.status = 'follow_up')::int AS follow_up_leads,
            COUNT(*) FILTER (WHERE l.status = 'opportunity')::int AS opportunity_leads,
            COALESCE(
              JSONB_AGG(
                JSONB_BUILD_OBJECT(
                  'id', lead_item.id,
                  'status', lead_item.status,
                  'description', lead_item.description,
                  'created_at', lead_item.created_at,
                  'contact_type', lead_item.contact_type,
                  'contact_name', lead_item.contact_name,
                  'company_name', lead_item.company_name,
                  'email', lead_item.email,
                  'phone_no', lead_item.phone_no,
                  'designation', lead_item.designation,
                  'city', lead_item.city,
                  'state', lead_item.state
                )
                ORDER BY lead_item.created_at DESC, lead_item.id DESC
              ),
              '[]'::jsonb
            ) AS assigned_leads
          FROM leads l
          LEFT JOIN LATERAL (
            SELECT
              l.id,
              l.status,
              l.description,
              l.created_at,
              COALESCE(l.contact_type, 'file_contact') AS contact_type,
              COALESCE(fc.name, c.name, mc.name) AS contact_name,
              company.name AS company_name,
              COALESCE(fc.email, c.emails, mc.email, ARRAY[]::text[]) AS email,
              COALESCE(fc.phone_no, c.phone_numbers, mc.phone_no, ARRAY[]::text[]) AS phone_no,
              COALESCE(fc.designation, c.designation, mc.designation) AS designation,
              COALESCE(fc.city, c.city, mc.city) AS city,
              COALESCE(fc.state, c.state, mc.state) AS state
            FROM leads lead_ref
            LEFT JOIN file_contacts fc
              ON COALESCE(lead_ref.contact_type, 'file_contact') = 'file_contact'
             AND fc.id::text = lead_ref.contact_id
             AND fc.deleted_at IS NULL
            LEFT JOIN contacts c
              ON lead_ref.contact_type = 'organization'
             AND c.id::text = lead_ref.contact_id
            LEFT JOIN my_contacts mc
              ON lead_ref.contact_type = 'my_contact'
             AND mc.id::text = lead_ref.contact_id
             AND mc.deleted_at IS NULL
            LEFT JOIN companies company
              ON company.id = COALESCE(fc.company_id, c.company_id, mc.company_id)
            WHERE lead_ref.id = l.id
          ) lead_item ON true
          WHERE pu.id = ANY(COALESCE(l.assigned_users, ARRAY[]::uuid[]))
             OR l.created_by = pu.id
        ) lead_stats ON true
        LEFT JOIN LATERAL (
          SELECT
            JSONB_BUILD_OBJECT(
              'pending_dispatch_count', COUNT(*) FILTER (WHERE o.actual_dispatch_date IS NULL),
              'dispatched_count', COUNT(*) FILTER (WHERE o.actual_dispatch_date IS NOT NULL),
              'expected_today_count', COUNT(*) FILTER (WHERE o.actual_dispatch_date IS NULL AND o.expected_dispatch_date = $1::date),
              'overdue_dispatch_count', COUNT(*) FILTER (WHERE o.actual_dispatch_date IS NULL AND o.expected_dispatch_date < $1::date),
              'expected_within_30_days_count', COUNT(*) FILTER (
                WHERE o.actual_dispatch_date IS NULL
                  AND o.expected_dispatch_date IS NOT NULL
                  AND o.expected_dispatch_date >= $1::date
                  AND o.expected_dispatch_date <= ($1::date + 30)
              )
            ) AS summary,
            COALESCE(
              JSONB_AGG(
                JSONB_BUILD_OBJECT(
                  'id', dispatch_item.id,
                  'po_number', dispatch_item.po_number,
                  'status', dispatch_item.status,
                  'project_name', dispatch_item.project_name,
                  'company_name', dispatch_item.company_name,
                  'expected_dispatch_date', dispatch_item.expected_dispatch_date,
                  'actual_dispatch_date', dispatch_item.actual_dispatch_date,
                  'days_overdue', dispatch_item.days_overdue
                )
                ORDER BY dispatch_item.expected_dispatch_date ASC NULLS LAST, dispatch_item.po_number ASC NULLS LAST
              ) FILTER (WHERE dispatch_item.id IS NOT NULL),
              '[]'::jsonb
            ) AS items
          FROM orders o
          LEFT JOIN LATERAL (
            SELECT
              o.id,
              o.po_number,
              o.status,
              p.name AS project_name,
              c.name AS company_name,
              o.expected_dispatch_date,
              o.actual_dispatch_date,
              CASE
                WHEN o.actual_dispatch_date IS NULL AND o.expected_dispatch_date < $1::date
                THEN ($1::date - o.expected_dispatch_date)::int
                ELSE NULL
              END AS days_overdue
            FROM orders order_ref
            LEFT JOIN projects p ON p.id = order_ref.project_id
            LEFT JOIN companies c ON c.id = order_ref.company_id
            WHERE order_ref.id = o.id
              AND order_ref.actual_dispatch_date IS NULL
              AND order_ref.expected_dispatch_date IS NOT NULL
              AND order_ref.expected_dispatch_date <= ($1::date + 30)
          ) dispatch_item ON true
          WHERE pu.department = 'after_sales_support'
        ) dispatch_stats ON true
        LEFT JOIN LATERAL (
          SELECT
            JSONB_BUILD_OBJECT(
              'total_testing_devices', COUNT(*),
              'in_production_count', COUNT(*) FILTER (WHERE td.status = 'in_production'),
              'panel_ready_count', COUNT(*) FILTER (WHERE td.status = 'panel_ready'),
              'testing_in_progress_count', COUNT(*) FILTER (WHERE td.status = 'testing_in_progress'),
              'testing_completed_count', COUNT(*) FILTER (WHERE td.status = 'testing_completed'),
              'updated_today_count', COUNT(*) FILTER (WHERE (td.updated_at AT TIME ZONE $4)::date = $1::date)
            ) AS summary,
            COALESCE(
              JSONB_AGG(
                JSONB_BUILD_OBJECT(
                  'id', td.id,
                  'project_name', p.name,
                  'epc', p.epc,
                  'type', td.type,
                  'device', td.device,
                  'rs_no', td.rs_no,
                  'serial_number', td.serial_number,
                  'imei_number', td.imei_number,
                  'mac_no', td.mac_no,
                  'router_no', td.router_no,
                  'sim_number', td.sim_number,
                  'status', td.status,
                  'tested_by_name', tester.full_name,
                  'updated_at', td.updated_at
                )
                ORDER BY td.updated_at DESC NULLS LAST, td.created_at DESC, td.id DESC
              ) FILTER (WHERE td.status <> 'testing_completed' OR (td.updated_at AT TIME ZONE $4)::date = $1::date),
              '[]'::jsonb
            ) AS items
          FROM testing_devices td
          LEFT JOIN projects p ON p.id = td.project_id
          LEFT JOIN users tester ON tester.id = td.tested_by
          WHERE pu.department = 'after_sales_support'
        ) testing_stats ON true
        ORDER BY pu.created_at ASC
      `,
      [localDate, includeClients, stageNearDays, timeZone],
    );

    return result.rows.map((row: Record<string, any>) => ({
      id: row.id as string,
      email: row.email as string,
      firstName: row.first_name as string | undefined,
      lastName: row.last_name as string | undefined,
      fullName: row.full_name as string | undefined,
      roleName: row.role_name as string | undefined,
      totalAssignedProjects: Number(row.total_assigned_projects ?? 0),
      nearStageProjects: normalizeJsonArray<Record<string, any>>(
        row.near_stage_projects,
      ),
      totalAssignedTasks: Number(row.total_assigned_tasks ?? 0),
      pendingTasks: Number(row.pending_tasks ?? 0),
      dueTodayTasks: normalizeJsonArray<Record<string, any>>(
        row.due_today_tasks,
      ),
      overdueTasks: normalizeJsonArray<Record<string, any>>(
        row.overdue_tasks,
      ),
      dueTodayFollowUps: normalizeJsonArray<Record<string, any>>(
        row.due_today_follow_ups,
      ),
      totalAssignedLeads: Number(row.total_assigned_leads ?? 0),
      newLeads: Number(row.new_leads ?? 0),
      followUpLeads: Number(row.follow_up_leads ?? 0),
      opportunityLeads: Number(row.opportunity_leads ?? 0),
      assignedLeads: normalizeJsonArray<Record<string, any>>(
        row.assigned_leads,
      ),
      isAfterSalesSupport: row.is_after_sales_support === true,
      dispatchSummary:
        row.dispatch_summary && typeof row.dispatch_summary === "object"
          ? row.dispatch_summary
          : {},
      dispatchItems: normalizeJsonArray<Record<string, any>>(
        row.dispatch_items,
      ),
      testingSummary:
        row.testing_summary && typeof row.testing_summary === "object"
          ? row.testing_summary
          : {},
      testingDevices: normalizeJsonArray<Record<string, any>>(
        row.testing_devices,
      ),
    }));
  };

  const markDailyDigestSent = async ({
    userId,
    localDate,
  }: {
    userId: string;
    localDate: string;
  }) => {
    await Database.query(
      `UPDATE users
       SET email_sent_date = $2::date,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [userId, localDate],
    );
  };

  return {
    findForAuth,
    invalidateAuthCache,
    getRoleByName,
    getRoleNameById,
    createUser,
    updateUser,
    getMyReportees,
    getAllUsers,
    getUserById,
    listActiveUserIds,
    findByEmployeeId,
    findByEmail,
    isManagerAssignmentCircular,
    isUserInManagerChain,
    deleteUser,
    bulkDeleteUsers,
    toggleUserStatus,
    toggleDailyEmailPreference,
    addSession,
    removeSession,
    removeExpiredSessions,
    removeAllExpiredSessions,
    clearSessions,
    clearSessionsExcept,
    getUsersPendingDailyDigest,
    markDailyDigestSent,
  };
};

export default makeUserModel;
