module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      INSERT INTO permissions (
        id, name, display_name, module, roles, parent_permission_id, is_active, is_default
      )
      VALUES
        (generate_uuid_v7(),'module:dashboard','Dashboard Module Access','dashboard',ARRAY['super_admin','admin','user'],NULL,true,false),
        (generate_uuid_v7(),'module:project','Projects Module Access','project',ARRAY['super_admin','admin','user','client'],NULL,true,false),
        (generate_uuid_v7(),'module:task','Tasks Module Access','task',ARRAY['super_admin','admin','user'],NULL,true,false),
        (generate_uuid_v7(),'module:inventory','Inventory Module Access','inventory',ARRAY['super_admin','admin','user'],NULL,true,false),
        (generate_uuid_v7(),'module:ticket','Tickets Module Access','ticket',ARRAY['super_admin','admin','user','client'],NULL,true,false),
        (generate_uuid_v7(),'module:order','Order Module Access','order',ARRAY['super_admin','admin','user'],NULL,true,false),
        (generate_uuid_v7(),'module:stage','Stages Module Access','stage',ARRAY['super_admin','admin'],NULL,true,false),
        (generate_uuid_v7(),'module:document','Documents Module Access','document',ARRAY['super_admin','admin','user'],NULL,true,false),
        (generate_uuid_v7(),'module:expense','Expense Module Access','expense',ARRAY['super_admin','admin','user'],NULL,true,false),
        (generate_uuid_v7(),'module:contact','Contacts Module Access','contact',ARRAY['super_admin','admin','user'],NULL,true,false),
        (generate_uuid_v7(),'module:company','Companies Module Access','company',ARRAY['super_admin','admin','user'],NULL,true,false),
        (generate_uuid_v7(),'module:invoice','Invoices Module Access','invoice',ARRAY['super_admin','admin','user'],NULL,true,false),
        (generate_uuid_v7(),'module:report','Reports Module Access','report',ARRAY['super_admin','admin','user'],NULL,true,false),
        (generate_uuid_v7(),'module:announcement','Announcements Module Access','announcement',ARRAY['super_admin','admin','user'],NULL,true,false),
        (generate_uuid_v7(),'module:user','Users Module Access','user',ARRAY['super_admin','admin'],NULL,true,false)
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
        'module:dashboard',
        'module:project',
        'module:task',
        'module:inventory',
        'module:ticket',
        'module:order',
        'module:stage',
        'module:document',
        'module:expense',
        'module:contact',
        'module:company',
        'module:invoice',
        'module:report',
        'module:announcement',
        'module:user'
      );
    `);
  },
};
