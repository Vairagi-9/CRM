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
  
        -- ================= TICKET =================
        (generate_uuid_v7(),'ticket:status:resolved:close','Close Resolved Tickets','ticket',ARRAY['super_admin','admin','user','client'],true,true),
        (generate_uuid_v7(),'ticket:feedback:create','Create Ticket Feedback','ticket',ARRAY['super_admin','admin','user','client'],true,true),
        (generate_uuid_v7(),'ticket:feedback:reply','Reply Ticket Feedback','ticket',ARRAY['super_admin','admin'],true,false),
  
        -- ================= REPORT =================
        (generate_uuid_v7(),'report:read','Read Reports','report',ARRAY['super_admin','admin'],true,true),
        (generate_uuid_v7(),'report:read:company','Read Company Reports','report',ARRAY['super_admin'],true,true),
        (generate_uuid_v7(),'report:create:company','Create Company Report Targets','report',ARRAY['super_admin'],true,false),
        (generate_uuid_v7(),'report:update:company','Update Company Report Targets','report',ARRAY['super_admin'],true,false),
        (generate_uuid_v7(),'report:read:own','Read Own Sales Targets','report',ARRAY['admin','user'],true,false),
        (generate_uuid_v7(),'report:read:team','Read Team Sales Targets','report',ARRAY['admin'],true,false),
        (generate_uuid_v7(),'report:create:team-target','Create Team Sales Targets','report',ARRAY['admin'],true,false),
        (generate_uuid_v7(),'report:update:team-target','Update Team Sales Targets','report',ARRAY['admin'],true,false),
        (generate_uuid_v7(),'report:delete:team-target','Delete Team Sales Targets','report',ARRAY['admin'],true,false),
  
        -- ================= ANNOUNCEMENT =================
        (generate_uuid_v7(),'announcement:create','Create Announcements','announcement',ARRAY['super_admin','admin','user'],true,true),
        (generate_uuid_v7(),'announcement:read','Read Announcements','announcement',ARRAY['super_admin','admin','user'],true,true),
        (generate_uuid_v7(),'announcement:update:own','Update Own Announcements','announcement',ARRAY['super_admin','admin','user'],true,true),
        (generate_uuid_v7(),'announcement:delete:own','Delete Own Announcements','announcement',ARRAY['super_admin','admin','user'],true,true),
        (generate_uuid_v7(),'announcement:manage','Manage Announcements','announcement',ARRAY['super_admin','admin'],true,false)
  
        ON CONFLICT (name) DO NOTHING;
  
      `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
  
        DELETE FROM permissions
        WHERE name IN (
          'ticket:status:resolved:close',
          'ticket:feedback:create',
          'ticket:feedback:reply',
          'report:read',
          'report:read:company',
          'report:create:company',
          'report:update:company',
          'report:read:own',
          'report:read:team',
          'report:create:team-target',
          'report:update:team-target',
          'report:delete:team-target',
          'announcement:create',
          'announcement:read',
          'announcement:update:own',
          'announcement:delete:own',
          'announcement:manage'
        );
  
      `);
  },
};
