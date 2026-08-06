module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM information_schema.tables
          WHERE table_schema = 'public'
            AND table_name = 'follow_ups'
        ) THEN
          CREATE TABLE follow_ups (
            id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
            contact_id UUID NULL REFERENCES contacts(id) ON DELETE CASCADE,
            my_contact_id UUID NULL REFERENCES my_contacts(id) ON DELETE CASCADE,
            contact_type VARCHAR(20) NOT NULL DEFAULT 'organization',
            status VARCHAR(20) NOT NULL DEFAULT 'new',
            follow_up_date TIMESTAMPTZ NULL,
            next_follow_up_date TIMESTAMPTZ NULL,
            follow_up_type VARCHAR(20) NULL,
            closing_date TIMESTAMPTZ NULL,
            title VARCHAR(255) NULL,
            description TEXT NULL,
            created_by UUID NULL REFERENCES users(id) ON DELETE SET NULL,
            updated_by UUID NULL REFERENCES users(id) ON DELETE SET NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMPTZ NULL
          );
        END IF;
      END
      $$;

      ALTER TABLE follow_ups
      ALTER COLUMN contact_id DROP NOT NULL;

      ALTER TABLE follow_ups
      ADD COLUMN IF NOT EXISTS my_contact_id UUID NULL REFERENCES my_contacts(id) ON DELETE CASCADE,
      ADD COLUMN IF NOT EXISTS contact_type VARCHAR(20),
      ADD COLUMN IF NOT EXISTS created_by UUID NULL REFERENCES users(id) ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NULL;

      UPDATE follow_ups
      SET contact_type = 'organization'
      WHERE contact_type IS NULL;

      UPDATE follow_ups
      SET created_by = updated_by
      WHERE created_by IS NULL
        AND updated_by IS NOT NULL;

      ALTER TABLE follow_ups
      ALTER COLUMN contact_type SET DEFAULT 'organization';

      ALTER TABLE follow_ups
      ALTER COLUMN contact_type SET NOT NULL;

      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'follow_ups_contact_type_check'
        ) THEN
          ALTER TABLE follow_ups
          ADD CONSTRAINT follow_ups_contact_type_check
          CHECK (contact_type IN ('organization', 'my_contact'));
        END IF;

        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'follow_ups_status_check'
        ) THEN
          ALTER TABLE follow_ups
          ADD CONSTRAINT follow_ups_status_check
          CHECK (status IN ('new', 'follow_up', 'cold', 'hot', 'converted', 'cancelled'));
        END IF;

        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'follow_ups_type_check'
        ) THEN
          ALTER TABLE follow_ups
          ADD CONSTRAINT follow_ups_type_check
          CHECK (follow_up_type IN ('call', 'meeting', 'email', 'task', 'chat', 'others'));
        END IF;

        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'follow_ups_next_date_check'
        ) THEN
          ALTER TABLE follow_ups
          ADD CONSTRAINT follow_ups_next_date_check
          CHECK (
            next_follow_up_date IS NULL
            OR follow_up_date IS NULL
            OR next_follow_up_date >= follow_up_date
          );
        END IF;

        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'follow_ups_closing_date_check'
        ) THEN
          ALTER TABLE follow_ups
          ADD CONSTRAINT follow_ups_closing_date_check
          CHECK (
            closing_date IS NULL
            OR follow_up_date IS NULL
            OR closing_date >= follow_up_date
          );
        END IF;

        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'follow_ups_contact_reference_check'
        ) THEN
          ALTER TABLE follow_ups
          ADD CONSTRAINT follow_ups_contact_reference_check
          CHECK (
            (contact_type = 'organization' AND contact_id IS NOT NULL AND my_contact_id IS NULL)
            OR
            (contact_type = 'my_contact' AND my_contact_id IS NOT NULL AND contact_id IS NULL)
          );
        END IF;
      END
      $$;

      CREATE INDEX IF NOT EXISTS idx_follow_ups_contact_id
        ON follow_ups(contact_id);

      CREATE INDEX IF NOT EXISTS idx_follow_ups_my_contact_id
        ON follow_ups(my_contact_id);

      CREATE INDEX IF NOT EXISTS idx_follow_ups_contact_type
        ON follow_ups(contact_type);

      CREATE INDEX IF NOT EXISTS idx_follow_ups_status
        ON follow_ups(status);

      CREATE INDEX IF NOT EXISTS idx_follow_ups_type
        ON follow_ups(follow_up_type);

      CREATE INDEX IF NOT EXISTS idx_follow_ups_follow_up_date
        ON follow_ups(follow_up_date DESC);

      CREATE INDEX IF NOT EXISTS idx_follow_ups_next_follow_up_date
        ON follow_ups(next_follow_up_date DESC);

      CREATE INDEX IF NOT EXISTS idx_follow_ups_created_at
        ON follow_ups(created_at DESC);

      CREATE INDEX IF NOT EXISTS idx_follow_ups_org_contact_history
        ON follow_ups(contact_id, created_at DESC)
        WHERE contact_id IS NOT NULL;

      CREATE INDEX IF NOT EXISTS idx_follow_ups_my_contact_history
        ON follow_ups(my_contact_id, created_at DESC)
        WHERE my_contact_id IS NOT NULL;
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP INDEX IF EXISTS idx_follow_ups_my_contact_history;
      DROP INDEX IF EXISTS idx_follow_ups_org_contact_history;
      DROP INDEX IF EXISTS idx_follow_ups_created_at;
      DROP INDEX IF EXISTS idx_follow_ups_next_follow_up_date;
      DROP INDEX IF EXISTS idx_follow_ups_follow_up_date;
      DROP INDEX IF EXISTS idx_follow_ups_type;
      DROP INDEX IF EXISTS idx_follow_ups_status;
      DROP INDEX IF EXISTS idx_follow_ups_contact_type;
      DROP INDEX IF EXISTS idx_follow_ups_my_contact_id;
      DROP INDEX IF EXISTS idx_follow_ups_contact_id;

      DROP TABLE IF EXISTS follow_ups;
    `);
  },
};
