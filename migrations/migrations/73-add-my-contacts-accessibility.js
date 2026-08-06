module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE my_contacts
      ADD COLUMN IF NOT EXISTS accessibility UUID[] NOT NULL DEFAULT ARRAY[]::UUID[];

      CREATE INDEX IF NOT EXISTS idx_my_contacts_accessibility
        ON my_contacts USING GIN (accessibility);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP INDEX IF EXISTS idx_my_contacts_accessibility;

      ALTER TABLE my_contacts
      DROP COLUMN IF EXISTS accessibility;
    `);
  },
};
