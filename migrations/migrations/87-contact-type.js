module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      -- Create enum type if not exists
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM pg_type
          WHERE typname = 'contact_type_enum'
        ) THEN
          CREATE TYPE contact_type_enum AS ENUM ('temp', 'perm');
        END IF;
      END
      $$;

      -- Add column in contacts table
      ALTER TABLE contacts
      ADD COLUMN IF NOT EXISTS type contact_type_enum DEFAULT 'temp';

      -- Add column in my_contacts table
      ALTER TABLE my_contacts
      ADD COLUMN IF NOT EXISTS type contact_type_enum DEFAULT 'temp';
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      -- Remove column from contacts
      ALTER TABLE contacts
      DROP COLUMN IF EXISTS type;

      -- Remove column from my_contacts
      ALTER TABLE my_contacts
      DROP COLUMN IF EXISTS type;

      -- Drop enum type
      DROP TYPE IF EXISTS contact_type_enum;
    `);
  },
};