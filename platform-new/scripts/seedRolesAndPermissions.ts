import { Database } from '../config/db';
import { logger } from '../utils';
import { UserRole } from '../enums/role.enum';

async function seedRoles() {
  try {
    // Insert roles
    const roles = [
      { name: UserRole.SUPER_ADMIN },
      { name: UserRole.ADMIN },
      { name: UserRole.USER },
      { name: UserRole.CLIENT }
    ];

    for (const role of roles) {
      await Database.query(
        `INSERT INTO roles (name, created_at)
         VALUES ($1, CURRENT_TIMESTAMP)
         ON CONFLICT (name) DO NOTHING`,
        [role.name]
      );
    }

    logger.info('Roles seeded successfully');
  } catch (error) {
    logger.error('Failed to seed roles:', error);
    throw error;
  }
}

async function seedPermissions() {
  try {
    const permissions = [
      // User permissions
  //     { name: 'user:create', display_name: 'Create Users', module: 'user', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  //     { name: 'user:read', display_name: 'Read Users', module: 'user', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  //     { name: 'user:update', display_name: 'Update Users', module: 'user', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  //     { name: 'user:delete', display_name: 'Delete Users', module: 'user', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  //     { name: 'user:read:own', display_name: 'Read Own Profile', module: 'user', roles: [UserRole.USER, UserRole.CLIENT], is_default: true },

  //     // Project permissions
  //     { name: 'project:create', display_name: 'Create Projects', module: 'project', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  //     { name: 'project:read', display_name: 'Read All Projects', module: 'project', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  //     { name: 'project:update', display_name: 'Update Projects', module: 'project', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  //     { name: 'project:delete', display_name: 'Delete Projects', module: 'project', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  //     { name: 'project:manage', display_name: 'Manage Projects', module: 'project', roles: [UserRole.ADMIN] },
  //     { name: 'project:read:assigned', display_name: 'Read Assigned Projects', module: 'project', roles: [UserRole.USER], is_default: true },
  //     { name: 'project:read:own', display_name: 'Read Own Projects', module: 'project', roles: [UserRole.CLIENT], is_default: true },

  //     // Task permissions
  //    { name: 'task:create', display_name: 'Create Tasks', module: 'task', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER] },
  // { name: 'task:read:all', display_name: 'Read All Tasks', module: 'task', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  // { name: 'task:read:assigned', display_name: 'Read Assigned Tasks', module: 'task', roles: [UserRole.USER], is_default: true },
  // { name: 'task:update:all', display_name: 'Update All Tasks', module: 'task', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  // { name: 'task:update:own', display_name: 'Update Own Tasks', module: 'task', roles: [UserRole.USER] },
  // { name: 'task:update:assigned', display_name: 'Update Assigned Tasks Status', module: 'task', roles: [UserRole.USER], is_default: true },
  // { name: 'task:delete', display_name: 'Delete Tasks', module: 'task', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  // { name: 'task:assign', display_name: 'Assign Tasks', module: 'task', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  // { name: 'task:manage', display_name: 'Manage All Tasks', module: 'task', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  // { name: 'task:track-time', display_name: 'Track Task Time', module: 'task', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER] },
      // Task permissions
  //    { name: 'task:create', display_name: 'Create Tasks', module: 'task', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER] },
  // { name: 'task:read:all', display_name: 'Read All Tasks', module: 'task', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  // { name: 'task:read:assigned', display_name: 'Read Assigned Tasks', module: 'task', roles: [UserRole.USER], is_default: true },
  // { name: 'task:update:all', display_name: 'Update All Tasks', module: 'task', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  // { name: 'task:update:own', display_name: 'Update Own Tasks', module: 'task', roles: [UserRole.USER] },
  // { name: 'task:update:assigned', display_name: 'Update Assigned Tasks Status', module: 'task', roles: [UserRole.USER], is_default: true },
  // { name: 'task:delete', display_name: 'Delete Tasks', module: 'task', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  // { name: 'task:assign', display_name: 'Assign Tasks', module: 'task', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  // { name: 'task:manage', display_name: 'Manage All Tasks', module: 'task', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  // { name: 'task:track-time', display_name: 'Track Task Time', module: 'task', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER] },
      { name: 'company:read', display_name: 'Read Companies', module: 'company', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN], is_default: true },
      { name: 'company:create', display_name: 'Create Companies', module: 'company', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
      { name: 'company:update', display_name: 'Update Companies', module: 'company', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
      { name: 'company:delete', display_name: 'Delete Companies', module: 'company', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
      { name: 'company:manage', display_name: 'Manage Companies', module: 'company', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
      { name: 'report:read', display_name: 'Read Reports', module: 'report', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN], is_default: true },

  // {
  //   name: 'activity:create',
  //   display_name: 'Create Activities',
  //   module: 'activity',
  //   roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER],
  //   is_default: true
  // },

  // {
  //   name: 'activity:read:all',
  //   display_name: 'Read All Activities',
  //   module: 'activity',
  //   roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN]
  // },

  // {
  //   name: 'activity:read:assigned',
  //   display_name: 'Read Assigned Activities',
  //   module: 'activity',
  //   roles: [UserRole.USER],
  //   is_default: true
  // },

  // {
  //   name: 'activity:read:own',
  //   display_name: 'Read Own Created Activities',
  //   module: 'activity',
  //   roles: [UserRole.USER],
  //   is_default: true
  // },

  // {
  //   name: 'activity:update:all',
  //   display_name: 'Update All Activities',
  //   module: 'activity',
  //   roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN]
  // },

  // {
  //   name: 'activity:update:own',
  //   display_name: 'Update Own Activities',
  //   module: 'activity',
  //   roles: [UserRole.USER]
  // },

  // {
  //   name: 'activity:update:status',
  //   display_name: 'Update Activity Status',
  //   module: 'activity',
  //   roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN]
  // },

  // {
  //   name: 'activity:update:assigned:status',
  //   display_name: 'Update Assigned Activity Status',
  //   module: 'activity',
  //   roles: [UserRole.USER],
  //   is_default: true
  // },

  // {
  //   name: 'activity:delete:all',
  //   display_name: 'Delete Activities',
  //   module: 'activity',
  //   roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN]
  // },

  // {
  //   name: 'activity:assign',
  //   display_name: 'Assign Activities',
  //   module: 'activity',
  //   roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN]
  // },

  // {
  //   name: 'activity:change-stage',
  //   display_name: 'Change Activity Stage',
  //   module: 'activity',
  //   roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN]
  // },

  // {
  //   name: 'activity:track-time',
  //   display_name: 'Track Activity Time',
  //   module: 'activity',
  //   roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER]
  // }, 

  // {
  //   name: 'activity:manage',
  //   display_name: 'Manage All Activities',
  //   module: 'activity',
  //   roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN]
  // },

  // {
  //   name: 'activity:update:assigned:stage',
  //   display_name: 'Update Assigned Activity Stage',
  //   module: 'activity',
  //   roles: [UserRole.USER],
  //   is_default: true
  // },

  { name: 'invoice:create', display_name: 'Create All Invoices', module: 'invoice', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  { name: 'invoice:read', display_name: 'Read All Invoices', module: 'invoice', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  { name: 'invoice:update', display_name: 'Update All Invoices', module: 'invoice', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
  { name: 'invoice:manage', display_name: 'Manage Invoices', module: 'invoice', roles: [UserRole.ADMIN] },
  { name: 'invoice:create:assigned', display_name: 'Create Assigned Project Invoices', module: 'invoice', roles: [UserRole.USER], is_default: true },
  { name: 'invoice:read:assigned', display_name: 'Read Assigned Project Invoices', module: 'invoice', roles: [UserRole.USER], is_default: true },
  { name: 'invoice:update:assigned', display_name: 'Manage Assigned Project Invoices', module: 'invoice', roles: [UserRole.USER], is_default: true },

      // Ticket permissions
    //   { name: 'ticket:create', display_name: 'Create Tickets', module: 'ticket', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER, UserRole.CLIENT] },
    //   { name: 'ticket:read', display_name: 'Read All Tickets', module: 'ticket', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
    //   { name: 'ticket:update', display_name: 'Update Tickets', module: 'ticket', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
    //   { name: 'ticket:delete', display_name: 'Delete Tickets', module: 'ticket', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
    //   { name: 'ticket:read:own', display_name: 'Read Own Tickets', module: 'ticket', roles: [UserRole.USER, UserRole.CLIENT], is_default: true }

    // Contact permissions
    { name: 'contact:create', display_name: 'Create Contacts', module: 'contact', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER] },
    { name: 'contact:read', display_name: 'Read Contacts', module: 'contact', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER] },
    { name: 'contact:update', display_name: 'Update Contacts', module: 'contact', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER] },
    { name: 'contact:delete', display_name: 'Delete Contacts', module: 'contact', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER] },
    { name: 'contact:assign', display_name: 'Assign Contacts', module: 'contact', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },

      { name: 'ticket:create', display_name: 'Create Tickets', module: 'ticket', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER, UserRole.CLIENT], is_default: true },
      { name: 'ticket:create:all', display_name: 'Create Tickets For Any User', module: 'ticket', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
      { name: 'ticket:read:all', display_name: 'Read All Tickets', module: 'ticket', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
      { name: 'ticket:read:assigned', display_name: 'Read Assigned Tickets', module: 'ticket', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER, UserRole.CLIENT], is_default: true },
      { name: 'ticket:update:all', display_name: 'Update All Tickets', module: 'ticket', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
      { name: 'ticket:status:resolved:close', display_name: 'Close Resolved Tickets', module: 'ticket', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER, UserRole.CLIENT], is_default: true },
      { name: 'ticket:delete', display_name: 'Delete Tickets', module: 'ticket', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
      { name: 'ticket:manage', display_name: 'Manage Tickets', module: 'ticket', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
      { name: 'ticket:feedback:create', display_name: 'Create Ticket Feedback', module: 'ticket', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER, UserRole.CLIENT], is_default: true },
      { name: 'ticket:feedback:reply', display_name: 'Reply Ticket Feedback', module: 'ticket', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },

      // Announcement permissions
      {
        name: 'announcement:create',
        display_name: 'Create Announcements',
        module: 'announcement',
        roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER],
        is_default: true,
      },
      {
        name: 'announcement:read',
        display_name: 'Read Announcements',
        module: 'announcement',
        roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER],
        is_default: true,
      },
      {
        name: 'announcement:update:own',
        display_name: 'Update Own Announcements',
        module: 'announcement',
        roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER],
        is_default: true,
      },
      {
        name: 'announcement:delete:own',
        display_name: 'Delete Own Announcements',
        module: 'announcement',
        roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER],
        is_default: true,
      },
      {
        name: 'announcement:manage',
        display_name: 'Manage Announcements',
        module: 'announcement',
        roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN],
      },

      // Expense permissions
      { name: 'expense:create', display_name: 'Create Expenses', module: 'expense', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER], is_default: true },
      { name: 'expense:read:own', display_name: 'Read Own Expenses', module: 'expense', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER], is_default: true },
      { name: 'expense:update:own', display_name: 'Update Own Expenses', module: 'expense', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER], is_default: true },
      { name: 'expense:delete:own', display_name: 'Delete Own Expenses', module: 'expense', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER], is_default: true },
      { name: 'expense:read:all', display_name: 'Read All Expenses', module: 'expense', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
      { name: 'expense:update:all', display_name: 'Update All Expenses', module: 'expense', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
      { name: 'expense:delete:all', display_name: 'Delete All Expenses', module: 'expense', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
      { name: 'expense:review', display_name: 'Review Expense Items', module: 'expense', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
      { name: 'expense:approve', display_name: 'Approve Expense Decisions', module: 'expense', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
      { name: 'expense:manage', display_name: 'Manage Expenses', module: 'expense', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },


      //comments permissions

      { 
  name: 'comment:create', 
  display_name: 'Create Comments', 
  module: 'comment', 
  roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER, UserRole.CLIENT],
  is_default: true
},

{ 
  name: 'comment:update:own', 
  display_name: 'Update Own Comments', 
  module: 'comment', 
  roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER, UserRole.CLIENT],
  is_default: true
},

{ 
  name: 'comment:delete:own', 
  display_name: 'Delete Own Comments', 
  module: 'comment', 
  roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER, UserRole.CLIENT],
  is_default: true
},

{ 
  name: 'comment:manage', 
  display_name: 'Manage All Comments', 
  module: 'comment', 
  roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN]
},

    // { name: 'contact:create', display_name: 'Create Contacts', module: 'contact', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER] },
    // { name: 'contact:read', display_name: 'Read Contacts', module: 'contact', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER] },
    // { name: 'contact:update', display_name: 'Update Contacts', module: 'contact', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER] },
    // { name: 'contact:delete', display_name: 'Delete Contacts', module: 'contact', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER] },

    //   { name: 'ticket:create', display_name: 'Create Tickets', module: 'ticket', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER, UserRole.CLIENT], is_default: true },
    //   { name: 'ticket:create:all', display_name: 'Create Tickets For Any User', module: 'ticket', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
    //   { name: 'ticket:read:all', display_name: 'Read All Tickets', module: 'ticket', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
    //   { name: 'ticket:read:assigned', display_name: 'Read Assigned Tickets', module: 'ticket', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER, UserRole.CLIENT], is_default: true },
    //   { name: 'ticket:update:all', display_name: 'Update All Tickets', module: 'ticket', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
    //   { name: 'ticket:delete', display_name: 'Delete Tickets', module: 'ticket', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
    //   { name: 'ticket:manage', display_name: 'Manage Tickets', module: 'ticket', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
// Order permissions
      { name: 'order:create', display_name: 'Create Orders', module: 'order', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER], is_default: true },
      { name: 'order:read', display_name: 'Read Orders', module: 'order', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER], is_default: true },
      { name: 'order:update', display_name: 'Update Orders', module: 'order', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER] },
      { name: 'order:delete', display_name: 'Delete Orders', module: 'order', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },

      // Inventory permissions
      { name: 'inventory:create', display_name: 'Create Inventory', module: 'inventory', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER] },
      { name: 'inventory:read', display_name: 'Read Inventory', module: 'inventory', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER], is_default: true },
      { name: 'inventory:update', display_name: 'Update Inventory', module: 'inventory', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER] },
      { name: 'inventory:delete', display_name: 'Delete Inventory', module: 'inventory', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER] },
 
  // Document permissions
  {
    name: 'documents:create',
    display_name: 'Create Documents',
    module: 'document',
    roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER],
    is_default: true
  },
  {
    name: 'documents:read',
    display_name: 'Read Documents',
    module: 'document',
    roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER],
    is_default: true
  },
  {
    name: 'documents:delete',
    display_name: 'Delete Documents',
    module: 'document',
    roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER]
  },

      // Sales module permissions
      { name: 'module:import-file', display_name: 'Import File Module Access', module: 'import-file', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER] },
      { name: 'module:file-contact', display_name: 'File Contact Module Access', module: 'file-contact', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER] },
      { name: 'module:lead', display_name: 'Lead Module Access', module: 'lead', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER] },

      // Import File permissions
      { name: 'import-file:create', display_name: 'Import Contact Files', module: 'import-file', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER], is_default: true },
      { name: 'import-file:read:own', display_name: 'Read Own Import Files', module: 'import-file', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER], is_default: true },
      { name: 'import-file:read:all', display_name: 'Read All Import Files', module: 'import-file', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
      { name: 'import-file:delete:own', display_name: 'Delete Own Import Files', module: 'import-file', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER] },
      { name: 'import-file:delete:all', display_name: 'Delete All Import Files', module: 'import-file', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
      { name: 'import-file:manage', display_name: 'Manage All Import Files', module: 'import-file', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },

      // File Contact permissions
      { name: 'file-contact:read:own', display_name: 'Read Own File Contacts', module: 'file-contact', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER], is_default: true },
      { name: 'file-contact:read:all', display_name: 'Read All File Contacts', module: 'file-contact', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
      { name: 'file-contact:update:own', display_name: 'Update Own File Contacts', module: 'file-contact', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER], is_default: true },
      { name: 'file-contact:update:all', display_name: 'Update All File Contacts', module: 'file-contact', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
      { name: 'file-contact:transfer-to-lead', display_name: 'Transfer File Contacts to Leads', module: 'file-contact', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER], is_default: true },
      { name: 'file-contact:manage', display_name: 'Manage All File Contacts', module: 'file-contact', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },

      // Lead permissions
      { name: 'lead:create', display_name: 'Create Leads', module: 'lead', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER], is_default: true },
      { name: 'lead:read:all', display_name: 'Read All Leads', module: 'lead', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
      { name: 'lead:read:accessible', display_name: 'Read Accessible Leads', module: 'lead', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER], is_default: true },
      { name: 'lead:read:own', display_name: 'Read Own Created Leads', module: 'lead', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER], is_default: true },
      { name: 'lead:read:assigned', display_name: 'Read Assigned Leads', module: 'lead', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER], is_default: true },
      { name: 'lead:update:all', display_name: 'Update All Leads', module: 'lead', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
      { name: 'lead:update:accessible', display_name: 'Update Accessible Leads', module: 'lead', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER], is_default: true },
      { name: 'lead:update:own', display_name: 'Update Own Leads', module: 'lead', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER], is_default: true },
      { name: 'lead:delete:all', display_name: 'Delete All Leads', module: 'lead', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
      { name: 'lead:delete:own', display_name: 'Delete Own Leads', module: 'lead', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER] },
      { name: 'lead:assign', display_name: 'Assign Leads to Users', module: 'lead', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
      { name: 'lead:manage', display_name: 'Manage All Leads', module: 'lead', roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
    ];

    for (const perm of permissions) {
      await Database.query(
        `INSERT INTO permissions (name, display_name, module, roles, is_default, created_at)
         VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
         ON CONFLICT (name) DO UPDATE SET
           display_name = EXCLUDED.display_name,
           module = EXCLUDED.module,
           roles = EXCLUDED.roles,
           is_default = EXCLUDED.is_default`,
        [perm.name, perm.display_name, perm.module, perm.roles, perm.is_default || false]
      );
    }

    logger.info('Permissions seeded successfully');
  } catch (error) {
    logger.error('Failed to seed permissions:', error);
    throw error;
  }
}

async function main() {
  try {
    await Database.init();
    await seedRoles();
    await seedPermissions();
    logger.info('Seeding completed successfully');
    process.exit(0);
  } catch (error) {
    logger.error('Seeding failed:', error);
    process.exit(1);
  }
}
 
main();
