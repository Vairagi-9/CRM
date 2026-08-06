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
      (
        generate_uuid_v7(),
        'project:update:all',
        'Update All Projects',
        'project',
        ARRAY['super_admin'],
        true,
        false
      )
      ON CONFLICT (name) DO NOTHING;
    `);
 
    await queryInterface.sequelize.query(`
      DELETE FROM permissions
      WHERE name IN (
        'project:read',
        'project:update',
        'project:manage'
      );
    `);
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
      (
        generate_uuid_v7(),
        'project:read',
        'Read Projects',
        'project',
        ARRAY['super_admin','admin'],
        true,
        false
      ),
      (
        generate_uuid_v7(),
        'project:update',
        'Update Projects',
        'project',
        ARRAY['super_admin','admin'],
        true,
        false
      ),
      (
        generate_uuid_v7(),
        'project:manage',
        'Manage Projects',
        'project',
        ARRAY['super_admin','admin'],
        true,
        false
      )
      ON CONFLICT (name) DO NOTHING;
    `);
 
    await queryInterface.sequelize.query(`
      DELETE FROM permissions
      WHERE name = 'project:update:all';
    `);
  }
};