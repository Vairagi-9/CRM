module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'testing_device_status') THEN
          CREATE TYPE testing_device_status AS ENUM (
            'in_production',
            'panel_ready',
            'testing_in_progress',
            'testing_completed'
          );
        END IF;
      END
      $$;

      CREATE TABLE IF NOT EXISTS testing_devices (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
        project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
        type VARCHAR(255),
        device VARCHAR(255),
        rs_no VARCHAR(255),
        serial_number VARCHAR(255),
        imei_number VARCHAR(255),
        mac_no VARCHAR(255),
        router_no VARCHAR(255),
        sim_number VARCHAR(255),
        tested_by UUID REFERENCES users(id) ON DELETE SET NULL,
        status testing_device_status DEFAULT 'in_production',
        status_history JSONB DEFAULT '[]'::jsonb,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        created_by UUID REFERENCES users(id) ON DELETE SET NULL,
        updated_at TIMESTAMPTZ,
        updated_by UUID REFERENCES users(id) ON DELETE SET NULL
      );

      CREATE INDEX IF NOT EXISTS idx_testing_devices_id ON testing_devices(id);
      CREATE INDEX IF NOT EXISTS idx_testing_devices_project_id ON testing_devices(project_id);
      CREATE INDEX IF NOT EXISTS idx_testing_devices_status ON testing_devices(status);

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
        (generate_uuid_v7(),'module:testing','Testing Module Access','testing',ARRAY['super_admin','admin','user'],true,false),
        (generate_uuid_v7(),'testing:create','Create Testing','testing',ARRAY['super_admin','admin','user'],true,false),
        (generate_uuid_v7(),'testing:read','Read Testing','testing',ARRAY['super_admin','admin','user'],true,true),
        (generate_uuid_v7(),'testing:update','Update Testing','testing',ARRAY['super_admin','admin','user'],true,false),
        (generate_uuid_v7(),'testing:delete','Delete Testing','testing',ARRAY['super_admin','admin'],true,false),
        (generate_uuid_v7(),'testing:manage','Manage Testing','testing',ARRAY['super_admin','admin'],true,false)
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
      DROP TABLE IF EXISTS testing_devices CASCADE;
      DROP TYPE IF EXISTS testing_device_status;

      DELETE FROM permissions
      WHERE name IN (
        'module:testing',
        'testing:create',
        'testing:read',
        'testing:update',
        'testing:delete',
        'testing:manage'
      );
    `);
  },
};
