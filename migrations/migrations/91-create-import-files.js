module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS import_files (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
        name VARCHAR(255) NOT NULL,
        created_by UUID NOT NULL REFERENCES users(id),
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_import_files_created_by
        ON import_files(created_by);

      CREATE INDEX IF NOT EXISTS idx_import_files_created_at
        ON import_files(created_at DESC);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP INDEX IF EXISTS idx_import_files_created_at;
      DROP INDEX IF EXISTS idx_import_files_created_by;
      DROP TABLE IF EXISTS import_files;
    `);
  },
};
