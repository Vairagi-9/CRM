module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
        CREATE TYPE task_status AS ENUM (
            'todo',
            'inprogress',
            'pause',
            'completed',
            'cancelled'
        );

        CREATE TYPE task_priority AS ENUM (
            'low',
            'medium',
            'high',
            'urgent'
        );

        CREATE TABLE IF NOT EXISTS tasks (
            id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
            title VARCHAR(255) NOT NULL,
            description TEXT,
            status task_status DEFAULT 'todo',
            priority task_priority DEFAULT 'medium',
            due_date DATE,
            assigned_to UUID REFERENCES users(id),
            project_id UUID REFERENCES projects(id),
            start_date TIMESTAMPTZ,
            end_date TIMESTAMPTZ,
            estimated_time INTEGER,
            total_time INTEGER,
            completed_in INTEGER,
            change_in_stages JSONB,
            created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMPTZ
        );

      CREATE INDEX idx_tasks_status ON tasks(status);
      CREATE INDEX idx_tasks_priority ON tasks(priority);
      CREATE INDEX idx_tasks_project ON tasks(project_id);
      CREATE INDEX idx_tasks_assigned_to ON tasks(assigned_to);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS tasks CASCADE;`);
  },
};