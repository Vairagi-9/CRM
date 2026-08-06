module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE follow_ups
      ADD COLUMN IF NOT EXISTS lead_id UUID NULL REFERENCES leads(id) ON DELETE CASCADE;

      ALTER TABLE follow_ups
      ADD COLUMN IF NOT EXISTS my_contact_id UUID NULL REFERENCES my_contacts(id) ON DELETE CASCADE;

      ALTER TABLE follow_ups
      ADD COLUMN IF NOT EXISTS contact_type VARCHAR(20) NOT NULL DEFAULT 'my_contact';

      ALTER TABLE follow_ups
      ADD COLUMN IF NOT EXISTS created_by UUID NULL REFERENCES users(id) ON DELETE SET NULL;

      ALTER TABLE follow_ups
      ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NULL;

      UPDATE follow_ups
      SET contact_type = 'my_contact'
      WHERE contact_type IS NULL OR BTRIM(contact_type) = '';

      ALTER TABLE follow_ups
      ALTER COLUMN contact_type SET DEFAULT 'my_contact';

      ALTER TABLE follow_ups
      ALTER COLUMN contact_type SET NOT NULL;

      ALTER TABLE follow_ups
      DROP CONSTRAINT IF EXISTS follow_ups_contact_reference_check;

      ALTER TABLE follow_ups
      DROP CONSTRAINT IF EXISTS follow_ups_contact_type_check;

      ALTER TABLE follow_ups
      DROP CONSTRAINT IF EXISTS follow_ups_status_check;

      ALTER TABLE follow_ups
      ADD CONSTRAINT follow_ups_contact_type_check
      CHECK (contact_type IN ('organization', 'my_contact', 'lead'));

      ALTER TABLE follow_ups
      ADD CONSTRAINT follow_ups_status_check
      CHECK (status IN ('new', 'tellicalling', 'follow_up', 'opportunity', 'converted', 'sld', 'technical_offer', 'approved', 'po', 'cancelled'));

      ALTER TABLE follow_ups
      ADD CONSTRAINT follow_ups_contact_reference_check
      CHECK (
        (contact_type = 'organization' AND contact_id IS NOT NULL AND my_contact_id IS NULL AND lead_id IS NULL)
        OR
        (contact_type = 'my_contact' AND my_contact_id IS NOT NULL AND contact_id IS NULL AND lead_id IS NULL)
        OR
        (contact_type = 'lead' AND lead_id IS NOT NULL AND contact_id IS NULL AND my_contact_id IS NULL)
      );

      CREATE INDEX IF NOT EXISTS idx_follow_ups_lead_id
        ON follow_ups(lead_id);

      CREATE INDEX IF NOT EXISTS idx_follow_ups_lead_history
        ON follow_ups(lead_id, created_at DESC)
        WHERE lead_id IS NOT NULL;
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE follow_ups
      DROP CONSTRAINT IF EXISTS follow_ups_contact_reference_check;

      ALTER TABLE follow_ups
      DROP CONSTRAINT IF EXISTS follow_ups_contact_type_check;

      ALTER TABLE follow_ups
      DROP CONSTRAINT IF EXISTS follow_ups_status_check;

      ALTER TABLE follow_ups
      ADD CONSTRAINT follow_ups_contact_type_check
      CHECK (contact_type IN ('organization', 'my_contact'));

      ALTER TABLE follow_ups
      ADD CONSTRAINT follow_ups_status_check
      CHECK (status IN ('new', 'follow_up', 'cold', 'hot', 'converted', 'cancelled'));

      ALTER TABLE follow_ups
      ADD CONSTRAINT follow_ups_contact_reference_check
      CHECK (
        (contact_type = 'organization' AND contact_id IS NOT NULL AND my_contact_id IS NULL)
        OR
        (contact_type = 'my_contact' AND my_contact_id IS NOT NULL AND contact_id IS NULL)
      );

      DROP INDEX IF EXISTS idx_follow_ups_lead_history;
      DROP INDEX IF EXISTS idx_follow_ups_lead_id;

      ALTER TABLE follow_ups
      DROP COLUMN IF EXISTS lead_id;
    `);
  },
};
