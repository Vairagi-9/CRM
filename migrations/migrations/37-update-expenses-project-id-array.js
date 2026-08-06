module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
 
      -- Drop existing column
      ALTER TABLE expenses
      DROP COLUMN IF EXISTS project_id;
 
      -- Add new array column
      ALTER TABLE expenses
      ADD COLUMN project_id UUID[];
 
    `);
  },
 
  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
 
      -- Remove array column
      ALTER TABLE expenses
      DROP COLUMN IF EXISTS project_id;
 
      -- Add back single UUID column
      ALTER TABLE expenses
      ADD COLUMN project_id UUID REFERENCES projects(id) ON DELETE SET NULL;
 
    `);
  }
};