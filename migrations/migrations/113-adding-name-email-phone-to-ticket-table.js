module.exports = {

  up: async ({ context: queryInterface }) => {

    await queryInterface.sequelize.query(`
      ALTER TABLE tickets
      ADD COLUMN ticket_id uuid();
      ADD COLUMN name VARCHAR(255),
      ADD COLUMN email VARCHAR(255),
      ADD COLUMN phone_number VARCHAR(20);
    `);

  },

  down: async ({ context: queryInterface }) => {

    await queryInterface.sequelize.query(`
      ALTER TABLE tickets
      DROP COLUMN IF EXISTS name,
      DROP COLUMN IF EXISTS email,
      DROP COLUMN IF EXISTS phone_number;
    `);

  }

};