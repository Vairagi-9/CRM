module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
    CREATE TYPE project_priority AS ENUM (
        'high',
        'medium',
        'low'
    );

      CREATE TABLE IF NOT EXISTS projects (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
        name VARCHAR(255) NOT NULL,
        description TEXT,
        company_id UUID REFERENCES companies(id),
        contacts_id UUID[],
        stage_id UUID REFERENCES stages(id),
        is_active BOOLEAN DEFAULT TRUE,
        commissioning_date DATE,
        assigned_to UUID[],
        logo TEXT,
        timeline JSONB,
        notify_users UUID[],
        priority project_priority DEFAULT 'medium',
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        created_by UUID REFERENCES users(id),
        updated_at TIMESTAMPTZ,
        updated_by UUID REFERENCES users(id)
    );

      CREATE INDEX idx_projects_company_id ON projects(company_id);
      CREATE INDEX idx_projects_id ON projects(id);
      CREATE INDEX idx_projects_priority ON projects(priority);
      CREATE INDEX idx_projects_assigned_to ON projects USING GIN (assigned_to);
      CREATE INDEX idx_projects_notify_users ON projects USING GIN (notify_users);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS projects CASCADE;`);
  },
};
