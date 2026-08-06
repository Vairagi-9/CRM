import { normalizeDateFilter } from '../utils/modelNormalizers';

const ALLOWED_SORT_COLUMNS = new Set([
  'created_at',
  'updated_at',
  'type',
  'device',
  'serial_number',
  'status',
]);

const TESTING_DEVICE_BASE_COLUMNS = `
  id,
  project_id,
  project_name,
  epc,
  type,
  device,
  rs_no,
  serial_number,
  imei_number,
  mac_no,
  router_no,
  sim_number,
  tested_by,
  tested_by_name,
  status,
  created_by,
  created_by_name,
  updated_by,
  updated_by_name,
  created_at,
  updated_at
`;

const TESTING_DEVICE_COLUMNS_WITH_HISTORY = `
  ${TESTING_DEVICE_BASE_COLUMNS},
  status_history
`;

const TESTING_DEVICE_BASE_COLUMNS_WITH_ALIAS = `
  td.id,
  td.project_id,
  p.name AS project_name,
  p.epc AS epc,
  td.type,
  td.device,
  td.rs_no,
  td.serial_number,
  td.imei_number,
  td.mac_no,
  td.router_no,
  td.sim_number,
  td.tested_by,
  tester.full_name AS tested_by_name,
  td.status,
  td.created_by,
  creator.full_name AS created_by_name,
  td.updated_by,
  updater.full_name AS updated_by_name,
  td.created_at,
  td.updated_at
`;

const UPDATABLE_FIELDS: Record<string, string> = {
  project_id: 'project_id',
  type: 'type',
  device: 'device',
  rs_no: 'rs_no',
  serial_number: 'serial_number',
  imei_number: 'imei_number',
  mac_no: 'mac_no',
  router_no: 'router_no',
  sim_number: 'sim_number',
  tested_by: 'tested_by',
  status: 'status',
  updated_by: 'updated_by',
};

const makeTestingDeviceModel = ({ Database, uuidv7 }: any) => {
  const findById = async (id: string, options: { includeHistory?: boolean } = {}) => {
    const columns = options.includeHistory ? TESTING_DEVICE_COLUMNS_WITH_HISTORY : TESTING_DEVICE_BASE_COLUMNS;
    const result = await Database.query(
      `SELECT ${columns}
       FROM (
         SELECT
         ${TESTING_DEVICE_BASE_COLUMNS_WITH_ALIAS},
           td.status_history
         FROM testing_devices td
         LEFT JOIN projects p ON td.project_id = p.id
         LEFT JOIN users creator ON td.created_by = creator.id
         LEFT JOIN users updater ON td.updated_by = updater.id
         LEFT JOIN users tester ON td.tested_by = tester.id
       ) td
       WHERE td.id = $1`,
      [id],
    );

    if (!result.rows[0]) return null;
    const row = result.rows[0];

    if (options.includeHistory && Array.isArray(row.status_history)) {
      const missingNameEntries = row.status_history.filter(
        (h: any) => h.changed_by && !h.changed_by_name,
      );
      if (missingNameEntries.length) {
        const ids = [...new Set(missingNameEntries.map((h: any) => h.changed_by))];
        const userResult = await Database.query(
          `SELECT id, full_name FROM users WHERE id = ANY($1)`,
          [ids],
        );
        const nameMap: Record<string, string> = {};
        for (const u of userResult.rows) nameMap[u.id] = u.full_name;
        row.status_history = row.status_history.map((h: any) =>
          h.changed_by && !h.changed_by_name
            ? { ...h, changed_by_name: nameMap[h.changed_by] ?? null }
            : h,
        );
      }
    }

    return row;
  };

  const create = async (data: any) => {
    const id = uuidv7();
    const initialStatus = data.status ?? 'in_production';
    let changedByName: string | null = null;
    if (data.created_by) {
      const userResult = await Database.query(`SELECT full_name FROM users WHERE id = $1`, [data.created_by]);
      changedByName = userResult.rows[0]?.full_name ?? null;
    }
    const statusHistory = [{
      from: null,
      to: initialStatus,
      changed_at: new Date().toISOString(),
      changed_by: data.created_by ?? null,
      changed_by_name: changedByName,
    }];
    const result = await Database.query(
      `INSERT INTO testing_devices (
        id,
        project_id,
        type,
        device,
        rs_no,
        serial_number,
        imei_number,
        mac_no,
        router_no,
        sim_number,
        tested_by,
        status,
        status_history,
        created_by,
        updated_by,
        created_at
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,CURRENT_TIMESTAMP)
      RETURNING id`,
      [
        id,
        data.project_id ?? null,
        data.type ?? null,
        data.device ?? null,
        data.rs_no ?? null,
        data.serial_number ?? null,
        data.imei_number ?? null,
        data.mac_no ?? null,
        data.router_no ?? null,
        data.sim_number ?? null,
        data.tested_by ?? null,
        initialStatus,
        JSON.stringify(statusHistory),
        data.created_by ?? null,
        data.updated_by ?? data.created_by ?? null,
      ],
    );

    if (!result.rows[0]) return null;
    return findById(result.rows[0].id as string, { includeHistory: true });
  };

  const updateById = async (id: string, data: Record<string, any>) => {
    const existing = await findById(id, { includeHistory: true });
    if (!existing) return null;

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

    if (data.status !== undefined && data.status !== existing.status) {
      const nextHistory = Array.isArray(existing.status_history) ? existing.status_history : [];
      let changedByName: string | null = null;
      if (data.updated_by) {
        const userResult = await Database.query(`SELECT full_name FROM users WHERE id = $1`, [data.updated_by]);
        changedByName = userResult.rows[0]?.full_name ?? null;
      }
      nextHistory.push({
        from: existing.status ?? null,
        to: data.status,
        changed_at: new Date().toISOString(),
        changed_by: data.updated_by ?? null,
        changed_by_name: changedByName,
      });

      fields.push(`status_history = $${i}`);
      values.push(JSON.stringify(nextHistory));
      i++;
    }

    if (!fields.length) return findById(id, { includeHistory: true });

    fields.push(`updated_at = $${i}`);
    values.push(new Date(), id);

    const result = await Database.query(
      `UPDATE testing_devices
       SET ${fields.join(', ')}
       WHERE id = $${i + 1}
       RETURNING id`,
      values,
    );

    if (!result.rows[0]) return null;
    return findById(result.rows[0].id as string, { includeHistory: true });
  };

  const deleteById = async (id: string): Promise<void> => {
    await Database.query(`DELETE FROM testing_devices WHERE id = $1`, [id]);
  };

  const list = async (filters: Record<string, any> = {}) => {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let i = 1;

    if (filters.search) {
      conditions.push(
        `(
          COALESCE(td.type, '') ILIKE $${i} OR
          COALESCE(td.device, '') ILIKE $${i} OR
          COALESCE(td.rs_no, '') ILIKE $${i} OR
          COALESCE(td.serial_number, '') ILIKE $${i} OR
          COALESCE(td.imei_number, '') ILIKE $${i} OR
          COALESCE(td.mac_no, '') ILIKE $${i} OR
          COALESCE(td.router_no, '') ILIKE $${i} OR
          COALESCE(td.sim_number, '') ILIKE $${i} OR
          COALESCE(p.name, '') ILIKE $${i} OR
          COALESCE(p.epc, '') ILIKE $${i}
        )`,
      );
      values.push(`%${filters.search}%`);
      i++;
    }

    if (filters.project_name) {
      conditions.push(`p.name ILIKE $${i}`);
      values.push(`%${filters.project_name}%`);
      i++;
    }

    if (filters.project_id) {
      conditions.push(`td.project_id = $${i}`);
      values.push(filters.project_id);
      i++;
    }

    if (filters.status) {
      conditions.push(`td.status = $${i}`);
      values.push(filters.status);
      i++;
    }

    if (filters.tested_by) {
      conditions.push(`td.tested_by::text ILIKE $${i}`);
      values.push(`%${filters.tested_by}%`);
      i++;
    }

    if (filters.created_from) {
      conditions.push(`td.created_at >= $${i}`);
      values.push(normalizeDateFilter(filters.created_from));
      i++;
    }

    if (filters.created_to) {
      conditions.push(`td.created_at <= $${i}`);
      values.push(normalizeDateFilter(filters.created_to, { endOfDay: true }));
      i++;
    }

    if (filters.updated_from) {
      conditions.push(`td.updated_at >= $${i}`);
      values.push(normalizeDateFilter(filters.updated_from));
      i++;
    }

    if (filters.updated_to) {
      conditions.push(`td.updated_at <= $${i}`);
      values.push(normalizeDateFilter(filters.updated_to, { endOfDay: true }));
      i++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const requestedSortBy = typeof filters.sortBy === 'string' ? filters.sortBy : undefined;
    const sortBy = requestedSortBy && ALLOWED_SORT_COLUMNS.has(requestedSortBy) ? requestedSortBy : 'created_at';
    const sortOrder = filters.sortOrder === 'asc' ? 'asc' : 'desc';

    const limit = Math.min(Number(filters.limit ?? 20), 100);
    const page = Math.max(Number(filters.page ?? 1), 1);
    const offset = (page - 1) * limit;
    const paginationSql = ` LIMIT ${limit} OFFSET ${offset}`;

    const countResult = await Database.query(
      `SELECT COUNT(*)::int AS total
       FROM testing_devices td
       LEFT JOIN projects p ON td.project_id = p.id
       ${where}`,
      values,
    );

    const result = await Database.query(
      `SELECT ${TESTING_DEVICE_BASE_COLUMNS_WITH_ALIAS}
       FROM testing_devices td
       LEFT JOIN projects p ON td.project_id = p.id
       LEFT JOIN users creator ON td.created_by = creator.id
       LEFT JOIN users updater ON td.updated_by = updater.id
       LEFT JOIN users tester ON td.tested_by = tester.id
       ${where}
       ORDER BY td.${sortBy} ${sortOrder}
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

  const getSummary = async (filters: { project_id?: string | null } = {}) => {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let i = 1;

    if (filters.project_id) {
      conditions.push(`td.project_id = $${i}`);
      values.push(filters.project_id);
      i++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

	    const [
	      totalResult,
	      byStatusResult,
	      byTesterStatusResult,
	      byTesterDeviceStatusResult,
	      byProjectStatusResult,
	    ] = await Promise.all([
      Database.query(
        `SELECT COUNT(*)::int AS total
         FROM testing_devices td
         ${where}`,
        values,
      ),
      Database.query(
        `SELECT td.status::text AS status, COUNT(*)::int AS total
         FROM testing_devices td
         ${where}
         GROUP BY td.status
         ORDER BY td.status`,
        values,
      ),
	      Database.query(
	        `SELECT
	           td.tested_by::text AS tested_by,
	           tester.full_name AS tested_by_name,
	           td.status::text AS status,
	           COUNT(*)::int AS total
	         FROM testing_devices td
	         LEFT JOIN users tester ON tester.id = td.tested_by
	         ${where}
	         GROUP BY td.tested_by, tester.full_name, td.status
	         ORDER BY tester.full_name NULLS LAST, td.tested_by NULLS LAST, td.status`,
	        values,
	      ),
	      Database.query(
	        `SELECT
	           td.tested_by::text AS tested_by,
	           tester.full_name AS tested_by_name,
	           td.device::text AS device,
	           td.status::text AS status,
	           COUNT(*)::int AS total
	         FROM testing_devices td
	         LEFT JOIN users tester ON tester.id = td.tested_by
	         ${where}
	         GROUP BY td.tested_by, tester.full_name, td.device, td.status
	         ORDER BY tester.full_name NULLS LAST, td.tested_by NULLS LAST, td.device NULLS LAST, td.status`,
	        values,
	      ),
	      Database.query(
	        `SELECT
	           td.project_id::text AS project_id,
	           p.name AS project_name,
           td.status::text AS status,
           COUNT(*)::int AS total
         FROM testing_devices td
         LEFT JOIN projects p ON p.id = td.project_id
         ${where}
         GROUP BY td.project_id, p.name, td.status
         ORDER BY p.name NULLS LAST, td.project_id NULLS LAST, td.status`,
        values,
      ),
	    ]);

	    const total = Number((totalResult.rows[0] as any)?.total ?? 0);

	    const statusDetailMap = new Map<string, {
	      status: string;
	      total: number;
	      tested_by: Array<{
	        tested_by: string | null;
	        tested_by_name: string | null;
	        total: number;
	        devices: Array<{
	          device: string | null;
	          total: number;
	        }>;
	      }>;
	    }>();

	    (byStatusResult.rows as any[]).forEach((row: any) => {
	      const statusKey = String(row?.status ?? "").trim() || "unknown";
	      statusDetailMap.set(statusKey, {
	        status: statusKey,
	        total: Number(row?.total ?? 0),
	        tested_by: [],
	      });
	    });

	    const ensureStatusDetail = (status: string) => {
	      const key = status || "unknown";
	      const existing = statusDetailMap.get(key);
	      if (existing) return existing;
	      const created = { status: key, total: 0, tested_by: [] as any[] };
	      statusDetailMap.set(key, created);
	      return created;
	    };

	    const testedByAgg = new Map<string, Map<string, { tested_by: string | null; tested_by_name: string | null; total: number; devices: Array<{ device: string | null; total: number }> }>>();
	    (byTesterStatusResult.rows as any[]).forEach((row: any) => {
	      const statusKey = String(row?.status ?? "").trim() || "unknown";
	      const detail = ensureStatusDetail(statusKey);
	      const testedById = row?.tested_by ? String(row.tested_by) : null;
	      const testedByName = row?.tested_by_name ? String(row.tested_by_name) : null;
	      const count = Number(row?.total ?? 0);

	      detail.total = Math.max(detail.total, 0);
	      const statusMap = testedByAgg.get(statusKey) ?? new Map();
	      const mapKey = testedById ?? "__unassigned__";
	      const entry = statusMap.get(mapKey) ?? { tested_by: testedById, tested_by_name: testedByName, total: 0, devices: [] };
	      entry.total += count;
	      if (!entry.tested_by_name && testedByName) entry.tested_by_name = testedByName;
	      statusMap.set(mapKey, entry);
	      testedByAgg.set(statusKey, statusMap);
	    });

	    testedByAgg.forEach((statusMap, statusKey) => {
	      const detail = ensureStatusDetail(statusKey);
	      detail.tested_by = Array.from(statusMap.values()).sort((a, b) => b.total - a.total);
	    });

	    const testerDeviceAgg = new Map<string, Map<string, Map<string, { device: string | null; total: number }>>>();
	    (byTesterDeviceStatusResult.rows as any[]).forEach((row: any) => {
	      const statusKey = String(row?.status ?? "").trim() || "unknown";
	      const testedById = row?.tested_by ? String(row.tested_by) : null;
	      const testerKey = testedById ?? "__unassigned__";
	      const device = row?.device !== undefined && row?.device !== null ? String(row.device) : null;
	      const count = Number(row?.total ?? 0);

	      const statusMap = testerDeviceAgg.get(statusKey) ?? new Map();
	      const testerMap = statusMap.get(testerKey) ?? new Map();
	      const deviceKey = device ?? "__unknown__";
	      const entry = testerMap.get(deviceKey) ?? { device, total: 0 };
	      entry.total += count;
	      testerMap.set(deviceKey, entry);
	      statusMap.set(testerKey, testerMap);
	      testerDeviceAgg.set(statusKey, statusMap);
	    });

	    testerDeviceAgg.forEach((statusMap, statusKey) => {
	      const detail = ensureStatusDetail(statusKey);
	      const byTester = new Map(detail.tested_by.map((t) => [(t.tested_by ?? "__unassigned__"), t] as const));
	      statusMap.forEach((testerMap, testerKey) => {
	        const tester = byTester.get(testerKey);
	        if (!tester) return;
	        tester.devices = Array.from(testerMap.values()).sort((a, b) => b.total - a.total);
	      });
	      detail.tested_by = Array.from(byTester.values());
	    });

	    const byStatus = Array.from(statusDetailMap.values());

	    const byProjectMap = new Map<string, {
	      project_id: string | null;
	      project_name: string | null;
      total: number;
      byStatus: Record<string, number>;
    }>();

	    (byProjectStatusResult.rows as any[]).forEach((row: any) => {
      const projectId = row?.project_id ? String(row.project_id) : null;
      const mapKey = projectId ?? "__unassigned__";
      const entry = byProjectMap.get(mapKey) ?? {
        project_id: projectId,
        project_name: row?.project_name ? String(row.project_name) : null,
        total: 0,
        byStatus: {},
      };

      const statusKey = String(row?.status ?? "").trim() || "unknown";
      const count = Number(row?.total ?? 0);
      entry.byStatus[statusKey] = (entry.byStatus[statusKey] ?? 0) + count;
      entry.total += count;
      if (!entry.project_name && row?.project_name) {
        entry.project_name = String(row.project_name);
      }
      byProjectMap.set(mapKey, entry);
	    });

	    const byProject = Array.from(byProjectMap.values()).sort((a, b) => b.total - a.total);

	    return {
	      total,
	      byStatus,
	      byProject,
	    };
	  };

  return {
    findById,
    create,
    updateById,
    deleteById,
    list,
    getSummary,
  };
};

export default makeTestingDeviceModel;
