module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      -- =================================
      -- ORDERS TAX BREAKDOWN
      -- =================================
      ALTER TABLE orders
        ADD COLUMN IF NOT EXISTS subtotal_amount NUMERIC(14,2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS cgst_percent NUMERIC(5,2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS sgst_percent NUMERIC(5,2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS cgst_amount NUMERIC(14,2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS sgst_amount NUMERIC(14,2) DEFAULT 0;

      -- Backfill subtotal from current total for old records
      UPDATE orders
      SET subtotal_amount = COALESCE(total_order_amount, 0)
      WHERE subtotal_amount IS NULL OR subtotal_amount = 0;
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE orders
        DROP COLUMN IF EXISTS sgst_percent,
        DROP COLUMN IF EXISTS cgst_percent,
        DROP COLUMN IF EXISTS sgst_amount,
        DROP COLUMN IF EXISTS cgst_amount,
        DROP COLUMN IF EXISTS subtotal_amount;
    `);
  }
};
