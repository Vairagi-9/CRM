module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP INDEX IF EXISTS idx_contacts_discom;
      DROP INDEX IF EXISTS idx_contacts_circle;
      DROP INDEX IF EXISTS idx_contacts_division;

      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_name = 'contacts' AND column_name = 'first_name'
        ) AND NOT EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_name = 'contacts' AND column_name = 'name'
        ) THEN
          ALTER TABLE contacts RENAME COLUMN first_name TO name;
        END IF;
      END
      $$;

      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_name = 'contacts' AND column_name = 'description'
        ) AND NOT EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_name = 'contacts' AND column_name = 'notes'
        ) THEN
          ALTER TABLE contacts RENAME COLUMN description TO notes;
        END IF;
      END
      $$;

      ALTER TABLE contacts
      DROP COLUMN IF EXISTS last_name,
      DROP COLUMN IF EXISTS address_line_1,
      DROP COLUMN IF EXISTS address_line_2,
      DROP COLUMN IF EXISTS is_deleted,
      DROP COLUMN IF EXISTS deleted_by,
      DROP COLUMN IF EXISTS deleted_at,
      DROP COLUMN IF EXISTS type,
      DROP COLUMN IF EXISTS follow_up_status,
      DROP COLUMN IF EXISTS discom,
      DROP COLUMN IF EXISTS circle,
      DROP COLUMN IF EXISTS division,
      DROP COLUMN IF EXISTS sub_division;

      DROP TYPE IF EXISTS contact_type_enum;
      DROP TYPE IF EXISTS follow_up_status_enum;
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'contact_type_enum') THEN
          CREATE TYPE contact_type_enum AS ENUM ('lead', 'customer');
        END IF;
      END
      $$;

      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'follow_up_status_enum') THEN
          CREATE TYPE follow_up_status_enum AS ENUM ('pending', 'completed');
        END IF;
      END
      $$;

      ALTER TABLE contacts
      ADD COLUMN IF NOT EXISTS last_name VARCHAR(150),
      ADD COLUMN IF NOT EXISTS address_line_1 TEXT,
      ADD COLUMN IF NOT EXISTS address_line_2 TEXT,
      ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS deleted_by UUID REFERENCES users(id) ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS type contact_type_enum DEFAULT 'lead',
      ADD COLUMN IF NOT EXISTS follow_up_status follow_up_status_enum DEFAULT 'pending',
      ADD COLUMN IF NOT EXISTS discom VARCHAR(255),
      ADD COLUMN IF NOT EXISTS circle VARCHAR(255),
      ADD COLUMN IF NOT EXISTS division VARCHAR(255),
      ADD COLUMN IF NOT EXISTS sub_division VARCHAR(255);

      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_name = 'contacts' AND column_name = 'name'
        ) AND NOT EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_name = 'contacts' AND column_name = 'first_name'
        ) THEN
          ALTER TABLE contacts RENAME COLUMN name TO first_name;
        END IF;
      END
      $$;

      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_name = 'contacts' AND column_name = 'notes'
        ) AND NOT EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_name = 'contacts' AND column_name = 'description'
        ) THEN
          ALTER TABLE contacts RENAME COLUMN notes TO description;
        END IF;
      END
      $$;

      CREATE INDEX IF NOT EXISTS idx_contacts_discom ON contacts(discom);
      CREATE INDEX IF NOT EXISTS idx_contacts_circle ON contacts(circle);
      CREATE INDEX IF NOT EXISTS idx_contacts_division ON contacts(division);
    `);
  },
};
