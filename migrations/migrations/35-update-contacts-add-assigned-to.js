module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE contacts
      ADD COLUMN assigned_to UUID REFERENCES users(id) ON DELETE SET NULL;

      -- Index for better performance
      CREATE INDEX idx_contacts_assigned_to ON contacts(assigned_to);

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE contacts
      DROP COLUMN IF EXISTS assigned_to;

    `);
  }
};