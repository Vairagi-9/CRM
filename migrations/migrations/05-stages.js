module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS stages (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
        name VARCHAR(150) NOT NULL,
        order_number INTEGER NOT NULL,
        is_active BOOLEAN DEFAULT TRUE
      );
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS stages CASCADE;`);
  },
};
