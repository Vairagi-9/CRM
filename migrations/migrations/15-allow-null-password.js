module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE users
      ALTER COLUMN password DROP NOT NULL;
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      UPDATE users
      SET password = ''
      WHERE password IS NULL;

      ALTER TABLE users
      ALTER COLUMN password SET NOT NULL;
    `);
  },
};
