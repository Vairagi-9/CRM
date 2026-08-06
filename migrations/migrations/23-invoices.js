module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- =================================
      -- INVOICE STATUS ENUM
      -- =================================
      CREATE TYPE invoice_status AS ENUM (
        'generated',
        'partially_paid',
        'paid'
      );


      -- =================================
      -- INVOICES TABLE
      -- =================================
      CREATE TABLE IF NOT EXISTS invoices (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
        company_id UUID REFERENCES companies(id) ON DELETE SET NULL,
        project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
        order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
        pi_number VARCHAR(100) UNIQUE,
        pi_date DATE,
        po_number VARCHAR(100),
        customer_name VARCHAR(255),
        customer_gstin VARCHAR(50),
        customer_address TEXT,
        payment_terms TEXT,
        subtotal_amount NUMERIC(14,2) DEFAULT 0,
        tax_percent NUMERIC(5,2) DEFAULT 0,
        tax_amount NUMERIC(14,2) DEFAULT 0,
        total_amount NUMERIC(14,2) DEFAULT 0,
        advance_percent NUMERIC(5,2) DEFAULT 0,
        advance_amount NUMERIC(14,2) DEFAULT 0,
        items JSONB,
        status invoice_status DEFAULT 'generated',
        created_by UUID REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ
      );


      -- =================================
      -- INDEXES
      -- =================================
      CREATE INDEX idx_invoices_id ON invoices(id);
      CREATE INDEX idx_invoices_status ON invoices(status);

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP TABLE IF EXISTS invoices CASCADE;
      DROP TYPE IF EXISTS invoice_status;
    `);
  }
};