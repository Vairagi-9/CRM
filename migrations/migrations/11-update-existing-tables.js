module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- =================================
      -- TASKS TABLE UPDATE
      -- =================================
      ALTER TABLE tasks
      ADD COLUMN created_by UUID REFERENCES users(id);


      -- =================================
      -- USERS TABLE UPDATE
      -- =================================
      ALTER TABLE users
      ADD COLUMN avatar_url TEXT;


      -- =================================
      -- PROJECTS TABLE UPDATE
      -- =================================
      ALTER TABLE projects
      ADD COLUMN files TEXT[];


      -- =================================
      -- COMPANIES TABLE ADDRESS UPDATE
      -- =================================
      ALTER TABLE companies
      ADD COLUMN address_line_1 TEXT,
      ADD COLUMN address_line_2 TEXT,
      ADD COLUMN city VARCHAR(100),
      ADD COLUMN state VARCHAR(100),
      ADD COLUMN pin_code VARCHAR(20);

      ALTER TABLE companies
      DROP COLUMN IF EXISTS address;


      -- =================================
      -- CONTACTS TABLE ADDRESS UPDATE
      -- =================================
      ALTER TABLE contacts
      ADD COLUMN address_line_1 TEXT,
      ADD COLUMN address_line_2 TEXT,
      ADD COLUMN city VARCHAR(100),
      ADD COLUMN state VARCHAR(100),
      ADD COLUMN pin_code VARCHAR(20);

      ALTER TABLE contacts
      DROP COLUMN IF EXISTS address;

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TABLE tasks DROP COLUMN IF EXISTS created_by;

      ALTER TABLE users DROP COLUMN IF EXISTS avatar_url;

      ALTER TABLE projects DROP COLUMN IF EXISTS files;

      ALTER TABLE companies
      DROP COLUMN IF EXISTS address_line_1,
      DROP COLUMN IF EXISTS address_line_2,
      DROP COLUMN IF EXISTS city,
      DROP COLUMN IF EXISTS state,
      DROP COLUMN IF EXISTS pin_code;

      ALTER TABLE contacts
      DROP COLUMN IF EXISTS address_line_1,
      DROP COLUMN IF EXISTS address_line_2,
      DROP COLUMN IF EXISTS city,
      DROP COLUMN IF EXISTS state,
      DROP COLUMN IF EXISTS pin_code;

    `);
  }
};