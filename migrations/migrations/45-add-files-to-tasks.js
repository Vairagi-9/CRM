module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- =================================
      -- ADD FILES COLUMN TO TASKS
      -- =================================
      ALTER TABLE tasks
      ADD COLUMN files TEXT[];

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE tasks
      DROP COLUMN IF EXISTS files;

    `);
  }
};