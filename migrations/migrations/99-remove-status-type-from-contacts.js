module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      -- Step 1: Drop indexes related to status and type
      DROP INDEX IF EXISTS idx_contacts_status;
      DROP INDEX IF EXISTS idx_contacts_type;
      DROP INDEX IF EXISTS idx_contacts_type_status;
      DROP INDEX IF EXISTS idx_contacts_source_type;

      -- Step 2: Remove the status column
      ALTER TABLE contacts
      DROP COLUMN IF EXISTS status;

      -- Step 3: Remove the type column
      ALTER TABLE contacts
      DROP COLUMN IF EXISTS type;

      -- Step 4: Add comment explaining the change
      COMMENT ON TABLE contacts IS 
      'Organization contacts table. Status tracking moved to follow_ups table. Type classification removed as business requirement changed.';
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      -- Restore type column
      ALTER TABLE contacts
      ADD COLUMN IF NOT EXISTS type contact_type_enum DEFAULT 'temp'::contact_type_enum;

      -- Restore status column
      ALTER TABLE contacts
      ADD COLUMN IF NOT EXISTS status contact_status_enum NOT NULL DEFAULT 'new'::contact_status_enum;

      -- Restore indexes
      CREATE INDEX IF NOT EXISTS idx_contacts_status ON contacts(status);
      CREATE INDEX IF NOT EXISTS idx_contacts_type ON contacts(type);
      CREATE INDEX IF NOT EXISTS idx_contacts_type_status ON contacts(type, status);
      CREATE INDEX IF NOT EXISTS idx_contacts_source_type ON contacts(source, type);

      -- Remove comment
      COMMENT ON TABLE contacts IS NULL;
    `);
  },
};
