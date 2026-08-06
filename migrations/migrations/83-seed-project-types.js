module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      -- Root types first
      INSERT INTO project_types (name, parent_id)
        VALUES ('Captive', NULL), ('PM Kusum', NULL)
        ON CONFLICT DO NOTHING;

      -- Subtypes of Captive
      INSERT INTO project_types (name, parent_id)
        SELECT 'Rooftop', id FROM project_types WHERE name = 'Captive' AND parent_id IS NULL
        ON CONFLICT DO NOTHING;

      INSERT INTO project_types (name, parent_id)
        SELECT 'Ground Mounted', id FROM project_types WHERE name = 'Captive' AND parent_id IS NULL
        ON CONFLICT DO NOTHING;

      -- Subtypes of PM Kusum
      INSERT INTO project_types (name, parent_id)
        SELECT 'Component A', id FROM project_types WHERE name = 'PM Kusum' AND parent_id IS NULL
        ON CONFLICT DO NOTHING;

      INSERT INTO project_types (name, parent_id)
        SELECT 'Component B', id FROM project_types WHERE name = 'PM Kusum' AND parent_id IS NULL
        ON CONFLICT DO NOTHING;

      INSERT INTO project_types (name, parent_id)
        SELECT 'Component C', id FROM project_types WHERE name = 'PM Kusum' AND parent_id IS NULL
        ON CONFLICT DO NOTHING;
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DELETE FROM project_types
      WHERE name IN ('Rooftop', 'Ground Mounted', 'Component A', 'Component B', 'Component C')
        AND parent_id IS NOT NULL;

      DELETE FROM project_types
      WHERE name IN ('Captive', 'PM Kusum')
        AND parent_id IS NULL;
    `);
  },
};
