module.exports = {
    up: async ({ context: queryInterface }) => {
        await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS permissions (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
        name VARCHAR(255) NOT NULL UNIQUE,
        display_name VARCHAR(255) NOT NULL,
        module VARCHAR(100),
        roles VARCHAR(50)[] DEFAULT '{}',
        parent_permission_id UUID REFERENCES permissions(id) ON DELETE SET NULL,
        is_active BOOLEAN DEFAULT TRUE,
        is_default BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ
      );

      CREATE INDEX IF NOT EXISTS idx_permissions_module ON permissions(module);
      CREATE INDEX IF NOT EXISTS idx_permissions_active ON permissions(is_active) WHERE is_active = TRUE;
    `);
    },

    down: async ({ context: queryInterface }) => {
        await queryInterface.sequelize.query(`DROP TABLE IF EXISTS permissions CASCADE;`);
    }
};
