module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- =================================
      -- ORDERS TABLE
      -- =================================
      CREATE TABLE IF NOT EXISTS orders (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
        company_id UUID REFERENCES companies(id) ON DELETE SET NULL,
        project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
        po_number VARCHAR(100) UNIQUE,
        files TEXT[],
        order_date DATE,
        total_order_amount NUMERIC(14,2) DEFAULT 0,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        created_by UUID REFERENCES users(id) ON DELETE SET NULL,
        updated_at TIMESTAMPTZ,
        updated_by UUID REFERENCES users(id) ON DELETE SET NULL
      );


      -- =================================
      -- INDEXES
      -- =================================
      CREATE INDEX idx_orders_company_id ON orders(company_id);
      CREATE INDEX idx_orders_project_id ON orders(project_id);
      CREATE INDEX idx_orders_id ON orders(id);

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP TABLE IF EXISTS orders CASCADE;
    `);
  }
};