module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- =================================
      -- REMOVE OLD COLUMNS
      -- =================================
      ALTER TABLE expenses
      DROP COLUMN IF EXISTS title,
      DROP COLUMN IF EXISTS description,
      DROP COLUMN IF EXISTS total_amount,
      DROP COLUMN IF EXISTS total_approved_amount;


      -- =================================
      -- ADD NEW COLUMNS
      -- =================================
      ALTER TABLE expenses
      ADD COLUMN IF NOT EXISTS so_code VARCHAR(100),
      ADD COLUMN IF NOT EXISTS visit_purpose TEXT,
      ADD COLUMN IF NOT EXISTS locations TEXT[],
      ADD COLUMN IF NOT EXISTS visit_duration JSONB,

      ADD COLUMN IF NOT EXISTS amount_claimed NUMERIC(12,2) DEFAULT 0 CHECK (amount_claimed >= 0),
      ADD COLUMN IF NOT EXISTS amount_passed NUMERIC(12,2) DEFAULT 0 CHECK (amount_passed >= 0);

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- =================================
      -- REMOVE NEW COLUMNS
      -- =================================
      ALTER TABLE expenses
      DROP COLUMN IF EXISTS so_code,
      DROP COLUMN IF EXISTS visit_purpose,
      DROP COLUMN IF EXISTS locations,
      DROP COLUMN IF EXISTS visit_duration,
      DROP COLUMN IF EXISTS amount_claimed,
      DROP COLUMN IF EXISTS amount_passed;

      -- =================================
      -- RESTORE OLD COLUMNS
      -- =================================
      ALTER TABLE expenses
      ADD COLUMN title VARCHAR(255),
      ADD COLUMN description TEXT,
      ADD COLUMN total_amount NUMERIC(12,2) DEFAULT 0,
      ADD COLUMN total_approved_amount NUMERIC(12,2) DEFAULT 0;

    `);
  }
};