module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      INSERT INTO permissions (
        id,
        name,
        display_name,
        module,
        roles,
        is_active,
        is_default
      )
      VALUES
      (generate_uuid_v7(),'ticket:update:assigned','Update Assigned Tickets','ticket',ARRAY['super_admin','admin','user','client'],true,true),
      (generate_uuid_v7(),'ticket:delete:all','Delete All Tickets','ticket',ARRAY['super_admin','admin'],true,false),
      (generate_uuid_v7(),'ticket:attachment:delete','Delete Ticket Attachments','ticket',ARRAY['super_admin','admin','user','client'],true,true)
      ON CONFLICT (name) DO UPDATE SET
        display_name = EXCLUDED.display_name,
        module = EXCLUDED.module,
        roles = EXCLUDED.roles,
        is_active = EXCLUDED.is_active,
        is_default = EXCLUDED.is_default;
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DELETE FROM permissions
      WHERE name IN (
        'ticket:update:assigned',
        'ticket:delete:all',
        'ticket:attachment:delete'
      );
    `);
  }
};
