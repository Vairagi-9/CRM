module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM pg_type
          WHERE typname = 'order_status'
        ) THEN
          CREATE TYPE order_status AS ENUM (
            'created',
            'purchase_indent',
            'production',
            'testing',
            'inspection',
            'dispatch',
            'client_received'
          );
        END IF;
      END
      $$;

      -- =================================
      -- ORDERS DISPATCH TRACKING + STATUS
      -- =================================
      ALTER TABLE orders
        ADD COLUMN IF NOT EXISTS so_code VARCHAR(100),
        ADD COLUMN IF NOT EXISTS docket_number VARCHAR(100),
        ADD COLUMN IF NOT EXISTS expected_dispatch_date DATE,
        ADD COLUMN IF NOT EXISTS actual_dispatch_date DATE,
        ADD COLUMN IF NOT EXISTS status order_status NOT NULL DEFAULT 'created';

      -- Backfill status for older rows
      UPDATE orders
      SET status = 'created'
      WHERE status IS NULL;

      -- Useful indexes for sidebar list, dispatch tracking, and operational lookup
      CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
      CREATE INDEX IF NOT EXISTS idx_orders_expected_dispatch_date ON orders(expected_dispatch_date);
      CREATE INDEX IF NOT EXISTS idx_orders_actual_dispatch_date ON orders(actual_dispatch_date);
      CREATE INDEX IF NOT EXISTS idx_orders_so_code ON orders(so_code);
      CREATE INDEX IF NOT EXISTS idx_orders_docket_number ON orders(docket_number);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP INDEX IF EXISTS idx_orders_docket_number;
      DROP INDEX IF EXISTS idx_orders_so_code;
      DROP INDEX IF EXISTS idx_orders_actual_dispatch_date;
      DROP INDEX IF EXISTS idx_orders_expected_dispatch_date;
      DROP INDEX IF EXISTS idx_orders_status;

      ALTER TABLE orders
        DROP COLUMN IF EXISTS status,
        DROP COLUMN IF EXISTS actual_dispatch_date,
        DROP COLUMN IF EXISTS expected_dispatch_date,
        DROP COLUMN IF EXISTS docket_number,
        DROP COLUMN IF EXISTS so_code;

      DROP TYPE IF EXISTS order_status;
    `);
  }
};
