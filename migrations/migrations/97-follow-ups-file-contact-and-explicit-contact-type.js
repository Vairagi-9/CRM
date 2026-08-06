module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE follow_ups
      DROP CONSTRAINT IF EXISTS follow_ups_contact_reference_check;

      ALTER TABLE follow_ups
      DROP CONSTRAINT IF EXISTS follow_ups_contact_type_check;

      ALTER TABLE follow_ups
      DROP CONSTRAINT IF EXISTS follow_ups_status_check;

      ALTER TABLE follow_ups
      ALTER COLUMN contact_type DROP DEFAULT;

      ALTER TABLE follow_ups
      ADD CONSTRAINT follow_ups_contact_type_check
      CHECK (
        (contact_type)::text = ANY (
          (
            ARRAY[
              'organization'::character varying,
              'my_contact'::character varying,
              'lead'::character varying,
              'file_contact'::character varying
            ]
          )::text[]
        )
      );

      ALTER TABLE follow_ups
      ADD CONSTRAINT follow_ups_status_check
      CHECK (
        (status)::text = ANY (
          (
            ARRAY[
              'new'::character varying,
              'tellicalling'::character varying,
              'follow_up'::character varying,
              'technical_offer'::character varying,
              'commercial_offer'::character varying,
              'negotiation'::character varying,
              'converted'::character varying,
              'cancelled'::character varying,
              'hold'::character varying,
              'opportunity'::character varying,
              'sld'::character varying,
              'approved'::character varying,
              'po'::character varying
            ]
          )::text[]
        )
      );
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE follow_ups
      DROP CONSTRAINT IF EXISTS follow_ups_contact_type_check;

      ALTER TABLE follow_ups
      DROP CONSTRAINT IF EXISTS follow_ups_status_check;

      ALTER TABLE follow_ups
      ALTER COLUMN contact_type SET DEFAULT 'my_contact';

      ALTER TABLE follow_ups
      ADD CONSTRAINT follow_ups_contact_type_check
      CHECK (
        (contact_type)::text = ANY (
          (
            ARRAY[
              'organization'::character varying,
              'my_contact'::character varying,
              'lead'::character varying
            ]
          )::text[]
        )
      );

      ALTER TABLE follow_ups
      ADD CONSTRAINT follow_ups_status_check
      CHECK (
        (status)::text = ANY (
          (
            ARRAY[
              'new'::character varying,
              'tellicalling'::character varying,
              'follow_up'::character varying,
              'opportunity'::character varying,
              'converted'::character varying,
              'sld'::character varying,
              'technical_offer'::character varying,
              'approved'::character varying,
              'po'::character varying,
              'cancelled'::character varying
            ]
          )::text[]
        )
      );
    `);
  },
};
