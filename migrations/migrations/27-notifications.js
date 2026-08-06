module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- =================================
      -- NOTIFICATIONS TABLE
      -- =================================
      CREATE TABLE IF NOT EXISTS notifications (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        data JSONB,
        read_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );

      -- =================================
      -- INDEXES
      -- =================================
      CREATE INDEX idx_notifications_user_id ON notifications(user_id);
      CREATE INDEX idx_notifications_read_at ON notifications(read_at);
      CREATE INDEX idx_notifications_created_at ON notifications(created_at);

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP TABLE IF EXISTS notifications CASCADE;
    `);
  }
};