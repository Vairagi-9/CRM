module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP INDEX IF EXISTS idx_activities_assigned_to;

      ALTER TABLE activities
        DROP COLUMN IF EXISTS assigned_to,
        DROP COLUMN IF EXISTS priority,
        DROP COLUMN IF EXISTS expected_time,
        DROP COLUMN IF EXISTS status,
        DROP COLUMN IF EXISTS actual_start_date,
        DROP COLUMN IF EXISTS actual_end_date,
        DROP COLUMN IF EXISTS duration,
        DROP COLUMN IF EXISTS new_stage_id,
        DROP COLUMN IF EXISTS metadata;

      DROP TYPE IF EXISTS activity_status;
      DROP TYPE IF EXISTS activity_priority;
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'activity_status') THEN
          CREATE TYPE activity_status AS ENUM (
            'pending',
            'in_progress',
            'completed',
            'cancelled'
          );
        END IF;

        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'activity_priority') THEN
          CREATE TYPE activity_priority AS ENUM (
            'high',
            'medium',
            'low'
          );
        END IF;
      END
      $$;

      ALTER TABLE activities
        ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
        ADD COLUMN IF NOT EXISTS priority activity_priority DEFAULT 'medium',
        ADD COLUMN IF NOT EXISTS expected_time INTEGER,
        ADD COLUMN IF NOT EXISTS status activity_status DEFAULT 'pending',
        ADD COLUMN IF NOT EXISTS actual_start_date TIMESTAMPTZ,
        ADD COLUMN IF NOT EXISTS actual_end_date TIMESTAMPTZ,
        ADD COLUMN IF NOT EXISTS duration INTEGER,
        ADD COLUMN IF NOT EXISTS new_stage_id UUID REFERENCES stages(id),
        ADD COLUMN IF NOT EXISTS metadata JSONB;

      CREATE INDEX IF NOT EXISTS idx_activities_assigned_to ON activities(assigned_to);
    `);
  },
};
