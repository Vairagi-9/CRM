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
        (generate_uuid_v7(),'tab:dashboard','Dashboard Tab','tab',ARRAY['super_admin'],true,false),
        (generate_uuid_v7(),'tab:project','Project Tab','tab',ARRAY['super_admin'],true,false),
        (generate_uuid_v7(),'tab:task','Task Tab','tab',ARRAY['super_admin'],true,false),
        (generate_uuid_v7(),'tab:inventory','Inventory Tab','tab',ARRAY['super_admin'],true,false),
        (generate_uuid_v7(),'tab:ticket','Ticket Tab','tab',ARRAY['super_admin'],true,false),
        (generate_uuid_v7(),'tab:order','Order Tab','tab',ARRAY['super_admin'],true,false),
        (generate_uuid_v7(),'tab:stage','Stage Tab','tab',ARRAY['super_admin'],true,false),
        (generate_uuid_v7(),'tab:document','Document Tab','tab',ARRAY['super_admin'],true,false),
        (generate_uuid_v7(),'tab:expense','Expense Tab','tab',ARRAY['super_admin'],true,false),
        (generate_uuid_v7(),'tab:contact','Contact Tab','tab',ARRAY['super_admin'],true,false),
        (generate_uuid_v7(),'tab:company','Company Tab','tab',ARRAY['super_admin'],true,false),
        (generate_uuid_v7(),'tab:invoice','Invoice Tab','tab',ARRAY['super_admin'],true,false),
        (generate_uuid_v7(),'tab:report','Report Tab','tab',ARRAY['super_admin'],true,false),
        (generate_uuid_v7(),'tab:announcement','Announcement Tab','tab',ARRAY['super_admin'],true,false),
        (generate_uuid_v7(),'tab:user','User Tab','tab',ARRAY['super_admin'],true,false),
        (generate_uuid_v7(),'tab:testing','Testing Tab','tab',ARRAY['super_admin'],true,false),
        (generate_uuid_v7(),'tab:followup','Follow Up','tab',ARRAY['super_admin'],true,false),
        (generate_uuid_v7(),'tab:leads','Leads Tab','tab',ARRAY['super_admin'],true,false),
        (generate_uuid_v7(),'tab:salestarget','Sales Target Tab','tab',ARRAY['super_admin'],true,false),
        (generate_uuid_v7(),'tab:salesimport','Sales Import Tab','tab',ARRAY['super_admin'],true,false);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DELETE FROM permissions
      WHERE name IN (
        'tab:dashboard',
        'tab:project',
        'tab:task',
        'tab:inventory',
        'tab:ticket',
        'tab:order',
        'tab:stage',
        'tab:document',
        'tab:expense',
        'tab:contact',
        'tab:company',
        'tab:invoice',
        'tab:report',
        'tab:announcement',
        'tab:user',
        'tab:testing',
        'tab:followup',
        'tab:leads',
        'tab:salestarget',
        'tab:salesimport'
      );
    `);
  }
};