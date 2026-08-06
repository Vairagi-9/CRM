module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS employee_id VARCHAR(100);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE users
      DROP COLUMN IF EXISTS employee_id;
    `);
  },
};
