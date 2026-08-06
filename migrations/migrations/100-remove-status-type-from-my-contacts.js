module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      -- Step 1: Drop the status check constraint
      ALTER TABLE my_contacts
      DROP CONSTRAINT IF EXISTS my_contacts_status_check;

      -- Step 2: Drop index related to status
      DROP INDEX IF EXISTS idx_my_contacts_status;

      -- Step 3: Remove the status column
      ALTER TABLE my_contacts
      DROP COLUMN IF EXISTS status;

      -- Step 4: Remove the type column
      ALTER TABLE my_contacts
      DROP COLUMN IF EXISTS type;

      -- Step 5: Add comment explaining the change
      COMMENT ON TABLE my_contacts IS 
      'Personal contacts table. Status tracking moved to follow_ups table. Type classification removed as business requirement changed.';
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      -- Restore type column
      ALTER TABLE my_contacts
      ADD COLUMN IF NOT EXISTS type contact_type_enum DEFAULT 'temp'::contact_type_enum;

      -- Restore status column with varchar type (as per original schema)
      ALTER TABLE my_contacts
      ADD COLUMN IF NOT EXISTS status varchar(20) NOT NULL DEFAULT 'new'::character varying;

      -- Restore status check constraint
      ALTER TABLE my_contacts
      ADD CONSTRAINT my_contacts_status_check
      CHECK (
        (status)::text = ANY (
          (ARRAY[
            'new'::character varying,
            'follow_up'::character varying,
            'cold'::character varying,
            'hot'::character varying,
            'converted'::character varying,
            'cancelled'::character varying
          ])::text[]
        )
      );

      -- Restore index
      CREATE INDEX IF NOT EXISTS idx_my_contacts_status ON my_contacts(status);

      -- Remove comment
      COMMENT ON TABLE my_contacts IS NULL;
    `);
  },
};
