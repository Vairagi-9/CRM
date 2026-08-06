module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS file_contacts (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),

        name VARCHAR(255) NOT NULL,
        notes TEXT,

        company_id UUID REFERENCES companies(id),

        email TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
        phone_no TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],

        designation VARCHAR(150),
        city VARCHAR(100),
        state VARCHAR(100),
        pin VARCHAR(20),

        metadata JSONB NOT NULL DEFAULT '{}'::JSONB,

        import_file_id UUID REFERENCES import_files(id),

        status VARCHAR(50) NOT NULL DEFAULT 'new',

        created_by UUID REFERENCES users(id),
        updated_by UUID REFERENCES users(id),

        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ,
        deleted_at TIMESTAMPTZ
      );

      CREATE INDEX IF NOT EXISTS idx_file_contacts_name ON file_contacts(name);
      CREATE INDEX IF NOT EXISTS idx_file_contacts_company_id ON file_contacts(company_id);
      CREATE INDEX IF NOT EXISTS idx_file_contacts_created_at ON file_contacts(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_file_contacts_email ON file_contacts USING GIN (email);
      CREATE INDEX IF NOT EXISTS idx_file_contacts_phone_no ON file_contacts USING GIN (phone_no);
      CREATE INDEX IF NOT EXISTS idx_file_contacts_metadata ON file_contacts USING GIN (metadata);
      CREATE INDEX IF NOT EXISTS idx_file_contacts_status ON file_contacts(status);
      CREATE INDEX IF NOT EXISTS idx_file_contacts_import_file_id ON file_contacts(import_file_id);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP TABLE IF EXISTS file_contacts CASCADE;
    `);
  },
};
