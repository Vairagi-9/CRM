const makeUserDeviceModel = ({ Database, uuidv7 }: any) => {
  const create = async (userId: string, fcmToken: string) => {
    const id = uuidv7();
    const result = await Database.query(
      `INSERT INTO user_devices (id, user_id, fcm_token)
       VALUES ($1, $2, $3)
       ON CONFLICT (fcm_token) DO UPDATE
       SET user_id = EXCLUDED.user_id,
           updated_at = CURRENT_TIMESTAMP
       RETURNING id, user_id, fcm_token`,
      [id, userId, fcmToken]
    );
    return result.rows[0]
      ? {
          id: result.rows[0].id,
          userId: result.rows[0].user_id,
          fcmToken: result.rows[0].fcm_token,
        }
      : null;
  };

  const findByUserId = async (userId: string): Promise<string[]> => {
    const result = await Database.query(
      `SELECT fcm_token FROM user_devices WHERE user_id = $1`,
      [userId]
    );
    return result.rows.map((row: { fcm_token: string }) => row.fcm_token);
  };

  const deleteByToken = async (fcmToken: string) => {
    await Database.query(`DELETE FROM user_devices WHERE fcm_token = $1`, [fcmToken]);
  };

  const deleteByTokens = async (fcmTokens: string[]) => {
    if (!fcmTokens.length) {
      return;
    }

    await Database.query(`DELETE FROM user_devices WHERE fcm_token = ANY($1::text[])`, [
      fcmTokens,
    ]);
  };

  return { create, findByUserId, deleteByToken, deleteByTokens };
};

export default makeUserDeviceModel;
