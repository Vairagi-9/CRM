module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE comments
      ADD COLUMN IF NOT EXISTS files TEXT[];
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE comments
      DROP COLUMN IF EXISTS files;
    `);
  },
};
