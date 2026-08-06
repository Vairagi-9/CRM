module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      INSERT INTO roles (id, name, created_at)
      VALUES
        (generate_uuid_v7(), 'super_admin', CURRENT_TIMESTAMP),
        (generate_uuid_v7(), 'admin', CURRENT_TIMESTAMP),
        (generate_uuid_v7(), 'user', CURRENT_TIMESTAMP),
        (generate_uuid_v7(), 'client', CURRENT_TIMESTAMP)
      ON CONFLICT (name) DO NOTHING;

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      DELETE FROM roles
      WHERE name IN ('super_admin', 'admin', 'user', 'client');

    `);
  }
};