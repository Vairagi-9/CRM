module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS contacts (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
        first_name VARCHAR(150) NOT NULL,
        last_name VARCHAR(150),
        description TEXT,
        company_id UUID REFERENCES companies(id),
        emails TEXT[],
        phone_numbers TEXT[],
        designation VARCHAR(150),
        address JSONB,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        created_by UUID REFERENCES users(id),
        updated_at TIMESTAMPTZ,
        updated_by UUID REFERENCES users(id)
      );

      CREATE INDEX idx_contacts_id ON contacts(id);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS contacts CASCADE;`);
  },
};