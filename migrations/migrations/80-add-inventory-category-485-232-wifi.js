module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'chk_inventory_category_enum'
        ) THEN
          ALTER TABLE inventory
          DROP CONSTRAINT chk_inventory_category_enum;
        END IF;

        ALTER TABLE inventory
        ADD CONSTRAINT chk_inventory_category_enum
        CHECK (
          category IS NULL OR
          UPPER(category) IN (
            'ENCLOSURE',
            'ELECTRONICS',
            'SWITCH GEAR',
            'WIRES',
            'LUGS',
            'STRIP & SCREW',
            'OTHERS',
            '485',
            '232',
            'WIFI'
          )
        );
      END$$;
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'chk_inventory_category_enum'
        ) THEN
          ALTER TABLE inventory
          DROP CONSTRAINT chk_inventory_category_enum;
        END IF;

        ALTER TABLE inventory
        ADD CONSTRAINT chk_inventory_category_enum
        CHECK (
          category IS NULL OR
          UPPER(category) IN (
            'ENCLOSURE',
            'ELECTRONICS',
            'SWITCH GEAR',
            'WIRES',
            'LUGS',
            'STRIP & SCREW',
            'OTHERS'
          )
        );
      END$$;
    `);
  },
};
