module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- =================================
      -- ADD LOCATION FIELDS TO PROJECTS
      -- =================================
      ALTER TABLE projects
      ADD COLUMN state VARCHAR(100),
      ADD COLUMN city VARCHAR(100);

      -- Optional indexes (useful for filtering/search)
      CREATE INDEX idx_projects_state ON projects(state);
      CREATE INDEX idx_projects_city ON projects(city);

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE projects
      DROP COLUMN IF EXISTS state,
      DROP COLUMN IF EXISTS city;

    `);
  }
};