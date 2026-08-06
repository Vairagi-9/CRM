module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE companies
      ADD COLUMN is_deleted BOOLEAN DEFAULT FALSE,
      ADD COLUMN deleted_at TIMESTAMPTZ,
      ADD COLUMN deleted_by UUID REFERENCES users(id) ON DELETE SET NULL;

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE companies
      DROP COLUMN IF EXISTS is_deleted,
      DROP COLUMN IF EXISTS deleted_at,
      DROP COLUMN IF EXISTS deleted_by;

    `);
  }
};