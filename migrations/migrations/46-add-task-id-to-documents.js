module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE documents
      ADD COLUMN IF NOT EXISTS task_id UUID REFERENCES tasks(id) ON DELETE SET NULL;

      CREATE INDEX IF NOT EXISTS idx_documents_task_id ON documents(task_id);

      UPDATE documents AS d
      SET task_id = t.id
      FROM tasks AS t
      WHERE d.task_id IS NULL
        AND d.id::text = ANY(COALESCE(t.files, ARRAY[]::text[]));
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DROP INDEX IF EXISTS idx_documents_task_id;
      ALTER TABLE documents DROP COLUMN IF EXISTS task_id;
    `);
  }
};
