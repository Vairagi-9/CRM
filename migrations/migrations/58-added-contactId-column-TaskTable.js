module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE tasks
      ADD COLUMN IF NOT EXISTS contact_ids UUID[]  ;

      CREATE INDEX IF NOT EXISTS idx_tasks_contact_ids
      ON tasks USING GIN (contact_ids);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP INDEX IF EXISTS idx_tasks_contact_ids;

      ALTER TABLE tasks
      DROP COLUMN IF EXISTS contact_ids;
    `);
  },
};
