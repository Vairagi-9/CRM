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
        (generate_uuid_v7(), 'order:read:own', 'Read Own Orders', 'order', ARRAY['super_admin', 'admin', 'user'], true, true),
        (generate_uuid_v7(), 'order:update:own', 'Update Own Orders', 'order', ARRAY['super_admin', 'admin', 'user'], true, true)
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
      DELETE FROM permissions WHERE name IN ('order:read:own', 'order:update:own');
    `);
  },
};
