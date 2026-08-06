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

      -- ================= PROJECT =================
      (generate_uuid_v7(),'project:create','Create Projects','project',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'project:manage','Manage Projects','project',ARRAY['admin'],true,false),
      (generate_uuid_v7(),'project:read','Read All Projects','project',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'project:update','Update Projects','project',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'project:delete','Delete Projects','project',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'project:read:assigned','Read Assigned Projects','project',ARRAY['user'],true,true),
      (generate_uuid_v7(),'project:read:own','Read Own Projects','project',ARRAY['client'],true,true),

      -- ================= TASK =================
      (generate_uuid_v7(),'task:read:assigned','Read Assigned Tasks','task',ARRAY['user'],true,true),
      (generate_uuid_v7(),'task:delete','Delete Tasks','task',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'task:assign','Assign Tasks','task',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'task:manage','Manage All Tasks','task',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'task:read:all','Read All Tasks','task',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'task:update:all','Update All Tasks','task',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'task:update:own','Update Own Tasks','task',ARRAY['user'],true,false),
      (generate_uuid_v7(),'task:update:assigned','Update Assigned Tasks Status','task',ARRAY['user'],true,true),
      (generate_uuid_v7(),'task:track-time','Track Task Time','task',ARRAY['super_admin','admin','user'],true,false),
      (generate_uuid_v7(),'task:create','Create Tasks','task',ARRAY['super_admin','admin','user'],true,false),

      -- ================= USER =================
      (generate_uuid_v7(),'user:read','Read Users','user',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'user:update','Update Users','user',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'user:create','Create Users','user',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'user:delete','Delete Users','user',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'user:read:own','Read Own Profile','user',ARRAY['user','client'],true,true),

      -- ================= CONTACT =================
      (generate_uuid_v7(),'contact:read','Read Contacts','contact',ARRAY['super_admin','admin','user'],true,false),
      (generate_uuid_v7(),'contact:update','Update Contacts','contact',ARRAY['super_admin','admin','user'],true,false),
      (generate_uuid_v7(),'contact:delete','Delete Contacts','contact',ARRAY['super_admin','admin','user'],true,false),
      (generate_uuid_v7(),'contact:create','Create Contacts','contact',ARRAY['super_admin','admin','user'],true,false),
      (generate_uuid_v7(),'contact:assign','Assign Contacts','contact',ARRAY['super_admin','admin'],true,false),

      -- ================= ORDER =================
      (generate_uuid_v7(),'order:create','Create Orders','order',ARRAY['super_admin','admin','user'],true,true),
      (generate_uuid_v7(),'order:read','Read Orders','order',ARRAY['super_admin','admin','user'],true,true),
      (generate_uuid_v7(),'order:update','Update Orders','order',ARRAY['super_admin','admin','user'],true,false),
      (generate_uuid_v7(),'order:delete','Delete Orders','order',ARRAY['super_admin','admin'],true,false),

      -- ================= INVENTORY =================
      (generate_uuid_v7(),'inventory:create','Create Inventory','inventory',ARRAY['super_admin','admin','user'],true,false),
      (generate_uuid_v7(),'inventory:read','Read Inventory','inventory',ARRAY['super_admin','admin','user'],true,true),
      (generate_uuid_v7(),'inventory:update','Update Inventory','inventory',ARRAY['super_admin','admin','user'],true,false),
      (generate_uuid_v7(),'inventory:delete','Delete Inventory','inventory',ARRAY['super_admin','admin','user'],true,false),
      (generate_uuid_v7(),'inventory:manage','Manage Inventory','inventory',ARRAY['super_admin','admin','user'],true,false),

      -- ================= COMMENT =================
      (generate_uuid_v7(),'comment:create','Create Comments','comment',ARRAY['super_admin','admin','user','client'],true,true),
      (generate_uuid_v7(),'comment:update:own','Update Own Comments','comment',ARRAY['super_admin','admin','user','client'],true,true),
      (generate_uuid_v7(),'comment:delete:own','Delete Own Comments','comment',ARRAY['super_admin','admin','user','client'],true,true),
      (generate_uuid_v7(),'comment:manage','Manage All Comments','comment',ARRAY['super_admin','admin'],true,false),

      -- ================= DOCUMENT =================
      (generate_uuid_v7(),'documents:create','Create Documents','document',ARRAY['super_admin','admin','user'],true,true),
      (generate_uuid_v7(),'documents:read','Read Documents','document',ARRAY['super_admin','admin','user'],true,true),
      (generate_uuid_v7(),'documents:delete','Delete Documents','document',ARRAY['super_admin','admin','user'],true,false),

      -- ================= COMPANY =================
      (generate_uuid_v7(),'company:create','Create Companies','company',ARRAY['super_admin','admin','user'],true,false),
      (generate_uuid_v7(),'company:read','Read Companies','company',ARRAY['super_admin','admin','user'],true,false),
      (generate_uuid_v7(),'company:update','Update Companies','company',ARRAY['super_admin','admin','user'],true,false),
      (generate_uuid_v7(),'company:delete','Delete Companies','company',ARRAY['super_admin','admin','user'],true,false),

      -- ================= INVOICE =================
      (generate_uuid_v7(),'invoice:create','Create All Invoices','invoice',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'invoice:read','Read All Invoices','invoice',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'invoice:update','Update All Invoices','invoice',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'invoice:manage','Manage Invoices','invoice',ARRAY['admin'],true,false),
      (generate_uuid_v7(),'invoice:create:assigned','Create Assigned Project Invoices','invoice',ARRAY['user'],true,true),
      (generate_uuid_v7(),'invoice:read:assigned','Read Assigned Project Invoices','invoice',ARRAY['user'],true,true),
      (generate_uuid_v7(),'invoice:update:assigned','Manage Assigned Project Invoices','invoice',ARRAY['user'],true,true),

      -- ================= ACTIVITIY =================
      (generate_uuid_v7(),'activity:create','Create Activities','activity',ARRAY['super_admin','admin','user'],true,true),
      (generate_uuid_v7(),'activity:read:all','Read All Activities','activity',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'activity:update:all','Update All Activities','activity',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'activity:update:own','Update Own Activities','activity',ARRAY['user'],true,false),
      (generate_uuid_v7(),'activity:delete:all','Delete Activities','activity',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'activity:delete:own','Delete Own Activities','activity',ARRAY['user'],true,false),
      (generate_uuid_v7(),'activity:read:own','Read Own Created Activities','activity',ARRAY['user'],true,true),
      (generate_uuid_v7(),'activity:manage','Manage All Activities','activity',ARRAY['super_admin','admin'],true,false),

      -- ================= EXPENSE =================
      (generate_uuid_v7(),'expense:create','Create Expenses','expense',ARRAY['super_admin','admin','user'],true,true),
      (generate_uuid_v7(),'expense:read:own','Read Own Expenses','expense',ARRAY['super_admin','admin','user'],true,true),
      (generate_uuid_v7(),'expense:update:own','Update Own Expenses','expense',ARRAY['super_admin','admin','user'],true,true),
      (generate_uuid_v7(),'expense:delete:own','Delete Own Expenses','expense',ARRAY['super_admin','admin','user'],true,true),
      (generate_uuid_v7(),'expense:read:all','Read All Expenses','expense',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'expense:update:all','Update All Expenses','expense',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'expense:delete:all','Delete All Expenses','expense',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'expense:review','Review Expense Items','expense',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'expense:approve','Approve Expense Decisions','expense',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'expense:manage','Manage Expenses','expense',ARRAY['super_admin','admin'],true,false),

      -- ================= TICKET =================
      (generate_uuid_v7(),'ticket:create:all','Create Tickets For Any User','ticket',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'ticket:read:all','Read All Tickets','ticket',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'ticket:read:assigned','Read Assigned Tickets','ticket',ARRAY['super_admin','admin','user','client'],true,true),
      (generate_uuid_v7(),'ticket:update:all','Update All Tickets','ticket',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'ticket:delete','Delete Tickets','ticket',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'ticket:manage','Manage Tickets','ticket',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'ticket:create','Create Tickets','ticket',ARRAY['super_admin','admin','user','client'],true,true)

      ON CONFLICT (name) DO NOTHING;

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DELETE FROM permissions;
    `);
  }
};
