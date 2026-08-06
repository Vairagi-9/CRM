module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE expense_items
      ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES projects(id) ON DELETE SET NULL;

      CREATE INDEX IF NOT EXISTS idx_expense_items_project_id
        ON expense_items(project_id);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP INDEX IF EXISTS idx_expense_items_project_id;
      ALTER TABLE expense_items DROP COLUMN IF EXISTS project_id;
    `);
  },
};
