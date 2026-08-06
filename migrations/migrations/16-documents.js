module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS documents (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
        file_name VARCHAR(512) NOT NULL,
        file_type VARCHAR(255),
        file_size BIGINT,
        file_path TEXT NOT NULL,
        uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
        uploaded_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
        ticket_id UUID REFERENCES tickets(id) ON DELETE SET NULL,
        activities_id UUID REFERENCES activities(id) ON DELETE SET NULL,
        is_deleted BOOLEAN DEFAULT FALSE
      );

      CREATE INDEX idx_documents_project_id ON documents(project_id);
      CREATE INDEX idx_documents_ticket_id ON documents(ticket_id);
      CREATE INDEX idx_documents_activities_id ON documents(activities_id);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP TABLE IF EXISTS documents CASCADE;
    `);
  }
};
