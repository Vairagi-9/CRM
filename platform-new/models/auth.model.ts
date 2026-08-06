import { UserRole } from '../enums/role.enum';

const makeAuthModel = ({ Database, cacheGet, cacheSet, cacheDel }: any) => {
  const mapUserRow = (row: Record<string, any>) => ({
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    fullName: row.full_name,
    email: row.email,
    password: row.password,
    roleId: row.role_id,
    roleName: row.role_name as UserRole,
    isActive: row.is_active,
    resetPasswordToken: row.reset_password_token,
    resetPasswordTokenExpiry: row.reset_password_token_expiry,
    resetPasswordAttempts: row.reset_password_attempts,
    verifyEmailToken: row.verify_email_token,
    permissions: Array.isArray(row.permissions) ? row.permissions : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });

  const findByEmail = async (email: string) => {
    const cacheKey = `user:email:${String(email).toLowerCase()}`;

    try {
      const cached = await cacheGet(cacheKey);
      if (cached) return cached;
    } catch {}

    const result = await Database.query(
      `SELECT
        u.id, u.first_name, u.last_name, u.full_name, u.email, u.password,
        u.address, u.phone_numbers, u.designation, u.is_active,
        u.reset_password_token, u.reset_password_token_expiry, u.reset_password_attempts,
        u.verify_email_token, u.permissions, u.created_at, u.updated_at,
        u.role_id,
        r.name as role_name
      FROM users u
      LEFT JOIN roles r ON u.role_id = r.id
      WHERE LOWER(u.email) = LOWER($1)`,
      [email]
    );

    if (result.rows.length === 0) return null;

    const user = mapUserRow(result.rows[0]);

    try {
      await cacheSet(cacheKey, user, 150);
    } catch {}

    return user;
  };

  const findById = async (id: string) => {
    const cacheKey = `user:id:${id}`;

    try {
      const cached = await cacheGet(cacheKey);
      if (cached) return cached;
    } catch {}

    const result = await Database.query(
      `SELECT
        u.id, u.first_name, u.last_name, u.full_name, u.email, u.password,
        u.address, u.phone_numbers, u.designation, u.is_active,
        u.reset_password_token, u.reset_password_token_expiry, u.reset_password_attempts,
        u.verify_email_token, u.permissions, u.created_at, u.updated_at,
        u.role_id,
        r.name as role_name
      FROM users u
      LEFT JOIN roles r ON u.role_id = r.id
      WHERE u.id = $1`,
      [id]
    );

    if (result.rows.length === 0) return null;

    const user = mapUserRow(result.rows[0]);

    try {
      await cacheSet(cacheKey, user, 150);
    } catch {}

    return user;
  };

  const setResetToken = async (email: string, token: string, expiry: Date) => {
    const result = await Database.query(
      `UPDATE users
       SET reset_password_token = $1,
           reset_password_token_expiry = $2,
           reset_password_attempts = 0,
           updated_at = CURRENT_TIMESTAMP
       WHERE LOWER(email) = LOWER($3)
       RETURNING id`,
      [token, expiry, email]
    );

    await cacheDel(`user:email:${String(email).toLowerCase()}`);
    if (result.rows[0]?.id) {
      await cacheDel(`user:id:${result.rows[0].id}`);
    }
  };

  const updatePassword = async (userId: string, hashedPassword: string) => {
    await Database.query(
      `UPDATE users
       SET password = $1,
           reset_password_token = NULL,
           reset_password_token_expiry = NULL,
           reset_password_attempts = 0,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [hashedPassword, userId]
    );

    await cacheDel(`user:id:${userId}`);
  };

  const incrementResetPasswordAttempts = async (userId: string) => {
    const result = await Database.query(
      `UPDATE users
       SET reset_password_attempts = COALESCE(reset_password_attempts, 0) + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING reset_password_attempts`,
      [userId]
    );

    await cacheDel(`user:id:${userId}`);

    return result.rows[0]?.reset_password_attempts ?? 0;
  };

  const clearResetToken = async (userId: string, email?: string) => {
    await Database.query(
      `UPDATE users
       SET reset_password_token = NULL,
           reset_password_token_expiry = NULL,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [userId]
    );

    await cacheDel(`user:id:${userId}`);
    if (email) {
      await cacheDel(`user:email:${String(email).toLowerCase()}`);
    }
  };

  const updatePasswordAndVerify = async (userId: string, hashedPassword: string) => {
    await Database.query(
      `UPDATE users
       SET password = $1,
           verify_email_token = NULL,
           is_active = true,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [hashedPassword, userId]
    );

    await cacheDel(`user:id:${userId}`);
  };

  const setVerificationToken = async (userId: string, token: string) => {
    await Database.query(
      `UPDATE users
       SET verify_email_token = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [token, userId]
    );

    await cacheDel(`user:id:${userId}`);
  };

  const verifyEmail = async (userId: string) => {
    await Database.query(
      `UPDATE users
       SET verify_email_token = NULL,
           is_active = true,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [userId]
    );

    await cacheDel(`user:id:${userId}`);
  };

  return {
    findByEmail,
    findById,
    setResetToken,
    updatePassword,
    incrementResetPasswordAttempts,
    clearResetToken,
    updatePasswordAndVerify,
    setVerificationToken,
    verifyEmail,
  };
};

export default makeAuthModel;
