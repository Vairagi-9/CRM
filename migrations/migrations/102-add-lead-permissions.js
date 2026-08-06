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
        -- ================= LEAD =================
        (generate_uuid_v7(),'lead:create','Create Leads','lead',ARRAY['super_admin','admin','user'],true,true),
        (generate_uuid_v7(),'lead:read:all','Read All Leads','lead',ARRAY['super_admin','admin'],true,false),
        (generate_uuid_v7(),'lead:read:accessible','Read Accessible Leads','lead',ARRAY['super_admin','admin','user'],true,true),
        (generate_uuid_v7(),'lead:read:own','Read Own Created Leads','lead',ARRAY['super_admin','admin','user'],true,true),
        (generate_uuid_v7(),'lead:read:assigned','Read Assigned Leads','lead',ARRAY['super_admin','admin','user'],true,true),
        (generate_uuid_v7(),'lead:update:all','Update All Leads','lead',ARRAY['super_admin','admin'],true,false),
        (generate_uuid_v7(),'lead:update:accessible','Update Accessible Leads','lead',ARRAY['super_admin','admin','user'],true,true),
        (generate_uuid_v7(),'lead:update:own','Update Own Leads','lead',ARRAY['super_admin','admin','user'],true,true),
        (generate_uuid_v7(),'lead:delete:all','Delete All Leads','lead',ARRAY['super_admin','admin'],true,false),
        (generate_uuid_v7(),'lead:delete:own','Delete Own Leads','lead',ARRAY['super_admin','admin','user'],true,false),
        (generate_uuid_v7(),'lead:assign','Assign Leads to Users','lead',ARRAY['super_admin','admin'],true,false),
        (generate_uuid_v7(),'lead:manage','Manage All Leads','lead',ARRAY['super_admin','admin'],true,false)

      ON CONFLICT (name) DO UPDATE SET
        display_name = EXCLUDED.display_name,
        module = EXCLUDED.module,
        roles = EXCLUDED.roles,
        is_active = EXCLUDED.is_active,
        is_default = EXCLUDED.is_default;
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DELETE FROM permissions
      WHERE name IN (
        'lead:create',
        'lead:read:all',
        'lead:read:accessible',
        'lead:read:own',
        'lead:read:assigned',
        'lead:update:all',
        'lead:update:accessible',
        'lead:update:own',
        'lead:delete:all',
        'lead:delete:own',
        'lead:assign',
        'lead:manage'
      );
    `);
  },
};
