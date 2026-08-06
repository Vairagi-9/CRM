module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE report_targets
      DROP CONSTRAINT IF EXISTS chk_report_targets_parent;

      ALTER TABLE report_targets
      ADD CONSTRAINT chk_report_targets_parent
        CHECK (
          (period_type = 'year' AND parent_id IS NULL) OR
          (assigned_to_user_id IS NOT NULL AND parent_id IS NULL) OR
          (period_type IN ('quarter', 'month', 'week') AND parent_id IS NOT NULL)
        );

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE report_targets
      DROP CONSTRAINT IF EXISTS chk_report_targets_parent;

      ALTER TABLE report_targets
      ADD CONSTRAINT chk_report_targets_parent
        CHECK (
          (period_type = 'year' AND parent_id IS NULL) OR
          (period_type IN ('quarter', 'month', 'week') AND parent_id IS NOT NULL)
        );

    `);
  },
};
