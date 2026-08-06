module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_contacts_source') THEN
          CREATE TYPE enum_contacts_source AS ENUM ('file', 'form');
        END IF;
      END $$;

      ALTER TABLE projects
      ADD COLUMN IF NOT EXISTS commissioning_invoice_email_sent BOOLEAN NOT NULL DEFAULT FALSE;

      ALTER TABLE contacts
      ADD COLUMN IF NOT EXISTS source enum_contacts_source NULL;

      UPDATE projects
      SET commissioning_invoice_email_sent = FALSE
      WHERE commissioning_invoice_email_sent IS NULL;

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE contacts
      DROP COLUMN IF EXISTS source;

      ALTER TABLE projects
      DROP COLUMN IF EXISTS commissioning_invoice_email_sent;

      DROP TYPE IF EXISTS enum_contacts_source;
    `);
  },
};
