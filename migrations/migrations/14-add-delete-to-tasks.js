module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE tasks
      ADD COLUMN deleted_at TIMESTAMPTZ,
      ADD COLUMN deleted_by UUID REFERENCES users(id) ON DELETE SET NULL;

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE tasks
      DROP COLUMN IF EXISTS deleted_at,
      DROP COLUMN IF EXISTS deleted_by;

    `);
  }
};