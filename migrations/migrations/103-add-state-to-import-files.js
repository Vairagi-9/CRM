module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE import_files
        ADD COLUMN IF NOT EXISTS state VARCHAR(100);

      CREATE INDEX IF NOT EXISTS idx_import_files_state
        ON import_files(state);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP INDEX IF EXISTS idx_import_files_state;
      ALTER TABLE import_files DROP COLUMN IF EXISTS state;
    `);
  },
};

