module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- ================= ENUM =================
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_my_contacts_source') THEN
          CREATE TYPE enum_my_contacts_source AS ENUM ('file', 'form');
        END IF;
      END
      $$;

      -- ================= TABLE =================
      CREATE TABLE IF NOT EXISTS my_contacts (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),

        name VARCHAR(255) NOT NULL,
        notes TEXT NULL,

        company_id UUID NULL REFERENCES companies(id),

        email TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
        phone_no TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],

        designation VARCHAR(150) NULL,

        city VARCHAR(100) NULL,
        state VARCHAR(100) NULL,
        pin VARCHAR(20) NULL,

        source enum_my_contacts_source NULL,

        metadata JSONB NOT NULL DEFAULT '{}'::jsonb,

        created_by UUID NOT NULL REFERENCES users(id),
        updated_by UUID NULL REFERENCES users(id),

        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NULL,
        deleted_at TIMESTAMPTZ NULL
      );

      -- ================= INDEXES =================

      CREATE INDEX IF NOT EXISTS idx_my_contacts_name
        ON my_contacts(name);

      CREATE INDEX IF NOT EXISTS idx_my_contacts_company_id
        ON my_contacts(company_id);

      CREATE INDEX IF NOT EXISTS idx_my_contacts_created_at
        ON my_contacts(created_at DESC);

      CREATE INDEX IF NOT EXISTS idx_my_contacts_email
        ON my_contacts USING GIN (email);

      CREATE INDEX IF NOT EXISTS idx_my_contacts_phone_no
        ON my_contacts USING GIN (phone_no);

      CREATE INDEX IF NOT EXISTS idx_my_contacts_metadata
        ON my_contacts USING GIN (metadata);

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- ================= DROP INDEXES =================
      DROP INDEX IF EXISTS idx_my_contacts_metadata;
      DROP INDEX IF EXISTS idx_my_contacts_phone_no;
      DROP INDEX IF EXISTS idx_my_contacts_email;
      DROP INDEX IF EXISTS idx_my_contacts_created_at;
      DROP INDEX IF EXISTS idx_my_contacts_company_id;
      DROP INDEX IF EXISTS idx_my_contacts_name;

      -- ================= DROP TABLE =================
      DROP TABLE IF EXISTS my_contacts;

      -- ================= DROP ENUM =================
      DROP TYPE IF EXISTS enum_my_contacts_source;

    `);
  },
};