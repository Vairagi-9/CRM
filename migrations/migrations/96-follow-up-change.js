module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      -- Remove old foreign key constraints
      ALTER TABLE follow_ups
      DROP CONSTRAINT IF EXISTS follow_ups_contact_id_fkey,
      DROP CONSTRAINT IF EXISTS follow_ups_my_contact_id_fkey,
      DROP CONSTRAINT IF EXISTS follow_ups_contact_reference_check;

      -- Remove old columns
      ALTER TABLE follow_ups
      DROP COLUMN IF EXISTS my_contact_id;

      -- Change contact_id from UUID to VARCHAR
      ALTER TABLE follow_ups
      ALTER COLUMN contact_id TYPE VARCHAR(255)
      USING contact_id::TEXT;

      -- Add files column as TEXT array
      ALTER TABLE follow_ups
      ADD COLUMN IF NOT EXISTS files TEXT[] DEFAULT ARRAY[]::TEXT[];
    `);

    await queryInterface.sequelize.query(`
      -- Drop unused indexes
      DROP INDEX IF EXISTS idx_follow_ups_my_contact_id;
      DROP INDEX IF EXISTS idx_follow_ups_org_contact_history;
      DROP INDEX IF EXISTS idx_follow_ups_my_contact_history;

      -- Recreate contact_id index
      CREATE INDEX IF NOT EXISTS idx_follow_ups_contact_id
      ON follow_ups(contact_id);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      -- Remove files column
      ALTER TABLE follow_ups
      DROP COLUMN IF EXISTS files;

      -- Convert contact_id back to UUID
      ALTER TABLE follow_ups
      ALTER COLUMN contact_id TYPE UUID
      USING NULLIF(contact_id, '')::UUID;

      -- Re-add my_contact_id
      ALTER TABLE follow_ups
      ADD COLUMN IF NOT EXISTS my_contact_id UUID;

      -- Re-add foreign keys
      ALTER TABLE follow_ups
      ADD CONSTRAINT follow_ups_contact_id_fkey
        FOREIGN KEY (contact_id) REFERENCES contacts(id),

      ADD CONSTRAINT follow_ups_my_contact_id_fkey
        FOREIGN KEY (my_contact_id) REFERENCES my_contacts(id),

      ADD CONSTRAINT follow_ups_contact_reference_check
      CHECK (
        (
          contact_type = 'organization'
          AND contact_id IS NOT NULL
          AND my_contact_id IS NULL
        )
        OR
        (
          contact_type = 'my_contact'
          AND my_contact_id IS NOT NULL
          AND contact_id IS NULL
        )
      );
    `);

    await queryInterface.sequelize.query(`
      CREATE INDEX IF NOT EXISTS idx_follow_ups_my_contact_id
      ON follow_ups(my_contact_id);

      CREATE INDEX IF NOT EXISTS idx_follow_ups_org_contact_history
      ON follow_ups(contact_id, created_at DESC)
      WHERE contact_id IS NOT NULL;

      CREATE INDEX IF NOT EXISTS idx_follow_ups_my_contact_history
      ON follow_ups(my_contact_id, created_at DESC)
      WHERE my_contact_id IS NOT NULL;
    `);
  },
};