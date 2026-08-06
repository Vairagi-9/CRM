module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- =================================
      -- EXPENSE ITEMS TABLE
      -- =================================
      CREATE TABLE IF NOT EXISTS expense_items (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
        expense_id UUID NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
        project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        expense_date DATE NOT NULL,
        amount NUMERIC(12,2) NOT NULL,
        approved_amount NUMERIC(12,2) DEFAULT 0,
        receipt_url TEXT,
        category VARCHAR(100),
        status expense_item_status DEFAULT 'pending',
        approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
        approved_at TIMESTAMPTZ,
        rejection_reason TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );


      -- =================================
      -- INDEXES
      -- =================================
      CREATE INDEX IF NOT EXISTS idx_expense_items_expense_id ON expense_items(expense_id);
      CREATE INDEX IF NOT EXISTS idx_expense_items_project_id ON expense_items(project_id);
      CREATE INDEX IF NOT EXISTS idx_expense_items_date ON expense_items(expense_date);
      CREATE INDEX IF NOT EXISTS idx_expense_items_status ON expense_items(status);


      -- =================================
      -- TRIGGER
      -- =================================
      DROP TRIGGER IF EXISTS trg_expense_items_updated_at ON expense_items;
      CREATE TRIGGER trg_expense_items_updated_at
      BEFORE UPDATE ON expense_items
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP TRIGGER IF EXISTS trg_expense_items_updated_at ON expense_items;
      DROP TABLE IF EXISTS expense_items CASCADE;
    `);
  },
};
