module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- =================================
      -- ORDER ITEMS TABLE
      -- =================================
      CREATE TABLE IF NOT EXISTS order_items (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
        order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
        inventory_id UUID REFERENCES inventory(id) ON DELETE SET NULL,
        quantity INTEGER NOT NULL CHECK (quantity > 0),
        unit_price NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
        total_price NUMERIC(14,2) NOT NULL CHECK (total_price >= 0),
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );


      -- =================================
      -- INDEXES
      -- =================================
      CREATE INDEX idx_order_items_order_id ON order_items(order_id);
      CREATE INDEX idx_order_items_id ON order_items(id);

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP TABLE IF EXISTS order_items CASCADE;
    `);
  }
};