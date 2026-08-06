module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      -- =================================
      -- ORDER ITEMS CUSTOM FIELDS
      -- =================================
      ALTER TABLE order_items
        ADD COLUMN IF NOT EXISTS custom_item_name VARCHAR(255);
        
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE order_items
        
        DROP COLUMN IF EXISTS custom_item_name;
    `);
  }
};