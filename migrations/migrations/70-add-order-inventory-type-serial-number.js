module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      -- Add inventory_type_id to orders
      ALTER TABLE orders
      ADD COLUMN IF NOT EXISTS inventory_type_id UUID REFERENCES inventory_types(id) ON DELETE SET NULL;

      -- Add serial_number to order_items
      ALTER TABLE order_items
      ADD COLUMN IF NOT EXISTS serial_number VARCHAR(255);

      CREATE INDEX IF NOT EXISTS idx_orders_inventory_type_id ON orders(inventory_type_id);
      CREATE INDEX IF NOT EXISTS idx_order_items_serial_number ON order_items(serial_number);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP INDEX IF EXISTS idx_orders_inventory_type_id;
      DROP INDEX IF EXISTS idx_order_items_serial_number;

      ALTER TABLE orders
      DROP COLUMN IF EXISTS inventory_type_id;

      ALTER TABLE order_items
      DROP COLUMN IF EXISTS serial_number;
    `);
  }
};
