module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE expenses
      ADD COLUMN IF NOT EXISTS phone_number VARCHAR(20);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE expenses
      DROP COLUMN IF EXISTS phone_number;
    `);
  },
};

