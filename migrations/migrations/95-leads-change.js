module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      -- Remove foreign key constraint from contact_id
      ALTER TABLE leads
      DROP CONSTRAINT IF EXISTS leads_contact_id_fkey;

      -- Convert contact_id from UUID to VARCHAR
      ALTER TABLE leads
      ALTER COLUMN contact_id TYPE VARCHAR(255)
      USING contact_id::TEXT;

      -- Add new columns
      ALTER TABLE leads
      ADD COLUMN IF NOT EXISTS contact_type VARCHAR(50),
      ADD COLUMN IF NOT EXISTS assigned_users UUID[] DEFAULT ARRAY[]::UUID[];

      -- Create index
      CREATE INDEX IF NOT EXISTS idx_leads_contact_type
      ON leads(contact_type);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      -- Drop added columns
      ALTER TABLE leads
      DROP COLUMN IF EXISTS contact_type,
      DROP COLUMN IF EXISTS assigned_users;

      -- Remove index
      DROP INDEX IF EXISTS idx_leads_contact_type;

      -- Convert contact_id back to UUID
      ALTER TABLE leads
      ALTER COLUMN contact_id TYPE UUID
      USING NULLIF(contact_id, '')::UUID;

      -- Re-add foreign key
      ALTER TABLE leads
      ADD CONSTRAINT leads_contact_id_fkey
      FOREIGN KEY (contact_id) REFERENCES contacts(id);
    `);
  },
};