module.exports = {

  up: async ({ context: queryInterface }) => {

    await queryInterface.sequelize.query(`
 
      ALTER TABLE projects

      ALTER COLUMN ac_capacity TYPE VARCHAR(50) USING ac_capacity::text,

      ALTER COLUMN dc_capacity TYPE VARCHAR(50) USING dc_capacity::text;
 
    `);

  },
 
  down: async ({ context: queryInterface }) => {

    await queryInterface.sequelize.query(`
 
      ALTER TABLE projects

      ALTER COLUMN ac_capacity TYPE NUMERIC(12,2) USING NULLIF(trim(ac_capacity), '')::numeric,

      ALTER COLUMN dc_capacity TYPE NUMERIC(12,2) USING NULLIF(trim(dc_capacity), '')::numeric;
 
    `);

  }

};

 