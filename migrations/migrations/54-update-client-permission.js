module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      UPDATE permissions
      SET roles = ARRAY['user','client']
      WHERE name = 'project:read:assigned';
    `);
 
    await queryInterface.sequelize.query(`
      UPDATE permissions
      SET roles = ARRAY['user']
      WHERE name = 'project:read:own';
    `);
  },
 
  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      UPDATE permissions
      SET roles = ARRAY['user']
      WHERE name = 'project:read:assigned';
    `);
 
    await queryInterface.sequelize.query(`
      UPDATE permissions
      SET roles = ARRAY['user','client']
      WHERE name = 'project:read:own';
    `);
  }
};