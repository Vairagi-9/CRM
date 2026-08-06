module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
        CREATE TABLE IF NOT EXISTS comments (
            id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
            entity_name VARCHAR(50) NOT NULL,
            entity_id UUID NOT NULL,
            comment TEXT NOT NULL,
            created_by UUID REFERENCES users(id),
            updated_by UUID REFERENCES users(id),
            created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMPTZ
        );

      CREATE INDEX idx_comments_entity ON comments(entity_name, entity_id);
      CREATE INDEX idx_comments_created_by ON comments(created_by);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS comments CASCADE;`);
  },
};