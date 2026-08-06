module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS companies (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
        name VARCHAR(255) NOT NULL,
        address JSONB,
        emails TEXT[],
        phones TEXT[],
        website VARCHAR(255),
        logo TEXT,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ,
        created_by UUID REFERENCES users(id),
        updated_by UUID REFERENCES users(id)
      );

      CREATE INDEX idx_companies_id ON companies(id);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS companies CASCADE;`);
  },
};
