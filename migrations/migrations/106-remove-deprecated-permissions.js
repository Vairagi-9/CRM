const REMOVED_PERMISSIONS = [
  'activity:read:assigned',
  'activity:update:status',
  'activity:update:assigned:status',
  'activity:assign',
  'activity:change-stage',
  'activity:update:assigned:stage',
  'activity:track-time',
  'file-contact:transfer-to-lead',
  'lead:delete:all',
  'lead:delete:own',
  'ticket:feedback:create',
  'ticket:feedback:reply',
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
        (generate_uuid_v7(), 'activity:read:assigned', 'Read Assigned Activities', 'activity', ARRAY['user'], true, true),
        (generate_uuid_v7(), 'activity:update:status', 'Update Activity Status', 'activity', ARRAY['super_admin', 'admin'], true, false),
        (generate_uuid_v7(), 'activity:update:assigned:status', 'Update Assigned Activity Status', 'activity', ARRAY['user'], true, true),
        (generate_uuid_v7(), 'activity:assign', 'Assign Activities', 'activity', ARRAY['super_admin', 'admin'], true, false),
        (generate_uuid_v7(), 'activity:change-stage', 'Change Activity Stage', 'activity', ARRAY['super_admin', 'admin'], true, false),
        (generate_uuid_v7(), 'activity:update:assigned:stage', 'Update Assigned Activity Stage', 'activity', ARRAY['user'], true, true),
        (generate_uuid_v7(), 'activity:track-time', 'Track Activity Time', 'activity', ARRAY['super_admin', 'admin', 'user'], true, false),
        (generate_uuid_v7(), 'file-contact:transfer-to-lead', 'Transfer File Contacts to Leads', 'file-contact', ARRAY['super_admin', 'admin', 'user'], true, true),
        (generate_uuid_v7(), 'lead:delete:all', 'Delete All Leads', 'lead', ARRAY['super_admin', 'admin'], true, false),
        (generate_uuid_v7(), 'lead:delete:own', 'Delete Own Leads', 'lead', ARRAY['super_admin', 'admin', 'user'], true, false),
        (generate_uuid_v7(), 'ticket:feedback:create', 'Create Ticket Feedback', 'ticket', ARRAY['super_admin', 'admin', 'user', 'client'], true, true),
        (generate_uuid_v7(), 'ticket:feedback:reply', 'Reply Ticket Feedback', 'ticket', ARRAY['super_admin', 'admin'], true, false)
      ON CONFLICT (name) DO UPDATE SET
        display_name = EXCLUDED.display_name,
        module       = EXCLUDED.module,
        roles        = EXCLUDED.roles,
        is_active    = EXCLUDED.is_active,
        is_default   = EXCLUDED.is_default;
    `);
  },
};
