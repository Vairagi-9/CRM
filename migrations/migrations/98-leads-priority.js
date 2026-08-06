module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'lead_priority_enum') THEN
          CREATE TYPE lead_priority_enum AS ENUM ('low', 'medium', 'high');
        END IF;
      END
      $$;

      ALTER TABLE leads
      ADD COLUMN IF NOT EXISTS priority lead_priority_enum NOT NULL DEFAULT 'medium';

      CREATE INDEX IF NOT EXISTS idx_leads_priority
        ON leads(priority);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP INDEX IF EXISTS idx_leads_priority;

      ALTER TABLE leads
      DROP COLUMN IF EXISTS priority;

      DROP TYPE IF EXISTS lead_priority_enum;
    `);
  },
};

