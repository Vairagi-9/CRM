module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS announcements (
        id UUID PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,

        visibility_type VARCHAR(20) NOT NULL DEFAULT 'all',
        audience JSONB NOT NULL DEFAULT '{}'::jsonb,

        files TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],

        priority VARCHAR(20) NOT NULL DEFAULT 'normal',
        starts_at TIMESTAMPTZ NULL,
        expires_at TIMESTAMPTZ NULL,

        is_active BOOLEAN NOT NULL DEFAULT true,
        created_by UUID NOT NULL REFERENCES users(id),
        updated_by UUID NULL REFERENCES users(id),

        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at TIMESTAMPTZ NULL,

        CONSTRAINT announcements_visibility_type_check
          CHECK (visibility_type IN ('all', 'targeted')),

        CONSTRAINT announcements_priority_check
          CHECK (priority IN ('low', 'normal', 'high')),

        CONSTRAINT announcements_dates_check
          CHECK (
            expires_at IS NULL
            OR starts_at IS NULL
            OR expires_at >= starts_at
          )
      );

      CREATE INDEX IF NOT EXISTS idx_announcements_created_at
        ON announcements(created_at DESC);

      CREATE INDEX IF NOT EXISTS idx_announcements_active
        ON announcements(is_active, deleted_at);

      CREATE INDEX IF NOT EXISTS idx_announcements_audience
        ON announcements USING GIN (audience);

      CREATE INDEX IF NOT EXISTS idx_announcements_files
        ON announcements USING GIN (files);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP INDEX IF EXISTS idx_announcements_files;
      DROP INDEX IF EXISTS idx_announcements_audience;
      DROP INDEX IF EXISTS idx_announcements_active;
      DROP INDEX IF EXISTS idx_announcements_created_at;

      DROP TABLE IF EXISTS announcements;
    `);
  },
};
