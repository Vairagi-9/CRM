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
      VALUES
        (generate_uuid_v7(), 'import-file:delete:own', 'Delete Own Import Files', 'import-file', ARRAY['super_admin', 'admin', 'user'], true, false),
        (generate_uuid_v7(), 'import-file:delete:all', 'Delete All Import Files', 'import-file', ARRAY['super_admin', 'admin'], true, false)
      ON CONFLICT (name) DO UPDATE SET
        display_name = EXCLUDED.display_name,
        module       = EXCLUDED.module,
        roles        = EXCLUDED.roles,
        is_active    = EXCLUDED.is_active,
        is_default   = EXCLUDED.is_default;
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DELETE FROM permissions
      WHERE name IN (
        'import-file:delete:own',
        'import-file:delete:all'
      );
    `);
  },
};
