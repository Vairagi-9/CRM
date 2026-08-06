module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE activities
      ADD COLUMN files TEXT[];

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE activities
      DROP COLUMN IF EXISTS files;

    `);
  }
};