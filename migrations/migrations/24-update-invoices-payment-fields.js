module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- ================================
      -- ADD PAYMENT FIELDS
      -- ================================
      ALTER TABLE invoices
      ADD COLUMN paid_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
      ADD COLUMN due_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (due_amount >= 0);

    `);

    // Update existing data (important)
    await queryInterface.sequelize.query(`

      UPDATE invoices
      SET due_amount = total_amount - paid_amount;

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE invoices
      DROP COLUMN IF EXISTS paid_amount,
      DROP COLUMN IF EXISTS due_amount;

    `);
  }
};