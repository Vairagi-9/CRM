module.exports = {
    useTransaction: false,
  
    up: async ({ context: queryInterface }) => {
      await queryInterface.sequelize.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1
            FROM pg_enum
            WHERE enumlabel = 'week'
              AND enumtypid = 'report_period_type'::regtype
          ) THEN
            ALTER TYPE report_period_type ADD VALUE 'week';
          END IF;
        END$$;
      `);
  
      await queryInterface.sequelize.query(`
  
        ALTER TABLE report_targets
        ADD COLUMN IF NOT EXISTS assigned_to_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
        ADD COLUMN IF NOT EXISTS assigned_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
        ADD COLUMN IF NOT EXISTS week_number INTEGER;
  
        ALTER TABLE invoices
        ADD COLUMN IF NOT EXISTS sales_person_id UUID REFERENCES users(id) ON DELETE SET NULL;
  
        ALTER TABLE report_targets
        DROP CONSTRAINT IF EXISTS chk_report_targets_quarter_number,
        DROP CONSTRAINT IF EXISTS chk_report_targets_month_number,
        DROP CONSTRAINT IF EXISTS chk_report_targets_month_name,
        DROP CONSTRAINT IF EXISTS chk_report_targets_parent,
        DROP CONSTRAINT IF EXISTS chk_report_targets_week_number;
  
        ALTER TABLE report_targets
        ADD CONSTRAINT chk_report_targets_quarter_number
          CHECK (
            (period_type IN ('year', 'week') AND quarter_number IS NULL) OR
            (period_type IN ('quarter', 'month') AND quarter_number BETWEEN 1 AND 4)
          ),
        ADD CONSTRAINT chk_report_targets_month_number
          CHECK (
            (period_type IN ('year', 'quarter', 'week') AND month_number IS NULL) OR
            (period_type = 'month' AND month_number BETWEEN 1 AND 12)
          ),
        ADD CONSTRAINT chk_report_targets_month_name
          CHECK (
            (period_type = 'month' AND month_name IS NOT NULL) OR
            (period_type IN ('year', 'quarter', 'week') AND month_name IS NULL)
          ),
        ADD CONSTRAINT chk_report_targets_parent
          CHECK (
            (period_type = 'year' AND parent_id IS NULL) OR
            (period_type IN ('quarter', 'month') AND parent_id IS NOT NULL) OR
            (period_type = 'week')
          ),
        ADD CONSTRAINT chk_report_targets_week_number
          CHECK (
            (period_type = 'week' AND week_number BETWEEN 1 AND 53) OR
            (period_type != 'week' AND week_number IS NULL)
          );
  
        DROP INDEX IF EXISTS uq_report_targets_period;
  
        CREATE UNIQUE INDEX uq_report_targets_period
        ON report_targets (
          report_name,
          report_year,
          period_type,
          COALESCE(quarter_number, 0),
          COALESCE(month_number, 0),
          COALESCE(week_number, 0),
          COALESCE(assigned_to_user_id, '00000000-0000-0000-0000-000000000000'::UUID)
        );
  
        CREATE INDEX IF NOT EXISTS idx_report_targets_assigned_to
          ON report_targets(assigned_to_user_id);
  
        CREATE INDEX IF NOT EXISTS idx_report_targets_assigned_by
          ON report_targets(assigned_by_user_id);
  
        CREATE INDEX IF NOT EXISTS idx_report_targets_week_number
          ON report_targets(week_number);
  
        CREATE INDEX IF NOT EXISTS idx_invoices_sales_person
          ON invoices(sales_person_id);
  
      `);
    },
  
    down: async ({ context: queryInterface }) => {
      await queryInterface.sequelize.query(`
  
        DELETE FROM report_targets
        WHERE period_type = 'week';
  
        DROP INDEX IF EXISTS idx_invoices_sales_person;
        DROP INDEX IF EXISTS idx_report_targets_week_number;
        DROP INDEX IF EXISTS idx_report_targets_assigned_by;
        DROP INDEX IF EXISTS idx_report_targets_assigned_to;
  
        DROP INDEX IF EXISTS uq_report_targets_period;
  
        CREATE UNIQUE INDEX uq_report_targets_period
        ON report_targets (
          report_name,
          report_year,
          period_type,
          COALESCE(quarter_number, 0),
          COALESCE(month_number, 0)
        );
  
        ALTER TABLE invoices
        DROP COLUMN IF EXISTS sales_person_id;
  
        ALTER TABLE report_targets
        DROP CONSTRAINT IF EXISTS chk_report_targets_week_number,
        DROP CONSTRAINT IF EXISTS chk_report_targets_quarter_number,
        DROP CONSTRAINT IF EXISTS chk_report_targets_month_number,
        DROP CONSTRAINT IF EXISTS chk_report_targets_month_name,
        DROP CONSTRAINT IF EXISTS chk_report_targets_parent;
  
        ALTER TABLE report_targets
        ADD CONSTRAINT chk_report_targets_quarter_number
          CHECK (
            (period_type = 'year' AND quarter_number IS NULL) OR
            (period_type IN ('quarter', 'month') AND quarter_number BETWEEN 1 AND 4)
          ),
        ADD CONSTRAINT chk_report_targets_month_number
          CHECK (
            (period_type IN ('year', 'quarter') AND month_number IS NULL) OR
            (period_type = 'month' AND month_number BETWEEN 1 AND 12)
          ),
        ADD CONSTRAINT chk_report_targets_month_name
          CHECK (
            (period_type = 'month' AND month_name IS NOT NULL) OR
            (period_type IN ('year', 'quarter') AND month_name IS NULL)
          ),
        ADD CONSTRAINT chk_report_targets_parent
          CHECK (
            (period_type = 'year' AND parent_id IS NULL) OR
            (period_type IN ('quarter', 'month') AND parent_id IS NOT NULL)
          );
  
        ALTER TABLE report_targets
        DROP COLUMN IF EXISTS week_number,
        DROP COLUMN IF EXISTS assigned_by_user_id,
        DROP COLUMN IF EXISTS assigned_to_user_id;
  
      `);
    },
  };
  