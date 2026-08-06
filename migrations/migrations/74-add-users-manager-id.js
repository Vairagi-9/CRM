module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS manager_id UUID
      REFERENCES users(id)
      ON DELETE SET NULL;

      CREATE INDEX IF NOT EXISTS idx_users_manager_id
        ON users (manager_id);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP INDEX IF EXISTS idx_users_manager_id;

      ALTER TABLE users
      DROP COLUMN IF EXISTS manager_id;
    `);
  },
};
