module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DO $$
      DECLARE
        constraint_record RECORD;
      BEGIN
        IF to_regclass('public.inventory_movements') IS NULL THEN
          RETURN;
        END IF;

        FOR constraint_record IN
          SELECT conname
          FROM pg_constraint
          WHERE conrelid = 'inventory_movements'::regclass
            AND contype = 'c'
            AND pg_get_constraintdef(oid) ILIKE '%movement_type%'
        LOOP
          EXECUTE format(
            'ALTER TABLE inventory_movements DROP CONSTRAINT IF EXISTS %I',
            constraint_record.conname
          );
        END LOOP;

        ALTER TABLE inventory_movements
        ADD CONSTRAINT chk_inventory_movements_movement_type
        CHECK (
          movement_type IN (
            'PURCHASE',
            'REPAIR_OUT',
            'REPAIR_IN',
            'IN_STOCK'
          )
        ) NOT VALID;
      END $$;
    `);
  },

  down: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.query(`
      DO $$
      BEGIN
        IF to_regclass('public.inventory_movements') IS NULL THEN
          RETURN;
        END IF;

        ALTER TABLE inventory_movements
        DROP CONSTRAINT IF EXISTS chk_inventory_movements_movement_type;

        ALTER TABLE inventory_movements
        ADD CONSTRAINT chk_inventory_movements_movement_type
        CHECK (
          movement_type IN (
            'PURCHASE',
            'ORDER_ALLOCATE',
            'ORDER_RETURN',
            'REPAIR_OUT',
            'REPAIR_IN',
            'GENERIC'
          )
        ) NOT VALID;
      END $$;
    `);
  },
};
