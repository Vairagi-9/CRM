module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE report_targets
      ADD COLUMN IF NOT EXISTS weekly_summary_sent_date_assignee DATE,
      ADD COLUMN IF NOT EXISTS weekly_summary_sent_date_manager DATE;

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE report_targets
      DROP COLUMN IF EXISTS weekly_summary_sent_date_manager,
      DROP COLUMN IF EXISTS weekly_summary_sent_date_assignee;

    `);
  },
};
