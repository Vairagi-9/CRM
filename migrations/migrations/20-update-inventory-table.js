module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE inventory
      ADD COLUMN price NUMERIC(12,2) DEFAULT 0,
      ADD COLUMN created_by UUID REFERENCES users(id) ON DELETE SET NULL,
      ADD COLUMN updated_by UUID REFERENCES users(id) ON DELETE SET NULL;

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE inventory
      DROP COLUMN IF EXISTS price,
      DROP COLUMN IF EXISTS created_by,
      DROP COLUMN IF EXISTS updated_by;

    `);
  }
};