module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE inventory
      DROP CONSTRAINT IF EXISTS inventory_stock_check;

      ALTER TABLE inventory
      DROP CONSTRAINT IF EXISTS inventory_stock_nonnegative_check;

      DO $$
      DECLARE
        constraint_name TEXT;
      BEGIN
        FOR constraint_name IN
          SELECT con.conname
          FROM pg_constraint con
          JOIN pg_class rel
            ON rel.oid = con.conrelid
          WHERE rel.relname = 'inventory'
            AND con.contype = 'c'
            AND (
              pg_get_constraintdef(con.oid) ILIKE '%stock >= 0%'
              OR pg_get_constraintdef(con.oid) ILIKE '%stock > 0%'
            )
        LOOP
          EXECUTE format('ALTER TABLE inventory DROP CONSTRAINT IF EXISTS %I', constraint_name);
        END LOOP;
      END $$;
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE inventory
      DROP CONSTRAINT IF EXISTS inventory_stock_check;

      ALTER TABLE inventory
      DROP CONSTRAINT IF EXISTS inventory_stock_nonnegative_check;

      ALTER TABLE inventory
      ADD CONSTRAINT inventory_stock_check CHECK (stock >= 0);
    `);
  }
};
