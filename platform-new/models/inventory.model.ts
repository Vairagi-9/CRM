import { normalizeBoolean, normalizeDateFilter } from '../utils/modelNormalizers';

const ALLOWED_SORT_COLUMNS = new Set([
  'created_at',
  'updated_at',
  'name',
  'category',
  'company_name',
  'seller_name',
  'model_number',
  'stock',
  'price',
  'uom',
  'is_serialized',
  'is_active',
]);

const PROJECT_LIST_SORT_MAP: Record<string, string> = {
  order_date: 'o.order_date',
  created_at: 'oi.created_at',
  name: 'i.name',
  quantity: 'oi.quantity',
  unit_price: 'oi.unit_price',
  total_price: 'oi.total_price',
};

const INVENTORY_HISTORY_SORT_MAP: Record<string, string> = {
  order_date: 'o.order_date',
  created_at: 'oi.created_at',
  project_name: 'p.name',
  quantity: 'oi.quantity',
  unit_price: 'oi.unit_price',
  total_price: 'oi.total_price',
  po_number: 'o.po_number',
};

const INVENTORY_BASE_COLUMNS = `
  id, name, category, company_name, seller_name, model_number,
  image, description, stock, price, uom, is_serialized, is_active,
  created_by, updated_by,
  created_at, updated_at
`;

const INVENTORY_BASE_COLUMNS_WITH_ALIAS = `
  i.id, i.name, i.category, i.company_name, i.seller_name, i.model_number,
  i.image, i.description, i.stock, i.price, i.uom, i.is_serialized, i.is_active,
  i.created_by, i.updated_by,
  i.created_at, i.updated_at
`;

const UPDATABLE_FIELDS: Record<string, string> = {
  name: 'name',
  category: 'category',
  company_name: 'company_name',
  seller_name: 'seller_name',
  model_number: 'model_number',
  image: 'image',
  description: 'description',
  stock: 'stock',
  price: 'price',
  uom: 'uom',
  is_serialized: 'is_serialized',
  is_active: 'is_active',
  updated_by: 'updated_by',
};

const makeInventoryModel = ({ Database, uuidv7 }: any) => {
  const findById = async (id: string) => {
    const result = await Database.query(
      `SELECT ${INVENTORY_BASE_COLUMNS}
       FROM inventory
       WHERE id = $1`,
      [id]
    );

    if (!result.rows[0]) return null;
    return result.rows[0];
  };

  const create = async (data: any) => {
    const id = uuidv7();
    const result = await Database.query(
      `INSERT INTO inventory (
        id, name, category, company_name, seller_name, model_number,
        image, description, stock, price, uom, is_serialized, is_active,
        created_by, updated_by, created_at
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,CURRENT_TIMESTAMP)
      RETURNING ${INVENTORY_BASE_COLUMNS}`,
      [
        id,
        data.name,
        data.category ?? null,
        data.company_name ?? null,
        data.seller_name ?? null,
        data.model_number ?? null,
        data.image ?? null,
        data.description ?? null,
        data.stock ?? 0,
        data.price ?? 0,
        data.uom ?? null,
        data.is_serialized ?? false,
        data.is_active ?? true,
        data.created_by ?? null,
        data.updated_by ?? data.created_by ?? null,
      ]
    );

    if (!result.rows[0]) return null;
    return result.rows[0];
  };

  const updateById = async (id: string, data: Record<string, any>) => {
    const fields: string[] = [];
    const values: unknown[] = [];
    let i = 1;

    for (const key of Object.keys(UPDATABLE_FIELDS)) {
      if (data[key] !== undefined) {
        fields.push(`${UPDATABLE_FIELDS[key]} = $${i}`);
        values.push(data[key]);
        i++;
      }
    }

    if (!fields.length) return findById(id);

    fields.push(`updated_at = $${i}`);
    values.push(new Date(), id);

    const result = await Database.query(
      `UPDATE inventory
       SET ${fields.join(', ')}
       WHERE id = $${i + 1}
       RETURNING id`,
      values
    );

    if (!result.rows[0]) return null;
    return findById(result.rows[0].id as string);
  };

  const deleteById = async (id: string): Promise<void> => {
    await Database.query(`DELETE FROM inventory WHERE id = $1`, [id]);
  };

  const list = async (filters: Record<string, any> = {}) => {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let i = 1;

    if (filters.search) {
      conditions.push(
        `(
          i.name ILIKE $${i} OR
          COALESCE(i.category, '') ILIKE $${i} OR
          COALESCE(i.company_name, '') ILIKE $${i} OR
          COALESCE(i.seller_name, '') ILIKE $${i} OR
          COALESCE(i.model_number, '') ILIKE $${i} OR
          COALESCE(i.description, '') ILIKE $${i}
        )`
      );
      values.push(`%${filters.search}%`);
      i++;
    }

    if (filters.category) {
      conditions.push(`i.category = $${i}`);
      values.push(filters.category);
      i++;
    }

    if (filters.company_name) {
      conditions.push(`i.company_name ILIKE $${i}`);
      values.push(`%${filters.company_name}%`);
      i++;
    }

    if (filters.max_stock !== undefined) {
      conditions.push(`i.stock <= $${i}`);
      values.push(filters.max_stock);
      i++;
    }

    if (filters.min_price !== undefined) {
      conditions.push(`i.price >= $${i}`);
      values.push(filters.min_price);
      i++;
    }

    if (filters.max_price !== undefined) {
      conditions.push(`i.price <= $${i}`);
      values.push(filters.max_price);
      i++;
    }

    if (filters.uom) {
      conditions.push(`i.uom = $${i}`);
      values.push(filters.uom);
      i++;
    }

    const isSerialized = normalizeBoolean(filters.is_serialized);
    if (isSerialized !== undefined) {
      conditions.push(`i.is_serialized = $${i}`);
      values.push(isSerialized);
      i++;
    }

    const isActive = normalizeBoolean(filters.is_active);
    if (isActive !== undefined) {
      conditions.push(`i.is_active = $${i}`);
      values.push(isActive);
      i++;
    }

    if (filters.created_by) {
      conditions.push(`(
        i.created_by::text ILIKE $${i}
        OR created_user.full_name ILIKE $${i}
        OR created_user.first_name ILIKE $${i}
        OR created_user.last_name ILIKE $${i}
      )`);
      values.push(`%${filters.created_by}%`);
      i++;
    }

    if (filters.updated_by) {
      conditions.push(`(
        i.updated_by::text ILIKE $${i}
        OR updated_user.full_name ILIKE $${i}
        OR updated_user.first_name ILIKE $${i}
        OR updated_user.last_name ILIKE $${i}
      )`);
      values.push(`%${filters.updated_by}%`);
      i++;
    }

    if (filters.created_from) {
      conditions.push(`i.created_at >= $${i}`);
      values.push(normalizeDateFilter(filters.created_from));
      i++;
    }

    if (filters.created_to) {
      conditions.push(`i.created_at <= $${i}`);
      values.push(normalizeDateFilter(filters.created_to, { endOfDay: true }));
      i++;
    }

    if (filters.updated_from) {
      conditions.push(`i.updated_at >= $${i}`);
      values.push(normalizeDateFilter(filters.updated_from));
      i++;
    }

    if (filters.updated_to) {
      conditions.push(`i.updated_at <= $${i}`);
      values.push(normalizeDateFilter(filters.updated_to, { endOfDay: true }));
      i++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const requestedSortBy = typeof filters.sortBy === 'string' ? filters.sortBy : undefined;
    const sortBy = requestedSortBy && ALLOWED_SORT_COLUMNS.has(requestedSortBy)
      ? requestedSortBy
      : 'created_at';
    const sortOrder = filters.sortOrder === 'asc' ? 'asc' : 'desc';

    const limit = Math.min(Number(filters.limit ?? 20), 100);
    const page = Math.max(Number(filters.page ?? 1), 1);
    const offset = (page - 1) * limit;
    const paginationSql = ` LIMIT ${limit} OFFSET ${offset}`;

    const countResult = await Database.query(
      `SELECT COUNT(*)::int AS total
       FROM inventory i
       LEFT JOIN users created_user ON i.created_by = created_user.id
       LEFT JOIN users updated_user ON i.updated_by = updated_user.id
       ${where}`,
      values
    );

    const result = await Database.query(
      `SELECT ${INVENTORY_BASE_COLUMNS_WITH_ALIAS}
       FROM inventory i
       LEFT JOIN users created_user ON i.created_by = created_user.id
       LEFT JOIN users updated_user ON i.updated_by = updated_user.id
       ${where}
       ORDER BY i.${sortBy} ${sortOrder}
       ${paginationSql}`,
      values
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

  const listByProject = async (projectId: string, filters: Record<string, any> = {}) => {
    const conditions: string[] = ['o.project_id = $1'];
    const values: unknown[] = [projectId];
    let i = 2;

    if (filters.search) {
      conditions.push(
        `(
          o.po_number ILIKE $${i} OR
          COALESCE(i.name, '') ILIKE $${i} OR
          COALESCE(i.category, '') ILIKE $${i} OR
          COALESCE(i.model_number, '') ILIKE $${i}
        )`
      );
      values.push(`%${filters.search}%`);
      i++;
    }

    if (filters.inventory_id) {
      conditions.push(`oi.inventory_id = $${i}`);
      values.push(filters.inventory_id);
      i++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const requestedSortBy = typeof filters.sortBy === 'string' ? filters.sortBy : undefined;
    const sortColumn = requestedSortBy && PROJECT_LIST_SORT_MAP[requestedSortBy]
      ? PROJECT_LIST_SORT_MAP[requestedSortBy]
      : 'o.order_date';
    const sortOrder = filters.sortOrder === 'asc' ? 'asc' : 'desc';

    const limit = Math.min(Number(filters.limit ?? 20), 100);
    const page = Math.max(Number(filters.page ?? 1), 1);
    const offset = (page - 1) * limit;
    const paginationSql = ` LIMIT ${limit} OFFSET ${offset}`;

    const countResult = await Database.query(
      `SELECT COUNT(*)::int AS total
       FROM orders o
       JOIN order_items oi ON oi.order_id = o.id
       LEFT JOIN inventory i ON oi.inventory_id = i.id
       ${where}`,
      values
    );

    const result = await Database.query(
       `SELECT
         oi.id AS order_item_id,
         oi.order_id,
         oi.inventory_id,
         oi.serial_number,
         oi.quantity,
         oi.unit_price,
         oi.total_price,
         oi.created_at AS order_item_created_at,
         o.po_number,
         o.order_date,
         o.company_id,
         o.project_id,
         o.total_order_amount,
         o.created_at AS order_created_at,
         o.created_by AS order_created_by,
         o.updated_at AS order_updated_at,
         o.updated_by AS order_updated_by,
         i.name AS inventory_name,
         i.category AS inventory_category,
         i.company_name AS inventory_company_name,
         i.seller_name AS inventory_seller_name,
         i.model_number AS inventory_model_number,
         i.image AS inventory_image,
         i.description AS inventory_description,
         i.stock AS inventory_stock,
         i.price AS inventory_price
       FROM orders o
       JOIN order_items oi ON oi.order_id = o.id
       LEFT JOIN inventory i ON oi.inventory_id = i.id
       ${where}
       ORDER BY ${sortColumn} ${sortOrder}
       ${paginationSql}`,
      values
    );

    const items = result.rows.map((row: any) => ({
      order_item_id: row.order_item_id as string,
      order_id: row.order_id as string,
      inventory_id: row.inventory_id as string | undefined,
      serial_number: row.serial_number as string | undefined,
      quantity: row.quantity as number,
      unit_price: row.unit_price as number,
      total_price: row.total_price as number,
      order_item_created_at: row.order_item_created_at as Date,
      po_number: row.po_number as string | undefined,
      order_date: row.order_date as Date | undefined,
      company_id: row.company_id as string | undefined,
      project_id: row.project_id as string | undefined,
      total_order_amount: row.total_order_amount as number,
      order_created_at: row.order_created_at as Date,
      order_created_by: row.order_created_by as string | undefined,
      order_updated_at: row.order_updated_at as Date | undefined,
      order_updated_by: row.order_updated_by as string | undefined,
      inventory_name: row.inventory_name as string | undefined,
      inventory_category: row.inventory_category as string | undefined,
      inventory_company_name: row.inventory_company_name as string | undefined,
      inventory_seller_name: row.inventory_seller_name as string | undefined,
      inventory_model_number: row.inventory_model_number as string | undefined,
      inventory_image: row.inventory_image as string | undefined,
      inventory_description: row.inventory_description as string | undefined,
      inventory_stock: row.inventory_stock as number | undefined,
      inventory_price: row.inventory_price as number | undefined,
    }));

    return {
      items,
      pagination: {
        page,
        limit,
        total: countResult.rows[0]?.total ?? 0,
      },
    };
  };

  const listProjectHistoryByInventory = async (inventoryId: string, filters: Record<string, any> = {}) => {
    const conditions: string[] = ['oi.inventory_id = $1'];
    const values: unknown[] = [inventoryId];
    let i = 2;

    if (filters.search) {
      conditions.push(
        `(
          o.po_number ILIKE $${i} OR
          COALESCE(p.name, '') ILIKE $${i}
        )`
      );
      values.push(`%${filters.search}%`);
      i++;
    }

    if (filters.po_number) {
      conditions.push(`o.po_number ILIKE $${i}`);
      values.push(`%${filters.po_number}%`);
      i++;
    }

    if (filters.order_date_from) {
      conditions.push(`o.order_date >= $${i}`);
      values.push(normalizeDateFilter(filters.order_date_from));
      i++;
    }

    if (filters.order_date_to) {
      conditions.push(`o.order_date <= $${i}`);
      values.push(normalizeDateFilter(filters.order_date_to, { endOfDay: true }));
      i++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const requestedSortBy = typeof filters.sortBy === 'string' ? filters.sortBy : undefined;
    const sortColumn = requestedSortBy && INVENTORY_HISTORY_SORT_MAP[requestedSortBy]
      ? INVENTORY_HISTORY_SORT_MAP[requestedSortBy]
      : 'o.order_date';
    const sortOrder = filters.sortOrder === 'asc' ? 'asc' : 'desc';

    const limit = Math.min(Number(filters.limit ?? 20), 100);
    const page = Math.max(Number(filters.page ?? 1), 1);
    const offset = (page - 1) * limit;
    const paginationSql = ` LIMIT ${limit} OFFSET ${offset}`;

    const countResult = await Database.query(
      `SELECT COUNT(*)::int AS total
       FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       LEFT JOIN projects p ON o.project_id = p.id
       ${where}`,
      values
    );

    const result = await Database.query(
      `SELECT
         o.project_id,
         p.name AS project_name,
         o.po_number,
         o.order_date,
         oi.quantity,
         oi.unit_price,
         oi.total_price,
         oi.created_at AS order_item_created_at
       FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       LEFT JOIN projects p ON o.project_id = p.id
       ${where}
       ORDER BY ${sortColumn} ${sortOrder}
       ${paginationSql}`,
      values
    );

    const items = result.rows.map((row: any) => ({
      project_id: row.project_id as string | undefined,
      project_name: row.project_name as string | undefined,
      po_number: row.po_number as string | undefined,
      order_date: row.order_date as Date | undefined,
      quantity: row.quantity as number,
      unit_price: row.unit_price as number,
      total_price: row.total_price as number,
      order_item_created_at: row.order_item_created_at as Date,
    }));

    return {
      items,
      pagination: {
        page,
        limit,
        total: countResult.rows[0]?.total ?? 0,
      },
    };
  };

  return {
    findById,
    create,
    updateById,
    deleteById,
    list,
    listByProject,
    listProjectHistoryByInventory,
  };
};

export default makeInventoryModel;
