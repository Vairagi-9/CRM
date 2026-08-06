module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE orders
      ADD COLUMN IF NOT EXISTS sales_person_id UUID;
    `);

    await queryInterface.sequelize.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM pg_constraint
          WHERE conname = 'orders_sales_person_id_fkey'
        ) THEN
          ALTER TABLE orders
          ADD CONSTRAINT orders_sales_person_id_fkey
          FOREIGN KEY (sales_person_id) REFERENCES users(id) ON DELETE SET NULL;
        END IF;
      END $$;
    `);

    await queryInterface.sequelize.query(`
      CREATE INDEX IF NOT EXISTS idx_orders_sales_person_id
      ON orders(sales_person_id);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP INDEX IF EXISTS idx_orders_sales_person_id;
    `);

    await queryInterface.sequelize.query(`
      ALTER TABLE orders
      DROP CONSTRAINT IF EXISTS orders_sales_person_id_fkey;
    `);

    await queryInterface.sequelize.query(`
      ALTER TABLE orders
      DROP COLUMN IF EXISTS sales_person_id;
    `);
  },
};
