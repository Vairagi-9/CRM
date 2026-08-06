const REMOVED_PERMISSIONS = [
  'ticket:create:all',
];

module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(
      `
      UPDATE users
      SET permissions = ARRAY(
        SELECT permission
        FROM unnest(COALESCE(permissions, ARRAY[]::text[])) AS permission
        WHERE permission <> ALL($1::text[])
      )
      WHERE permissions && $1::text[];
      `,
      { bind: [REMOVED_PERMISSIONS] },
    );

    await queryInterface.sequelize.query(
      `
      DELETE FROM permissions
      WHERE name = ANY($1::text[]);
      `,
      { bind: [REMOVED_PERMISSIONS] },
    );
  },

  down: async ({ context: queryInterface }) => {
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
        (generate_uuid_v7(), 'ticket:create:all', 'Create Tickets For Any User', 'ticket', ARRAY['super_admin', 'admin'], true, false)
      ON CONFLICT (name) DO UPDATE SET
        display_name = EXCLUDED.display_name,
        module       = EXCLUDED.module,
        roles        = EXCLUDED.roles,
        is_active    = EXCLUDED.is_active,
        is_default   = EXCLUDED.is_default;
    `);
  },
};
