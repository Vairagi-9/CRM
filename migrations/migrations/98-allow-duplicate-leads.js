module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      -- Drop the unique index that prevents duplicate leads
      -- This allows the same contact to be transferred to leads multiple times
      DROP INDEX IF EXISTS idx_leads_contact_id_unique;

      -- Create a non-unique index for performance (query optimization)
      CREATE INDEX IF NOT EXISTS idx_leads_contact_id_contact_type 
      ON leads(contact_id, COALESCE(contact_type, 'file_contact'));

      -- Add comment to explain why duplicates are allowed
      COMMENT ON INDEX idx_leads_contact_id_contact_type IS 
      'Non-unique index for query performance. Allows multiple leads per contact.';
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      -- Drop the non-unique index
      DROP INDEX IF EXISTS idx_leads_contact_id_contact_type;

      -- Restore the unique index (prevents duplicates)
      CREATE UNIQUE INDEX IF NOT EXISTS idx_leads_contact_id_unique 
      ON leads(contact_id);
    `);
  },
};
