module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DO $$
      DECLARE
        constraint_name text;
      BEGIN
        SELECT conname INTO constraint_name
        FROM pg_constraint c
        JOIN pg_class t ON c.conrelid = t.oid
        WHERE t.relname = 'order_items'
          AND c.contype = 'c'
          AND pg_get_constraintdef(c.oid) ILIKE '%quantity%> 0%';

        IF constraint_name IS NOT NULL THEN
          EXECUTE format('ALTER TABLE order_items DROP CONSTRAINT %I', constraint_name);
        END IF;
      END$$;

      ALTER TABLE order_items
      ALTER COLUMN quantity TYPE DECIMAL(12,2) USING quantity::DECIMAL,
      ALTER COLUMN quantity SET DEFAULT 0;

      ALTER TABLE order_items
      ADD CONSTRAINT chk_order_items_quantity_positive CHECK (quantity > 0);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE order_items
      DROP CONSTRAINT IF EXISTS chk_order_items_quantity_positive;

      ALTER TABLE order_items
      ALTER COLUMN quantity TYPE INTEGER USING quantity::INTEGER,
      ALTER COLUMN quantity DROP DEFAULT;

      ALTER TABLE order_items
      ADD CONSTRAINT chk_order_items_quantity_positive CHECK (quantity > 0);
    `);
  }
};
