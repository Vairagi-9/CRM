module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      -- Step 1: Drop the foreign key constraint
      ALTER TABLE follow_ups
      DROP CONSTRAINT IF EXISTS follow_ups_lead_id_fkey;

      -- Step 2: Drop indexes related to lead_id
      DROP INDEX IF EXISTS idx_follow_ups_lead_id;
      DROP INDEX IF EXISTS idx_follow_ups_lead_history;

      -- Step 3: Remove the lead_id column
      ALTER TABLE follow_ups
      DROP COLUMN IF EXISTS lead_id;

      -- Step 4: Add comment explaining the change
      COMMENT ON TABLE follow_ups IS 
      'Follow-ups table. Polymorphic relationship via contact_type and contact_id. Lead tracking moved to contact_type=lead with contact_id pointing to leads.id.';
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      -- Restore lead_id column
      ALTER TABLE follow_ups
      ADD COLUMN IF NOT EXISTS lead_id uuid;

      -- Restore foreign key constraint
      ALTER TABLE follow_ups
      ADD CONSTRAINT follow_ups_lead_id_fkey
      FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE;

      -- Restore indexes
      CREATE INDEX IF NOT EXISTS idx_follow_ups_lead_id 
      ON follow_ups(lead_id);

      CREATE INDEX IF NOT EXISTS idx_follow_ups_lead_history 
      ON follow_ups(lead_id, created_at DESC) 
      WHERE lead_id IS NOT NULL;

      -- Remove comment
      COMMENT ON TABLE follow_ups IS NULL;
    `);
  },
};
