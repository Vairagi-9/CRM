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
        -- ================= IMPORT FILE =================
        (generate_uuid_v7(),'import-file:create','Import Contact Files','import-file',ARRAY['super_admin','admin','user'],true,true),
        (generate_uuid_v7(),'import-file:read:own','Read Own Import Files','import-file',ARRAY['super_admin','admin','user'],true,true),
        (generate_uuid_v7(),'import-file:read:all','Read All Import Files','import-file',ARRAY['super_admin','admin'],true,false),
        (generate_uuid_v7(),'import-file:manage','Manage All Import Files','import-file',ARRAY['super_admin','admin'],true,false),

        -- ================= FILE CONTACT =================
        (generate_uuid_v7(),'file-contact:read:own','Read Own File Contacts','file-contact',ARRAY['super_admin','admin','user'],true,true),
        (generate_uuid_v7(),'file-contact:read:all','Read All File Contacts','file-contact',ARRAY['super_admin','admin'],true,false),
        (generate_uuid_v7(),'file-contact:update:own','Update Own File Contacts','file-contact',ARRAY['super_admin','admin','user'],true,true),
        (generate_uuid_v7(),'file-contact:update:all','Update All File Contacts','file-contact',ARRAY['super_admin','admin'],true,false),
        (generate_uuid_v7(),'file-contact:transfer-to-lead','Transfer File Contacts to Leads','file-contact',ARRAY['super_admin','admin','user'],true,true),
        (generate_uuid_v7(),'file-contact:manage','Manage All File Contacts','file-contact',ARRAY['super_admin','admin'],true,false)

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
        'import-file:create',
        'import-file:read:own',
        'import-file:read:all',
        'import-file:manage',
        'file-contact:read:own',
        'file-contact:read:all',
        'file-contact:update:own',
        'file-contact:update:all',
        'file-contact:transfer-to-lead',
        'file-contact:manage'
      );
    `);
  },
};
