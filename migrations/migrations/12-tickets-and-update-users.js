module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- =================================
      -- DEPARTMENT ENUM
      -- =================================
      CREATE TYPE department_enum AS ENUM (
        'sales',
        'installation',
        'technical',
        'after_sales_support',
        'account_finance',
        'management',
        'other'
      );


      -- =================================
      -- ADD DEPARTMENT TO USERS
      -- =================================
      ALTER TABLE users
      ADD COLUMN department department_enum DEFAULT 'other';


      -- =================================
      -- TICKET STATUS ENUM
      -- =================================
      CREATE TYPE ticket_status AS ENUM (
        'open',
        'in_progress',
        'on_hold',
        'resolved',
        'closed',
        'reopened'
      );


      -- =================================
      -- TICKET PRIORITY ENUM
      -- =================================
      CREATE TYPE ticket_priority AS ENUM (
        'low',
        'medium',
        'high',
        'urgent'
      );


      -- =================================
      -- TICKETS TABLE
      -- =================================
      CREATE TABLE IF NOT EXISTS tickets (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
        ticket_number VARCHAR(50) UNIQUE NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        status ticket_status DEFAULT 'open',
        priority ticket_priority DEFAULT 'medium',
        department department_enum DEFAULT 'other',
        created_by UUID REFERENCES users(id),
        assigned_to UUID REFERENCES users(id),
        project_id UUID REFERENCES projects(id),
        due_date DATE,
        attachments TEXT[],
        status_history JSONB DEFAULT '[]' :: jsonb,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ,
        resolved_at TIMESTAMPTZ,
        closed_at TIMESTAMPTZ
      );


      -- =================================
      -- INDEXES
      -- =================================
      CREATE INDEX idx_tickets_status ON tickets(status);
      CREATE INDEX idx_tickets_priority ON tickets(priority);
      CREATE INDEX idx_tickets_project ON tickets(project_id);

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      DROP TABLE IF EXISTS tickets CASCADE;
      ALTER TABLE users DROP COLUMN IF EXISTS department;
      DROP TYPE IF EXISTS ticket_status;
      DROP TYPE IF EXISTS ticket_priority;
      DROP TYPE IF EXISTS department_enum;

    `);
  }
};