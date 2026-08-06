module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE follow_ups
      ALTER COLUMN contact_id DROP NOT NULL;

      ALTER TABLE follow_ups
      ADD COLUMN IF NOT EXISTS my_contact_id UUID NULL REFERENCES my_contacts(id) ON DELETE CASCADE,
      ADD COLUMN IF NOT EXISTS contact_type VARCHAR(20),
      ADD COLUMN IF NOT EXISTS created_by UUID NULL REFERENCES users(id) ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NULL;

      ALTER TABLE follow_ups
      ALTER COLUMN contact_type SET DEFAULT 'my_contact';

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

      CREATE INDEX IF NOT EXISTS idx_follow_ups_my_contact_id
        ON follow_ups(my_contact_id);

      CREATE INDEX IF NOT EXISTS idx_follow_ups_contact_type
        ON follow_ups(contact_type);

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
      ALTER TABLE follow_ups
      DROP CONSTRAINT IF EXISTS follow_ups_contact_reference_check;

      ALTER TABLE follow_ups
      DROP CONSTRAINT IF EXISTS follow_ups_contact_type_check;

      DROP INDEX IF EXISTS idx_follow_ups_my_contact_history;
      DROP INDEX IF EXISTS idx_follow_ups_org_contact_history;
      DROP INDEX IF EXISTS idx_follow_ups_created_at;
      DROP INDEX IF EXISTS idx_follow_ups_contact_type;
      DROP INDEX IF EXISTS idx_follow_ups_my_contact_id;

      ALTER TABLE follow_ups
      DROP COLUMN IF EXISTS updated_at,
      DROP COLUMN IF EXISTS created_by,
      DROP COLUMN IF EXISTS contact_type,
      DROP COLUMN IF EXISTS my_contact_id;

      ALTER TABLE follow_ups
      ALTER COLUMN contact_id SET NOT NULL;
    `);
  },
};
