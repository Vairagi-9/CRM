module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS project_types (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
        name VARCHAR(255) NOT NULL,
        parent_id UUID REFERENCES project_types(id) ON DELETE CASCADE
      );

      CREATE UNIQUE INDEX IF NOT EXISTS uq_project_types_root_name
        ON project_types (name)
        WHERE parent_id IS NULL;

      CREATE UNIQUE INDEX IF NOT EXISTS uq_project_types_child_name
        ON project_types (parent_id, name)
        WHERE parent_id IS NOT NULL;

      CREATE INDEX IF NOT EXISTS idx_project_types_parent_id
        ON project_types (parent_id);

      ALTER TABLE projects
        ADD COLUMN IF NOT EXISTS project_type_id UUID REFERENCES project_types(id) ON DELETE SET NULL,
        ADD COLUMN IF NOT EXISTS project_subtype_id UUID REFERENCES project_types(id) ON DELETE SET NULL;

      CREATE INDEX IF NOT EXISTS idx_projects_project_type_id
        ON projects (project_type_id);
      CREATE INDEX IF NOT EXISTS idx_projects_project_subtype_id
        ON projects (project_subtype_id);

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE projects
        DROP COLUMN IF EXISTS project_subtype_id,
        DROP COLUMN IF EXISTS project_type_id;

      DROP INDEX IF EXISTS idx_projects_project_subtype_id;
      DROP INDEX IF EXISTS idx_projects_project_type_id;
      DROP INDEX IF EXISTS idx_project_types_parent_id;
      DROP INDEX IF EXISTS uq_project_types_child_name;
      DROP INDEX IF EXISTS uq_project_types_root_name;

      DROP TABLE IF EXISTS project_types;
    `);
  },
};
