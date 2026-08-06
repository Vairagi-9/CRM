module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE projects
      ADD COLUMN IF NOT EXISTS certificate TEXT[];
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE projects
      DROP COLUMN IF EXISTS certificate;
    `);
  },
};