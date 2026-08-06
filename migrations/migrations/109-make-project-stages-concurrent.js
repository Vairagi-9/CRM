module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE projects 
        ADD COLUMN IF NOT EXISTS stage_ids JSONB DEFAULT '[]'::jsonb;

      -- Populate the new column from the existing stage_id field
      UPDATE projects 
        SET stage_ids = jsonb_build_array(
          jsonb_build_object('stage_id', stage_id, 'is_active', true)
        )
        WHERE stage_id IS NOT NULL;
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      UPDATE projects 
        SET stage_id = (stage_ids->0->>'stage_id')::uuid 
        WHERE stage_ids IS NOT NULL AND jsonb_array_length(stage_ids) > 0;

      ALTER TABLE projects 
        DROP COLUMN IF EXISTS stage_ids;
    `);
  },
};
