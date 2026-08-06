module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE tasks
      ADD COLUMN reopen_reason TEXT;
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE tasks
      DROP COLUMN IF EXISTS reopen_reason;
    `);
  }
};
