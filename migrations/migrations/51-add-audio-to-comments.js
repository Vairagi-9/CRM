module.exports = {

  up: async ({ context: queryInterface }) => {

    await queryInterface.sequelize.query(`

      ALTER TABLE comments

      ADD COLUMN IF NOT EXISTS audio JSONB,

      ALTER COLUMN comment DROP NOT NULL;

    `);

  },

  down: async ({ context: queryInterface }) => {

    await queryInterface.sequelize.query(`

      UPDATE comments
      SET comment = ''
      WHERE comment IS NULL;

      ALTER TABLE comments

      ALTER COLUMN comment SET NOT NULL,

      DROP COLUMN IF EXISTS audio;

    `);

  }

};
