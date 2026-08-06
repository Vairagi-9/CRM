module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE my_contacts
      ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'new';

      ALTER TABLE my_contacts
      DROP CONSTRAINT IF EXISTS my_contacts_status_check;

      ALTER TABLE my_contacts
      ADD CONSTRAINT my_contacts_status_check
      CHECK (status IN ('new', 'follow_up', 'cold', 'hot', 'converted', 'cancelled'));

      CREATE INDEX IF NOT EXISTS idx_my_contacts_status
        ON my_contacts(status);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP INDEX IF EXISTS idx_my_contacts_status;

      ALTER TABLE my_contacts
      DROP CONSTRAINT IF EXISTS my_contacts_status_check;

      ALTER TABLE my_contacts
      DROP COLUMN IF EXISTS status;
    `);
  },
};
