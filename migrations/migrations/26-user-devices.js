module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- =================================
      -- USER DEVICES TABLE
      -- =================================
      CREATE TABLE IF NOT EXISTS user_devices (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        fcm_token TEXT NOT NULL,
        device_info JSONB,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ
      );


      -- =================================
      -- INDEXES
      -- =================================
      CREATE INDEX idx_user_devices_user_id ON user_devices(user_id);

      -- Prevent duplicate tokens
      CREATE UNIQUE INDEX idx_user_devices_fcm_token ON user_devices(fcm_token);

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP TABLE IF EXISTS user_devices CASCADE;
    `);
  }
};