module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- =================================
      -- REPORT PERIOD TYPE ENUM
      -- =================================
      CREATE TYPE report_period_type AS ENUM (
        'year',
        'quarter',
        'month'
      );


      -- =================================
      -- REPORT TARGETS TABLE
      -- =================================
      CREATE TABLE IF NOT EXISTS report_targets (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),

        report_name VARCHAR(255) NOT NULL,
        report_year VARCHAR(20) NOT NULL,
        period_type report_period_type NOT NULL,

        quarter_number INTEGER,
        month_number INTEGER,
        month_name VARCHAR(20),

        start_date DATE NOT NULL,
        end_date DATE NOT NULL,

        target_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (target_amount >= 0),

        parent_id UUID REFERENCES report_targets(id) ON DELETE CASCADE,
        is_active BOOLEAN DEFAULT TRUE,

        created_by UUID REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ,

        CONSTRAINT chk_report_targets_date_range
          CHECK (end_date >= start_date),

        CONSTRAINT chk_report_targets_quarter_number
          CHECK (
            (period_type = 'year' AND quarter_number IS NULL) OR
            (period_type IN ('quarter', 'month') AND quarter_number BETWEEN 1 AND 4)
          ),

        CONSTRAINT chk_report_targets_month_number
          CHECK (
            (period_type IN ('year', 'quarter') AND month_number IS NULL) OR
            (period_type = 'month' AND month_number BETWEEN 1 AND 12)
          ),

        CONSTRAINT chk_report_targets_month_name
          CHECK (
            (period_type = 'month' AND month_name IS NOT NULL) OR
            (period_type IN ('year', 'quarter') AND month_name IS NULL)
          ),

        CONSTRAINT chk_report_targets_parent
          CHECK (
            (period_type = 'year' AND parent_id IS NULL) OR
            (period_type IN ('quarter', 'month') AND parent_id IS NOT NULL)
          )
      );


      -- =================================
      -- UNIQUE CONSTRAINT
      -- one period row per report/year combo
      -- =================================
      CREATE UNIQUE INDEX uq_report_targets_period
      ON report_targets (
        report_name,
        report_year,
        period_type,
        COALESCE(quarter_number, 0),
        COALESCE(month_number, 0)
      );


      -- =================================
      -- INDEXES
      -- =================================
      CREATE INDEX idx_report_targets_year ON report_targets(report_year);
      CREATE INDEX idx_report_targets_period_type ON report_targets(period_type);
      CREATE INDEX idx_report_targets_parent_id ON report_targets(parent_id);
      CREATE INDEX idx_report_targets_created_by ON report_targets(created_by);
      CREATE INDEX idx_report_targets_active ON report_targets(is_active);

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      DROP TABLE IF EXISTS report_targets CASCADE;
      DROP TYPE IF EXISTS report_period_type;

    `);
  },
};
