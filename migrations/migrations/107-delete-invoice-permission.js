module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      INSERT INTO permissions (
        id,
        name,
        display_name,
        module,
        roles,
        is_active,
        is_default
      )
      VALUES (
        generate_uuid_v7(),
        'invoice:delete',
        'Delete Invoice',
        'invoice',
        ARRAY['super_admin'],
        true,
        true
      )
      ON CONFLICT (name) DO NOTHING;
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DELETE FROM permissions
      WHERE name = 'invoice:delete';
    `);
  },
};