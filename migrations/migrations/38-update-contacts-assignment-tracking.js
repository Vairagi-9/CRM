module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
 
      ALTER TABLE contacts
      ADD COLUMN assigned_by UUID REFERENCES users(id) ON DELETE SET NULL,
      ADD COLUMN assigned_at TIMESTAMPTZ;
 
    `);
  },
 
  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
 
      ALTER TABLE contacts
      DROP COLUMN IF EXISTS assigned_by,
      DROP COLUMN IF EXISTS assigned_at;
 
    `);
  }
};