module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        full_name VARCHAR(200),
        email VARCHAR(255) UNIQUE NOT NULL,
        password TEXT NOT NULL,
        address JSONB,
        phone_numbers TEXT[],
        reset_password_attempts INTEGER DEFAULT 0,
        reset_password_token TEXT,
        reset_password_token_expiry TIMESTAMP,
        sessions JSONB[],
        designation VARCHAR(150),
        verify_email_token TEXT,
        role_id UUID REFERENCES roles(id),
        is_active BOOLEAN DEFAULT TRUE,
        permissions TEXT[],
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        created_by UUID,
        updated_at TIMESTAMPTZ,
        updated_by UUID
      );

        CREATE INDEX idx_users_email ON users(email);
        CREATE INDEX idx_users_role_id ON users(role_id);
        CREATE INDEX idx_users_is_active ON users(is_active);
        CREATE INDEX idx_users_created_at ON users(created_at);
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS users CASCADE;`);
  },
};
