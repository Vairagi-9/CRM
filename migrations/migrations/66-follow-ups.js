module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS follow_ups (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),

        contact_id UUID NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,

        status VARCHAR(20) NOT NULL DEFAULT 'new',
        follow_up_date TIMESTAMPTZ NULL,
        next_follow_up_date TIMESTAMPTZ NULL,

        follow_up_type VARCHAR(20) NULL,
        closing_date TIMESTAMPTZ NULL,

        title VARCHAR(255) NULL,
        description TEXT NULL,

        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_by UUID NULL REFERENCES users(id) ON DELETE SET NULL,

        CONSTRAINT follow_ups_status_check
          CHECK (status IN ('new', 'follow_up', 'cold', 'hot', 'converted', 'cancelled')),

        CONSTRAINT follow_ups_type_check
          CHECK (follow_up_type IN ('call', 'meeting', 'email', 'task', 'chat', 'others')),

        CONSTRAINT follow_ups_next_date_check
          CHECK (
            next_follow_up_date IS NULL
            OR follow_up_date IS NULL
            OR next_follow_up_date >= follow_up_date
          ),

        CONSTRAINT follow_ups_closing_date_check
          CHECK (
            closing_date IS NULL
            OR follow_up_date IS NULL
            OR closing_date >= follow_up_date
          )
      );

      CREATE INDEX IF NOT EXISTS idx_follow_ups_contact_id
        ON follow_ups(contact_id);

      CREATE INDEX IF NOT EXISTS idx_follow_ups_status
        ON follow_ups(status);

      CREATE INDEX IF NOT EXISTS idx_follow_ups_type
        ON follow_ups(follow_up_type);

      CREATE INDEX IF NOT EXISTS idx_follow_ups_follow_up_date
        ON follow_ups(follow_up_date DESC);

      CREATE INDEX IF NOT EXISTS idx_follow_ups_next_follow_up_date
        ON follow_ups(next_follow_up_date DESC);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP INDEX IF EXISTS idx_follow_ups_next_follow_up_date;
      DROP INDEX IF EXISTS idx_follow_ups_follow_up_date;
      DROP INDEX IF EXISTS idx_follow_ups_type;
      DROP INDEX IF EXISTS idx_follow_ups_status;
      DROP INDEX IF EXISTS idx_follow_ups_contact_id;

      DROP TABLE IF EXISTS follow_ups;
    `);
  },
};
