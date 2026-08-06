module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS email_sent BOOLEAN DEFAULT TRUE;

      CREATE INDEX IF NOT EXISTS idx_users_email_sent 
      ON users(email_sent);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE users
      DROP COLUMN IF EXISTS email_sent;
    `);
  },
};