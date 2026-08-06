module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      -- Change actual_start_date and actual_end_date from DATE to TIMESTAMPTZ
      -- to preserve time information when status changes
      ALTER TABLE activities 
        ALTER COLUMN actual_start_date TYPE TIMESTAMPTZ,
        ALTER COLUMN actual_end_date TYPE TIMESTAMPTZ;
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      -- Revert back to DATE type (will lose time information)
      ALTER TABLE activities 
        ALTER COLUMN actual_start_date TYPE DATE,
        ALTER COLUMN actual_end_date TYPE DATE;
    `);
  },
};
