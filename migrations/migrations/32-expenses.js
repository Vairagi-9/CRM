module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- =================================
      -- EXPENSE ENUMS
      -- =================================
      DO $$ BEGIN
        CREATE TYPE expense_status AS ENUM (
          'draft',
          'submitted',
          'partially_approved',
          'approved',
          'rejected'
        );
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;

      DO $$ BEGIN
        CREATE TYPE expense_item_status AS ENUM (
          'pending',
          'approved',
          'rejected'
        );
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;


      -- =================================
      -- EXPENSES TABLE
      -- =================================
      CREATE TABLE IF NOT EXISTS expenses (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
        title VARCHAR(255) NOT NULL,
        description TEXT,
        project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
        total_amount NUMERIC(12,2) DEFAULT 0,
        total_approved_amount NUMERIC(12,2) DEFAULT 0,
        status expense_status NOT NULL DEFAULT 'draft',
        submitted_at TIMESTAMPTZ,
        approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
        approved_at TIMESTAMPTZ,
        rejection_reason TEXT,
        created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
        updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );


      -- =================================
      -- INDEXES
      -- =================================
      CREATE INDEX IF NOT EXISTS idx_expenses_project_id ON expenses(project_id);
      CREATE INDEX IF NOT EXISTS idx_expenses_status ON expenses(status);
      CREATE INDEX IF NOT EXISTS idx_expenses_created_by ON expenses(created_by);


      -- =================================
      -- UPDATED_AT TRIGGER FUNCTION
      -- =================================
      CREATE OR REPLACE FUNCTION update_updated_at_column()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;


      -- =================================
      -- TRIGGER
      -- =================================
      DROP TRIGGER IF EXISTS trg_expenses_updated_at ON expenses;
      CREATE TRIGGER trg_expenses_updated_at
      BEFORE UPDATE ON expenses
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP TRIGGER IF EXISTS trg_expenses_updated_at ON expenses;
      DROP TABLE IF EXISTS expenses CASCADE;
      DROP TYPE IF EXISTS expense_item_status;
      DROP TYPE IF EXISTS expense_status;
    `);
  },
};
