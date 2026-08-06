module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      CREATE SEQUENCE IF NOT EXISTS public.tickets_ticket_number_seq;

      ALTER TABLE public.tickets
        ALTER COLUMN ticket_number
        SET DEFAULT (
          'TKT-' || lpad(nextval('public.tickets_ticket_number_seq')::text, 4, '0')
        );
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE public.tickets
        ALTER COLUMN ticket_number
        DROP DEFAULT;

      DROP SEQUENCE IF EXISTS public.tickets_ticket_number_seq;
    `);
  },
};

