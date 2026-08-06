module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- =================================
      -- ADD NEW FIELDS TO CONTACTS
      -- =================================
      ALTER TABLE contacts
      ADD COLUMN discom VARCHAR(255),
      ADD COLUMN circle VARCHAR(255),
      ADD COLUMN division VARCHAR(255),
      ADD COLUMN sub_division VARCHAR(255),
      ADD COLUMN metadata JSONB;

      -- Optional indexes (for filtering/search)
      CREATE INDEX idx_contacts_discom ON contacts(discom);
      CREATE INDEX idx_contacts_circle ON contacts(circle);
      CREATE INDEX idx_contacts_division ON contacts(division);

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE contacts
      DROP COLUMN IF EXISTS discom,
      DROP COLUMN IF EXISTS circle,
      DROP COLUMN IF EXISTS division,
      DROP COLUMN IF EXISTS sub_division,
      DROP COLUMN IF EXISTS metadata;

    `);
  }
};