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
        -- Delete my_contacts (role-aware: super_admin + admin get it by default)
        (generate_uuid_v7(), 'contact:delete', 'Delete My Contacts', 'contact', ARRAY['super_admin', 'admin'], true, false),

        -- Delete organization contacts (explicit only — no role bypass, must be granted manually)
        (generate_uuid_v7(), 'contact:or:delete', 'Delete Organization Contacts', 'contact', ARRAY[]::text[], true, false)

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
      DELETE FROM permissions WHERE name IN ('contact:delete', 'contact:or:delete');
    `);
  },
};
