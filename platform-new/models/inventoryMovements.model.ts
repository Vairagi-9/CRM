import { normalizeDateFilter } from '../utils/modelNormalizers';

const ALLOWED_SORT_COLUMNS = new Set([
  'created_at',
  'quantity',
  'movement_type',
  'status',
]);

const INVENTORY_MOVEMENT_COLUMNS = `
  id, inventory_id, movement_type, quantity, uom,
  reference_type, reference_id, serial_number, status,
  remarks, created_by, created_at
`;

const INVENTORY_MOVEMENT_COLUMNS_WITH_ALIAS = `
  im.id, im.inventory_id, im.movement_type, im.quantity, im.uom,
  im.reference_type, im.reference_id, im.serial_number, im.status,
  im.remarks, im.created_by, im.created_at,
  i.name AS inventory_name, i.category AS inventory_category,
  p.name AS project_name
`;

const makeInventoryMovementsModel = ({ Database, uuidv7 }: any) => {
  const findById = async (id: string) => {
    const result = await Database.query(
      `SELECT ${INVENTORY_MOVEMENT_COLUMNS}
       FROM inventory_movements
       WHERE id = $1`,
      [id],
    );

    if (!result.rows[0]) return null;
    return result.rows[0];
  };

  const create = async (data: any) => {
    const id = uuidv7();
    const result = await Database.query(
      `INSERT INTO inventory_movements (
        id, inventory_id, movement_type, quantity, uom,
        reference_type, reference_id, serial_number, status,
        remarks, created_by, created_at
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,CURRENT_TIMESTAMP)
      RETURNING ${INVENTORY_MOVEMENT_COLUMNS}`,
      [
        id,
        data.inventory_id,
        data.movement_type,
        data.quantity,
        data.uom ?? null,
        data.reference_type ?? null,
        data.reference_id ?? null,
        data.serial_number ?? null,
        data.status ?? null,
        data.remarks ?? null,
        data.created_by ?? null,
      ],
    );

    if (!result.rows[0]) return null;
    return result.rows[0];
  };

  const list = async (filters: Record<string, any> = {}) => {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let i = 1;

    if (filters.inventory_id) {
      conditions.push(`im.inventory_id = $${i}`);
      values.push(filters.inventory_id);
      i++;
    }

    if (filters.movement_type) {
      conditions.push(`im.movement_type = $${i}`);
      values.push(filters.movement_type);
      i++;
    }

    if (filters.reference_type) {
      conditions.push(`im.reference_type = $${i}`);
      values.push(filters.reference_type);
      i++;
    }

    if (filters.reference_id) {
      conditions.push(`im.reference_id = $${i}`);
      values.push(filters.reference_id);
      i++;
    }

    if (filters.status) {
      conditions.push(`im.status = $${i}`);
      values.push(filters.status);
      i++;
    }

    if (filters.serial_number) {
      conditions.push(`im.serial_number ILIKE $${i}`);
      values.push(`%${filters.serial_number}%`);
      i++;
    }

    if (filters.created_by) {
      conditions.push(`im.created_by::text ILIKE $${i}`);
      values.push(`%${filters.created_by}%`);
      i++;
    }

    if (filters.created_from) {
      conditions.push(`im.created_at >= $${i}`);
      values.push(normalizeDateFilter(filters.created_from));
      i++;
    }

    if (filters.created_to) {
      conditions.push(`im.created_at <= $${i}`);
      values.push(normalizeDateFilter(filters.created_to, { endOfDay: true }));
      i++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const requestedSortBy = typeof filters.sortBy === 'string' ? filters.sortBy : undefined;
    const sortBy = requestedSortBy && ALLOWED_SORT_COLUMNS.has(requestedSortBy)
      ? requestedSortBy
      : 'created_at';
    const sortOrder = filters.sortOrder === 'asc' ? 'asc' : 'desc';

    const limit = Math.min(Number(filters.limit ?? 20), 200);
    const page = Math.max(Number(filters.page ?? 1), 1);
    const offset = (page - 1) * limit;
    const paginationSql = ` LIMIT ${limit} OFFSET ${offset}`;

    const countResult = await Database.query(
      `SELECT COUNT(*)::int AS total
       FROM inventory_movements im
       ${where}`,
      values,
    );

    const result = await Database.query(
      `SELECT ${INVENTORY_MOVEMENT_COLUMNS_WITH_ALIAS}
       FROM inventory_movements im
       LEFT JOIN inventory i ON i.id = im.inventory_id
       LEFT JOIN projects p
         ON p.id = im.reference_id
        AND im.reference_type = 'PROJECT'
       ${where}
       ORDER BY im.${sortBy} ${sortOrder}
       ${paginationSql}`,
      values,
    );

    return {
      items: result.rows,
      pagination: {
        page,
        limit,
        total: countResult.rows[0]?.total ?? 0,
      },
    };
  };

  const getRepairSummary = async () => {
    type RepairMovementDetail = {
      id: string;
      inventory_id: string;
      inventory_name: string | null;
      inventory_category: string | null;
      movement_type: string;
      quantity: number;
      uom: string | null;
      serial_number: string | null;
      reference_type: string | null;
      reference_id: string | null;
      project_name: string | null;
      status: string | null;
      remarks: string | null;
      created_at: Date;
    };

    const totalsResult = await Database.query(
      `SELECT
         COALESCE((SELECT SUM(stock) FROM inventory), 0)::numeric AS main_stock_total,
         COALESCE(SUM(CASE WHEN movement_type = 'REPAIR_OUT' THEN quantity ELSE 0 END), 0)::numeric AS repair_out_total,
         COALESCE(SUM(CASE WHEN movement_type = 'REPAIR_IN' THEN quantity ELSE 0 END), 0)::numeric AS repair_in_total,
         COALESCE(SUM(CASE WHEN movement_type = 'IN_STOCK' THEN quantity ELSE 0 END), 0)::numeric AS returned_to_stock_total
       FROM inventory_movements`,
    );

    const groupedResult = await Database.query(
      `SELECT
         im.inventory_id,
         i.name AS inventory_name,
         i.category AS inventory_category,
         COALESCE(SUM(CASE WHEN im.movement_type = 'REPAIR_OUT' THEN im.quantity ELSE 0 END), 0)::numeric AS repair_out_total,
         COALESCE(SUM(CASE WHEN im.movement_type = 'REPAIR_IN' THEN im.quantity ELSE 0 END), 0)::numeric AS repair_in_total,
         COALESCE(SUM(CASE WHEN im.movement_type = 'IN_STOCK' THEN im.quantity ELSE 0 END), 0)::numeric AS returned_to_stock_total
       FROM inventory_movements im
       LEFT JOIN inventory i ON i.id = im.inventory_id
       WHERE im.movement_type IN ('REPAIR_OUT', 'REPAIR_IN', 'IN_STOCK')
       GROUP BY im.inventory_id, i.name, i.category
       ORDER BY i.name ASC NULLS LAST`,
    );

    const movementDetailsResult = await Database.query(
      `SELECT
         im.id,
         im.inventory_id,
         im.movement_type,
         im.quantity,
         im.uom,
         im.serial_number,
         im.reference_type,
         im.reference_id,
         im.status,
         im.remarks,
         im.created_at,
         i.name AS inventory_name,
         i.category AS inventory_category,
         p.name AS project_name
       FROM inventory_movements im
       LEFT JOIN inventory i ON i.id = im.inventory_id
       LEFT JOIN projects p
         ON p.id = im.reference_id
        AND im.reference_type = 'PROJECT'
       WHERE im.movement_type IN ('REPAIR_OUT', 'REPAIR_IN', 'IN_STOCK')
       ORDER BY i.name ASC NULLS LAST, im.created_at DESC`,
    );

    const totals = totalsResult.rows[0] ?? {};
    const mainStockTotal = Number(totals.main_stock_total ?? 0);
    const repairOutTotal = Number(totals.repair_out_total ?? 0);
    const repairInTotal = Number(totals.repair_in_total ?? 0);
    const returnedToStockTotal = Number(totals.returned_to_stock_total ?? 0);
    const inRepairBalance = Math.max(repairOutTotal - returnedToStockTotal, 0);
    const movementDetailsByInventory = movementDetailsResult.rows.reduce(
      (
        map: Map<string, RepairMovementDetail[]>,
        row: Record<string, unknown>,
      ) => {
        const inventoryId = String(row.inventory_id ?? '');
        if (!inventoryId) return map;

        const entry = {
          id: row.id as string,
          inventory_id: inventoryId,
          inventory_name: row.inventory_name as string | null,
          inventory_category: row.inventory_category as string | null,
          movement_type: row.movement_type as string,
          quantity: Number(row.quantity ?? 0),
          uom: row.uom as string | null,
          serial_number: row.serial_number as string | null,
          reference_type: row.reference_type as string | null,
          reference_id: row.reference_id as string | null,
          project_name: row.project_name as string | null,
          status: row.status as string | null,
          remarks: row.remarks as string | null,
          created_at: row.created_at as Date,
        };

        const existing = map.get(inventoryId) ?? [];
        existing.push(entry);
        map.set(inventoryId, existing);
        return map;
      },
      new Map<string, RepairMovementDetail[]>(),
    );

    return {
      main_stock_total: mainStockTotal,
      repair_out_total: repairOutTotal,
      repair_in_total: repairInTotal,
      returned_to_stock_total: returnedToStockTotal,
      in_repair_balance: inRepairBalance,
      total_stock_summary: mainStockTotal + inRepairBalance,
      items: groupedResult.rows.map((row: Record<string, unknown>) => {
        const repairOut = Number(row.repair_out_total ?? 0);
        const repairIn = Number(row.repair_in_total ?? 0);
        const returnedToStock = Number(row.returned_to_stock_total ?? 0);
        const movements = movementDetailsByInventory.get(String(row.inventory_id ?? '')) ?? [];
        return {
          inventory_id: row.inventory_id as string,
          inventory_name: row.inventory_name as string | null,
          inventory_category: row.inventory_category as string | null,
          repair_out_total: repairOut,
          repair_in_total: repairIn,
          returned_to_stock_total: returnedToStock,
          in_repair_balance: Math.max(repairOut - returnedToStock, 0),
          repair_out_movements: movements
            .filter((movement: RepairMovementDetail) => movement.movement_type === 'REPAIR_OUT'),
          repair_in_movements: movements
            .filter((movement: RepairMovementDetail) => movement.movement_type === 'REPAIR_IN'),
          returned_to_stock_movements: movements
            .filter((movement: RepairMovementDetail) => movement.movement_type === 'IN_STOCK'),
        };
      }),
    };
  };

  return {
    findById,
    create,
    list,
    getRepairSummary,
  };
};

export default makeInventoryMovementsModel;
