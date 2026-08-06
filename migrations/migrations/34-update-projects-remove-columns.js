module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE projects
      DROP COLUMN IF EXISTS logo,
      DROP COLUMN IF EXISTS notify_users;

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE projects
      ADD COLUMN logo TEXT,
      ADD COLUMN notify_users UUID[];

    `);
  }
};