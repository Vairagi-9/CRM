module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'contact_status_enum') THEN
          CREATE TYPE contact_status_enum AS ENUM (
            'new',
            'follow_up',
            'cold',
            'hot',
            'converted',
            'cancelled'
          );
        END IF;
      END
      $$;

      ALTER TABLE contacts
      ADD COLUMN IF NOT EXISTS status contact_status_enum NOT NULL DEFAULT 'new';

      WITH latest_follow_up AS (
        SELECT DISTINCT ON (f.contact_id)
          f.contact_id,
          f.status
        FROM follow_ups f
        WHERE f.contact_id IS NOT NULL
          AND (
            NOT EXISTS (
              SELECT 1
              FROM information_schema.columns
              WHERE table_schema = 'public'
                AND table_name = 'follow_ups'
                AND column_name = 'contact_type'
            )
            OR f.contact_type = 'organization'
          )
        ORDER BY f.contact_id, f.created_at DESC, f.follow_up_date DESC NULLS LAST, f.id DESC
      )
      UPDATE contacts c
      SET status = CASE
        WHEN lf.status IN ('new', 'follow_up', 'cold', 'hot', 'converted', 'cancelled')
          THEN lf.status::contact_status_enum
        ELSE 'new'::contact_status_enum
      END
      FROM latest_follow_up lf
      WHERE c.id = lf.contact_id;

      CREATE INDEX IF NOT EXISTS idx_contacts_status
        ON contacts(status);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP INDEX IF EXISTS idx_contacts_status;

      ALTER TABLE contacts
      DROP COLUMN IF EXISTS status;

      DROP TYPE IF EXISTS contact_status_enum;
    `);
  },
};
