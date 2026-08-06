module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
        CREATE TYPE activity_status AS ENUM (
            'pending',
            'in_progress',
            'completed',
            'cancelled'
        );

        CREATE TYPE activity_priority AS ENUM (
            'high',
            'medium',
            'low'
        );

        CREATE TABLE IF NOT EXISTS activities (
            id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
            name VARCHAR(255) NOT NULL,
            description TEXT,
            project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
            assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
            created_by UUID REFERENCES users(id),
            status activity_status DEFAULT 'pending',
            expected_start_date DATE,
            expected_end_date DATE,
            actual_start_date DATE,
            actual_end_date DATE,
            duration INTEGER,
            expected_time INTEGER,
            current_stage_id UUID REFERENCES stages(id),
            new_stage_id UUID REFERENCES stages(id),
            priority activity_priority DEFAULT 'medium',
            metadata JSONB,
            created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMPTZ,
            updated_by UUID REFERENCES users(id),
            deleted_at TIMESTAMPTZ,
            deleted_by UUID REFERENCES users(id) ON DELETE SET NULL
        );

      CREATE INDEX idx_activities_id ON activities(id);
      CREATE INDEX idx_activities_project_id ON activities(project_id);
      CREATE INDEX idx_activities_assigned_to ON activities(assigned_to);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS activities CASCADE;`);
  },
};