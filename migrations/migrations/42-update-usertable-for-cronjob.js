module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS email_sent_date DATE;

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE users
      DROP COLUMN IF EXISTS email_sent_date;

    `);
  }
};
