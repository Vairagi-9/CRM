module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- =================================
      -- ENUMS
      -- =================================
      CREATE TYPE contact_type_enum AS ENUM (
        'lead',
        'customer'
      );

      CREATE TYPE follow_up_status_enum AS ENUM (
        'pending',
        'completed'
      );


      -- =================================
      -- CONTACTS TABLE UPDATE
      -- =================================
      ALTER TABLE contacts
      ADD COLUMN is_deleted BOOLEAN DEFAULT FALSE,
      ADD COLUMN deleted_at TIMESTAMPTZ,
      ADD COLUMN deleted_by UUID REFERENCES users(id) ON DELETE SET NULL,
      ADD COLUMN type contact_type_enum DEFAULT 'lead',
      ADD COLUMN follow_up_status follow_up_status_enum DEFAULT 'pending';


      -- =================================
      -- INDEXES (important)
      -- =================================
      CREATE INDEX idx_contacts_type ON contacts(type);
      CREATE INDEX idx_contacts_follow_up_status ON contacts(follow_up_status);

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE contacts
      DROP COLUMN IF EXISTS is_deleted,
      DROP COLUMN IF EXISTS deleted_at,
      DROP COLUMN IF EXISTS deleted_by,
      DROP COLUMN IF EXISTS type,
      DROP COLUMN IF EXISTS follow_up_status;

      DROP TYPE IF EXISTS contact_type_enum;
      DROP TYPE IF EXISTS follow_up_status_enum;

    `);
  }
};