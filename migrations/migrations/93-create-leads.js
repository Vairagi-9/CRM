module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS leads (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),

        contact_id UUID NOT NULL REFERENCES file_contacts(id),

        status VARCHAR(50) NOT NULL DEFAULT 'new',
        description TEXT,
        accessibility TEXT[] DEFAULT ARRAY[]::TEXT[],

        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        created_by UUID REFERENCES users(id),

        updated_at TIMESTAMPTZ,
        updated_by UUID REFERENCES users(id)
      );

      CREATE UNIQUE INDEX IF NOT EXISTS idx_leads_contact_id_unique ON leads(contact_id);
      CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
      CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads(created_at);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP INDEX IF EXISTS idx_leads_created_at;
      DROP INDEX IF EXISTS idx_leads_status;
      DROP INDEX IF EXISTS idx_leads_contact_id_unique;
      DROP TABLE IF EXISTS leads;
    `);
  },
};
