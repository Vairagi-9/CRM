module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- =================================
      -- REMOVE OLD COLUMNS
      -- =================================
      ALTER TABLE expense_items
      DROP COLUMN IF EXISTS title,
      DROP COLUMN IF EXISTS expense_date;


      -- =================================
      -- ADD NEW COLUMNS
      -- =================================
      ALTER TABLE expense_items

      -- Travel
      ADD COLUMN IF NOT EXISTS from_location VARCHAR(150),
      ADD COLUMN IF NOT EXISTS from_date DATE,
      ADD COLUMN IF NOT EXISTS to_location VARCHAR(150),
      ADD COLUMN IF NOT EXISTS to_date DATE,
      ADD COLUMN IF NOT EXISTS distance VARCHAR(100),
      ADD COLUMN IF NOT EXISTS source VARCHAR(50),
      ADD COLUMN IF NOT EXISTS fare NUMERIC(12,2) DEFAULT 0 CHECK (fare >= 0),

      -- General
      ADD COLUMN IF NOT EXISTS date DATE,
      ADD COLUMN IF NOT EXISTS location VARCHAR(50),
      ADD COLUMN IF NOT EXISTS remark TEXT,

      -- People
      ADD COLUMN IF NOT EXISTS no_of_person INTEGER CHECK (no_of_person >= 0),
      ADD COLUMN IF NOT EXISTS person_names TEXT[],

      -- Food
      ADD COLUMN IF NOT EXISTS snacks TEXT[],
      ADD COLUMN IF NOT EXISTS meals VARCHAR(50),

      -- Stay
      ADD COLUMN IF NOT EXISTS hotel_name VARCHAR(50),
      ADD COLUMN IF NOT EXISTS checked_in DATE,
      ADD COLUMN IF NOT EXISTS checked_out DATE,
      ADD COLUMN IF NOT EXISTS no_of_days INTEGER CHECK (no_of_days >= 0),

      -- Financial
      ADD COLUMN IF NOT EXISTS total NUMERIC(12,2) DEFAULT 0 CHECK (total >= 0),
      ADD COLUMN IF NOT EXISTS claimed_amount NUMERIC(12,2) DEFAULT 0 CHECK (claimed_amount >= 0);


      -- =================================
      -- INDEXES (OPTIONAL BUT USEFUL)
      -- =================================
      CREATE INDEX IF NOT EXISTS idx_expense_items_date ON expense_items(date);

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- =================================
      -- REMOVE NEW COLUMNS
      -- =================================
      ALTER TABLE expense_items
      DROP COLUMN IF EXISTS from_location,
      DROP COLUMN IF EXISTS from_date,
      DROP COLUMN IF EXISTS to_location,
      DROP COLUMN IF EXISTS to_date,
      DROP COLUMN IF EXISTS distance,
      DROP COLUMN IF EXISTS source,
      DROP COLUMN IF EXISTS fare,
      DROP COLUMN IF EXISTS date,
      DROP COLUMN IF EXISTS location,
      DROP COLUMN IF EXISTS remark,
      DROP COLUMN IF EXISTS no_of_person,
      DROP COLUMN IF EXISTS person_names,
      DROP COLUMN IF EXISTS snacks,
      DROP COLUMN IF EXISTS hotel_name,
      DROP COLUMN IF EXISTS checked_in,
      DROP COLUMN IF EXISTS checked_out,
      DROP COLUMN IF EXISTS no_of_days,
      DROP COLUMN IF EXISTS total,
      DROP COLUMN IF EXISTS claimed_amount;


      -- =================================
      -- RESTORE OLD COLUMNS
      -- =================================
      ALTER TABLE expense_items
      ADD COLUMN title VARCHAR(255),
      ADD COLUMN expense_date DATE;

    `);
  }
};