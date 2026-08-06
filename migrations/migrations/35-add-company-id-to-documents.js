module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE documents
      ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id) ON DELETE SET NULL;

      CREATE INDEX IF NOT EXISTS idx_documents_company_id ON documents(company_id);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP INDEX IF EXISTS idx_documents_company_id;
      ALTER TABLE documents DROP COLUMN IF EXISTS company_id;
    `);
  }
};
