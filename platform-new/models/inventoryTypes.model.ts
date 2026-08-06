import { normalizeBoolean, normalizeDateFilter } from '../utils/modelNormalizers';

const ALLOWED_SORT_COLUMNS = new Set([
  'created_at',
  'updated_at',
  'type_name',
  'is_active',
]);

const INVENTORY_TYPE_COLUMNS = `
  id, type_name, description, is_active, items,
  created_by, updated_by, created_at, updated_at
`;

const INVENTORY_TYPE_COLUMNS_WITH_ALIAS = `
  it.id, it.type_name, it.description, it.is_active, it.items,
  it.created_by, it.updated_by, it.created_at, it.updated_at
`;

const UPDATABLE_FIELDS: Record<string, string> = {
  type_name: 'type_name',
  description: 'description',
  is_active: 'is_active',
  items: 'items',
  updated_by: 'updated_by',
};

const makeInventoryTypesModel = ({ Database, uuidv7 }: any) => {
  const mapRow = (row: Record<string, unknown>) => row as any;

  const enrichItemsWithInventoryDetails = async (itemsValue: unknown) => {
    if (!Array.isArray(itemsValue) || itemsValue.length === 0) {
      return Array.isArray(itemsValue) ? itemsValue : ((itemsValue as Record<string, unknown>) ?? {});
    }

    const inventoryIds = Array.from(
      new Set(
        itemsValue
          .map((item) =>
            item && typeof item === 'object'
              ? String((item as Record<string, unknown>).inventory_id ?? '').trim()
              : '',
          )
          .filter(Boolean),
      ),
    );

    if (!inventoryIds.length) return itemsValue;

    const inventoryResult = await Database.query(
      `SELECT id, name, category
       FROM inventory
       WHERE id = ANY($1::uuid[])`,
      [inventoryIds],
    );

    const inventoryById = new Map<
      string,
      { inventory_name: string; inventory_category: string | null }
    >(
      inventoryResult.rows.map((row: Record<string, unknown>) => [
        row.id as string,
        {
          inventory_name: row.name as string,
          inventory_category: row.category as string | null,
        },
      ]),
    );

    return itemsValue.map((item) => {
      if (!item || typeof item !== 'object') return item;

      const normalizedItem = item as Record<string, unknown>;
      const inventoryId = String(normalizedItem.inventory_id ?? '').trim();
      const inventory = inventoryById.get(inventoryId);

      return {
        ...normalizedItem,
        inventory_name: inventory?.inventory_name ?? null,
        inventory_category: inventory?.inventory_category ?? null,
      };
    });
  };

  const mapInventoryType = async (row: Record<string, unknown>) => {
    const enrichedItems = await enrichItemsWithInventoryDetails(row.items);
    return { ...row, items: enrichedItems } as any;
  };

  const findById = async (id: string) => {
    const result = await Database.query(
      `SELECT ${INVENTORY_TYPE_COLUMNS}
       FROM inventory_types
       WHERE id = $1`,
      [id],
    );

    if (!result.rows[0]) return null;
    return mapInventoryType(result.rows[0]);
  };

  const normalizeItems = (value: unknown) => {
    if (value === undefined) return null;
    if (value === null) return null;
    if (typeof value === 'string') return value;
    return JSON.stringify(value);
  };

  const create = async (data: any) => {
    const id = uuidv7();
    const itemsValue = normalizeItems(data.items);
    const result = await Database.query(
      `INSERT INTO inventory_types (
        id, type_name, description, is_active, items,
        created_by, updated_by, created_at
      )
      VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,CURRENT_TIMESTAMP)
      RETURNING ${INVENTORY_TYPE_COLUMNS}`,
      [
        id,
        data.type_name,
        data.description ?? null,
        data.is_active ?? true,
        itemsValue,
        data.created_by ?? null,
        data.updated_by ?? data.created_by ?? null,
      ],
    );

    if (!result.rows[0]) return null;
    return mapInventoryType(result.rows[0]);
  };

  const updateById = async (id: string, data: Record<string, any>) => {
    const fields: string[] = [];
    const values: unknown[] = [];
    let i = 1;

    for (const key of Object.keys(UPDATABLE_FIELDS)) {
      if (data[key] !== undefined) {
        if (key === 'items') {
          fields.push(`${UPDATABLE_FIELDS[key]} = $${i}::jsonb`);
          values.push(normalizeItems(data[key]));
        } else {
          fields.push(`${UPDATABLE_FIELDS[key]} = $${i}`);
          values.push(data[key]);
        }
        i++;
      }
    }

    if (!fields.length) return findById(id);

    fields.push(`updated_at = $${i}`);
    values.push(new Date(), id);

    const result = await Database.query(
      `UPDATE inventory_types
       SET ${fields.join(', ')}
       WHERE id = $${i + 1}
       RETURNING id`,
      values,
    );

    if (!result.rows[0]) return null;
    return findById(result.rows[0].id as string);
  };

  const deleteById = async (id: string): Promise<void> => {
    await Database.query('DELETE FROM inventory_types WHERE id = $1', [id]);
  };

  const list = async (filters: Record<string, any> = {}) => {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let i = 1;

    if (filters.search) {
      conditions.push(`(
        it.type_name ILIKE $${i} OR
        COALESCE(it.description, '') ILIKE $${i}
      )`);
      values.push(`%${filters.search}%`);
      i++;
    }

    const isActive = normalizeBoolean(filters.is_active);
    if (isActive !== undefined) {
      conditions.push(`it.is_active = $${i}`);
      values.push(isActive);
      i++;
    }

    if (filters.created_by) {
      conditions.push(`it.created_by::text ILIKE $${i}`);
      values.push(`%${filters.created_by}%`);
      i++;
    }

    if (filters.updated_by) {
      conditions.push(`it.updated_by::text ILIKE $${i}`);
      values.push(`%${filters.updated_by}%`);
      i++;
    }

    if (filters.created_from) {
      conditions.push(`it.created_at >= $${i}`);
      values.push(normalizeDateFilter(filters.created_from));
      i++;
    }

    if (filters.created_to) {
      conditions.push(`it.created_at <= $${i}`);
      values.push(normalizeDateFilter(filters.created_to, { endOfDay: true }));
      i++;
    }

    if (filters.updated_from) {
      conditions.push(`it.updated_at >= $${i}`);
      values.push(normalizeDateFilter(filters.updated_from));
      i++;
    }

    if (filters.updated_to) {
      conditions.push(`it.updated_at <= $${i}`);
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
       FROM inventory_types it
       ${where}`,
      values,
    );

    const result = await Database.query(
      `SELECT ${INVENTORY_TYPE_COLUMNS_WITH_ALIAS}
       FROM inventory_types it
       ${where}
       ORDER BY it.${sortBy} ${sortOrder}
       ${paginationSql}`,
      values,
    );

    return {
      items: await Promise.all(result.rows.map(mapInventoryType)),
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
  };
};

export default makeInventoryTypesModel;
