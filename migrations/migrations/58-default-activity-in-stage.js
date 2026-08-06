module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE stages
      ADD COLUMN IF NOT EXISTS default_activities TEXT[] DEFAULT '{}';
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE stages
      DROP COLUMN IF EXISTS default_activities;
    `);
  },
};