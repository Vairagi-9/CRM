module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- =================================
      -- UPDATE INVENTORY TABLE
      -- =================================

      -- Add new columns
      ALTER TABLE inventory
      ADD COLUMN IF NOT EXISTS uom VARCHAR(20),
      ADD COLUMN IF NOT EXISTS is_serialized BOOLEAN DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;

      -- Add constraint for UOM safely
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'chk_inventory_uom'
        ) THEN
          ALTER TABLE inventory
          ADD CONSTRAINT chk_inventory_uom
          CHECK (uom IN ('NOS', 'METER'));
        END IF;
      END$$;

      -- Update stock type (INTEGER → DECIMAL)
      ALTER TABLE inventory
      ALTER COLUMN stock TYPE DECIMAL(12,2) USING stock::DECIMAL,
      ALTER COLUMN stock SET DEFAULT 0;

      -- Update price safely
      ALTER TABLE inventory
      ALTER COLUMN price TYPE DECIMAL(12,2) USING price::DECIMAL,
      ALTER COLUMN price SET DEFAULT 0;


      -- =================================
      -- INVENTORY MOVEMENTS TABLE
      -- =================================
      CREATE TABLE IF NOT EXISTS inventory_movements (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
        inventory_id UUID REFERENCES inventory(id) ON DELETE CASCADE,
        movement_type VARCHAR(50) NOT NULL CHECK (
          movement_type IN (
            'PURCHASE',
            'ORDER_ALLOCATE',
            'ORDER_RETURN',
            'REPAIR_OUT',
            'REPAIR_IN',
            'GENERIC'
          )
        ),
        quantity DECIMAL(12,2) NOT NULL,
        uom VARCHAR(20) CHECK (uom IN ('NOS', 'METER')),
        reference_type VARCHAR(50) CHECK (
          reference_type IN ('MANUAL', 'PROJECT', 'ORDER', 'REPAIR')
        ),
        reference_id UUID,
        serial_number VARCHAR(255),
        status VARCHAR(50) CHECK (
          status IN (
            'IN_STOCK',
            'ORDER',
            'REPAIR',
            'SCRAPPED'
          )
        ),
        remarks TEXT,
        created_by UUID REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );

      -- Indexes for performance
      CREATE INDEX IF NOT EXISTS idx_inventory_movements_inventory_id 
        ON inventory_movements(inventory_id);


      -- =================================
      -- INVENTORY TYPES TABLE
      -- =================================
      CREATE TABLE IF NOT EXISTS inventory_types (
        id UUID PRIMARY KEY DEFAULT generate_uuid_v7(),
        type_name VARCHAR(255) NOT NULL,
        description TEXT,
        is_active BOOLEAN DEFAULT TRUE,
        items JSONB NOT NULL,
        created_by UUID REFERENCES users(id) ON DELETE SET NULL,
        updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ
      );

      CREATE INDEX IF NOT EXISTS idx_inventory_types_name 
        ON inventory_types(type_name);

    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`

      -- =================================
      -- DROP NEW TABLES
      -- =================================
      DROP TABLE IF EXISTS inventory_movements CASCADE;
      DROP TABLE IF EXISTS inventory_types CASCADE;


      -- =================================
      -- REVERT INVENTORY TABLE
      -- =================================
      ALTER TABLE inventory
      DROP CONSTRAINT IF EXISTS chk_inventory_uom;

      ALTER TABLE inventory
      DROP COLUMN IF EXISTS uom,
      DROP COLUMN IF EXISTS is_serialized,
      DROP COLUMN IF EXISTS is_active;

      -- Revert stock back to INTEGER (optional)
      ALTER TABLE inventory
      ALTER COLUMN stock TYPE INTEGER USING stock::INTEGER;

    `);
  }
};