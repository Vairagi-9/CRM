module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DO $$
      DECLARE
        constraint_name TEXT;
      BEGIN
        SELECT con.conname
        INTO constraint_name
        FROM pg_constraint con
        JOIN pg_class rel
          ON rel.oid = con.conrelid
        JOIN pg_namespace nsp
          ON nsp.oid = rel.relnamespace
        WHERE rel.relname = 'inventory'
          AND con.contype = 'c'
          AND pg_get_constraintdef(con.oid) ILIKE '%stock >= 0%'
        LIMIT 1;

        IF constraint_name IS NOT NULL THEN
          EXECUTE format('ALTER TABLE inventory DROP CONSTRAINT %I', constraint_name);
        END IF;
      END $$;
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE inventory
      DROP CONSTRAINT IF EXISTS inventory_stock_nonnegative_check;

      ALTER TABLE inventory
      ADD CONSTRAINT inventory_stock_nonnegative_check CHECK (stock >= 0);
    `);
  }
};
