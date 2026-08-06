module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE tickets
      ADD COLUMN IF NOT EXISTS updated_by UUID;

      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM pg_constraint
          WHERE conname = 'tickets_updated_by_fkey'
        ) THEN
          ALTER TABLE tickets
          ADD CONSTRAINT tickets_updated_by_fkey
          FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL;
        END IF;
      END
      $$;

      CREATE INDEX IF NOT EXISTS idx_tickets_updated_by ON tickets(updated_by);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP INDEX IF EXISTS idx_tickets_updated_by;

      ALTER TABLE tickets
      DROP CONSTRAINT IF EXISTS tickets_updated_by_fkey;

      ALTER TABLE tickets
      DROP COLUMN IF EXISTS updated_by;
    `);
  },
};
