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
      (generate_uuid_v7(),'project:read:all','Read All Projects','project',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'project:read:assigned','Read Assigned Projects','project',ARRAY['user'],true,true),
      (generate_uuid_v7(),'project:read:own','Read Own Projects','project',ARRAY['client'],true,true),
      (generate_uuid_v7(),'project:update:assigned','Update Assigned Projects','project',ARRAY['user'],true,true),
      (generate_uuid_v7(),'project:update:own','Update Own Projects','project',ARRAY['client'],true,true),
      (generate_uuid_v7(),'project:assign','Assign Project Users','project',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'project:unassign','Unassign Project Users','project',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'project:change-stage','Change Project Stage','project',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'project:update-stage-plans','Update Project Stage Plans','project',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'project:delete','Delete Projects','project',ARRAY['super_admin','admin'],true,false),

      -- ================= STAGE =================
      (generate_uuid_v7(),'stage:read','Read Stages','stage',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'stage:create','Create Stages','stage',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'stage:update','Update Stages','stage',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'stage:delete','Delete Stages','stage',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'stage:reorder','Reorder Stages','stage',ARRAY['super_admin','admin'],true,false)

      ON CONFLICT (name) DO NOTHING;
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DELETE FROM permissions
      WHERE name IN (
        'project:create',
        'project:read:all',
        'project:read:assigned',
        'project:read:own',
        'project:update:assigned',
        'project:update:own',
        'project:assign',
        'project:unassign',
        'project:change-stage',
        'project:update-stage-plans',
        'project:delete',
        'stage:read',
        'stage:create',
        'stage:update',
        'stage:delete',
        'stage:reorder'
      );
    `);
  }
};
