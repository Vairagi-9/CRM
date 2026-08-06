module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- =================================
      -- ADD FEEDBACK COLUMN TO TICKETS
      -- =================================
      ALTER TABLE tickets
      ADD COLUMN IF NOT EXISTS feedback JSONB;

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE tickets
      DROP COLUMN IF EXISTS feedback;

    `);
  }
};