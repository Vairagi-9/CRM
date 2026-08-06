module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      ALTER TYPE contact_type_enum
      ADD VALUE IF NOT EXISTS 'follow_up';

    `);
  },

  down: async ({ context: queryInterface }) => {
    // ⚠️ PostgreSQL does NOT support removing ENUM values directly
    // So rollback is not simple — we leave it empty or document it

    console.log('No down migration for ENUM value removal');
  }
};