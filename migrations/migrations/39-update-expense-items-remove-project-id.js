module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
 
      ALTER TABLE expense_items
      DROP COLUMN IF EXISTS project_id;
 
    `);
  },
 
  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
 
      ALTER TABLE expense_items
      ADD COLUMN project_id UUID REFERENCES projects(id) ON DELETE SET NULL;
 
    `);
  }
};