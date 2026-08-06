module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- =================================
      -- INVENTORY TABLE
      -- =================================
      CREATE TABLE IF NOT EXISTS inventory (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
        name VARCHAR(255) NOT NULL,
        category VARCHAR(150),
        company_name VARCHAR(255),
        seller_name VARCHAR(255),
        model_number VARCHAR(150),
        image TEXT,
        description TEXT,
        stock INTEGER DEFAULT 0 CHECK (stock >= 0),
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ
      );


      -- =================================
      -- INDEXES
      -- =================================
      CREATE INDEX idx_inventory_name ON inventory(name);
      CREATE INDEX idx_inventory_category ON inventory(category);

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP TABLE IF EXISTS inventory CASCADE;
    `);
  }
};