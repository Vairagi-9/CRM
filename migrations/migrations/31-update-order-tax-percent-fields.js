module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE orders
        ADD COLUMN IF NOT EXISTS cgst_percent NUMERIC(5,2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS sgst_percent NUMERIC(5,2) DEFAULT 0;
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE orders
        DROP COLUMN IF EXISTS sgst_percent,
        DROP COLUMN IF EXISTS cgst_percent;
    `);
  }
};
