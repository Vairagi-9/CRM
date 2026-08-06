module.exports = {
    up: async ({ context: queryInterface }) => {
        await queryInterface.sequelize.query(`
      -- ============================================
      -- REQUIRED EXTENSIONS
      -- ============================================
      CREATE EXTENSION IF NOT EXISTS "pg_uuidv7";
      CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
      CREATE EXTENSION IF NOT EXISTS pg_stat_statements;

      -- UUID v7 with v4 fallback
      CREATE OR REPLACE FUNCTION generate_uuid_v7()
      RETURNS UUID AS $$
      BEGIN
        RETURN uuid_generate_v7();
      EXCEPTION WHEN OTHERS THEN
        RETURN uuid_generate_v4();
      END;
      $$ LANGUAGE plpgsql;

      -- Generic updated_at trigger
      CREATE OR REPLACE FUNCTION update_updated_at_column()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);
    },

    down: async ({ context: queryInterface }) => {
        await queryInterface.sequelize.query(`
      DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;
      DROP FUNCTION IF EXISTS generate_uuid_v7();
      DROP EXTENSION IF EXISTS pg_stat_statements;
      DROP EXTENSION IF EXISTS "uuid-ossp";
      DROP EXTENSION IF EXISTS "pg_uuidv7";
    `);
    }
};
