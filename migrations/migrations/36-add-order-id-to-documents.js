module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE documents
      ADD COLUMN IF NOT EXISTS order_id UUID REFERENCES orders(id) ON DELETE SET NULL;

      CREATE INDEX IF NOT EXISTS idx_documents_order_id ON documents(order_id);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP INDEX IF EXISTS idx_documents_order_id;
      ALTER TABLE documents DROP COLUMN IF EXISTS order_id;
    `);
  }
};