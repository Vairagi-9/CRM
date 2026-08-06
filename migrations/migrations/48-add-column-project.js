module.exports = {

  up: async ({ context: queryInterface }) => {

    await queryInterface.sequelize.query(`
 
      ALTER TABLE projects

      ADD COLUMN ac_capacity NUMERIC(12,2),

      ADD COLUMN dc_capacity NUMERIC(12,2),

      ADD COLUMN epc VARCHAR(255);
 
    `);

  },
 
  down: async ({ context: queryInterface }) => {

    await queryInterface.sequelize.query(`
 
      ALTER TABLE projects

      DROP COLUMN IF EXISTS ac_capacity,

      DROP COLUMN IF EXISTS dc_capacity,

      DROP COLUMN IF EXISTS epc;
 
    `);

  }

};

 