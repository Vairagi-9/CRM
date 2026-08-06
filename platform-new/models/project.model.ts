import type {
  CreateProjectInput,
  Project,
  ProjectAssignedUser,
  ProjectContact,
  ProjectFilters,
  ProjectPriorityValue,
  ProjectTimeline,
  UpdateProjectInput,
} from "../types";

const ALLOWED_SORT_COLUMNS = new Set([
  "created_at",
  "updated_at",
  "name",
  "priority",
  "commissioning_date",
  "commissioning_invoice_email_sent",
]);

const PROJECT_DETAIL_CACHE_TTL = 150;
const PROJECT_LIST_CACHE_TTL = 150;
const PROJECT_DETAIL_CACHE_VERSION = "v2";

const PROJECT_BASE_QUERY = `
  FROM projects p
  LEFT JOIN stages s ON s.id = p.stage_id AND s.is_active = true
  LEFT JOIN companies c ON c.id = p.company_id
  LEFT JOIN users cb ON cb.id = p.created_by
  LEFT JOIN users ub ON ub.id = p.updated_by
  LEFT JOIN users au ON au.id = ANY(p.assigned_to) AND au.is_active = true
  LEFT JOIN contacts ct ON ct.id = ANY(p.contacts_id)
  LEFT JOIN project_types pt ON pt.id = p.project_type_id
  LEFT JOIN project_types pst ON pst.id = p.project_subtype_id
`;

const PROJECT_GROUP_BY = `
  GROUP BY
    p.id, p.name, p.description, p.state, p.city, p.ac_capacity, p.dc_capacity, p.epc, p.is_active, p.commissioning_date, p.commissioning_invoice_email_sent,
    p.files, p.certificate, p.timeline, p.priority, p.created_at,
    p.updated_at, p.project_type_id, p.project_subtype_id, p.stage_id, p.stage_ids, p.company_id, p.created_by, p.updated_by,
    s.name, c.name, c.logo, cb.full_name, cb.avatar_url, ub.full_name,
    pt.name, pst.name
`;

const UPDATEABLE_FIELDS = {
  name: "name",
  description: "description",
  state: "state",
  city: "city",
  ac_capacity: "ac_capacity",
  dc_capacity: "dc_capacity",
  epc: "epc",
  company_id: "company_id",
  contacts_id: "contacts_id",
  stage_id: "stage_id",
  stage_ids: "stage_ids",
  commissioning_date: "commissioning_date",
  commissioning_invoice_email_sent: "commissioning_invoice_email_sent",
  assigned_to: "assigned_to",
  files: "files",
  certificate: "certificate",
  timeline: "timeline",
  priority: "priority",
  project_type_id: "project_type_id",
  project_subtype_id: "project_subtype_id",
} as const;

type UpdatableField = keyof typeof UPDATEABLE_FIELDS;
type ProjectModelUpdateInput = Omit<UpdateProjectInput, "stage_id"> & {
  stage_id?: string | null;
  stage_ids?: any;
  timeline?: ProjectTimeline;
  commissioning_date?: Date | null;
  commissioning_invoice_email_sent?: boolean;
};

const makeProjectModel = ({
  Database,
  uuidv7,
  cacheGet,
  cacheSet,
  cacheDel,
  cacheDelByPattern,
}: any) => {
  const columnExistsCache = new Map<string, boolean>();

  const normalizeArray = <T>(value: unknown): T[] =>
    Array.isArray(value) ? value : [];

  const hasColumn = async (tableName: string, columnName: string) => {
    const cacheKey = `${tableName}.${columnName}`;
    const cached = columnExistsCache.get(cacheKey);
    if (cached !== undefined) {
      return cached;
    }

    const result = await Database.query(
      `SELECT EXISTS (
         SELECT 1
         FROM information_schema.columns
         WHERE table_schema = 'public'
           AND table_name = $1
           AND column_name = $2
       ) AS exists`,
      [tableName, columnName],
    );

    const exists = Boolean(result.rows[0]?.exists);
    columnExistsCache.set(cacheKey, exists);
    return exists;
  };

  const getProjectSelectColumns = async () => {
    const [hasContactName, hasContactFirstName] = await Promise.all([
      hasColumn("contacts", "name"),
      hasColumn("contacts", "first_name"),
    ]);

    const contactNameExpression = hasContactName
      ? hasContactFirstName
        ? "COALESCE(ct.name, ct.first_name)"
        : "ct.name"
      : hasContactFirstName
        ? "ct.first_name"
        : "NULL::text";

    return `
      p.id,
      p.name,
      p.description,
      p.state,
      p.city,
      p.ac_capacity,
      p.dc_capacity,
      p.epc,
      p.is_active,
      p.commissioning_date,
      p.commissioning_invoice_email_sent,
      p.files,
      p.certificate,
      p.timeline,
      p.priority,
      p.created_at,
      p.updated_at,
      p.project_type_id,
      p.project_subtype_id,
      pt.name AS project_type_name,
      pst.name AS project_subtype_name,
      p.stage_id,
      CASE 
        WHEN p.stage_id IS NOT NULL THEN s.name
        WHEN p.stage_ids IS NOT NULL AND jsonb_array_length(p.stage_ids) > 0 
             AND NOT EXISTS (
               SELECT 1 
               FROM jsonb_array_elements(p.stage_ids) elem 
               WHERE (elem->>'is_active')::boolean = true
             ) THEN 'Completed'
        ELSE NULL
      END AS stage_name,
      p.stage_ids,
      COALESCE(
        (
          SELECT JSON_AGG(
            JSONB_BUILD_OBJECT(
              'id', st.id,
              'name', st.name,
              'order_number', st.order_number
            )
          )
          FROM stages st
          WHERE EXISTS (
            SELECT 1 
            FROM jsonb_array_elements(COALESCE(p.stage_ids, '[]'::jsonb)) elem 
            WHERE (elem->>'stage_id')::uuid = st.id AND (elem->>'is_active')::boolean = true
          ) AND st.is_active = true
        ),
        '[]'::json
      ) AS stages,
      p.company_id,
      c.name AS company_name,
      c.logo AS company_logo,
      p.created_by,
      cb.full_name AS created_by_name,
      cb.avatar_url AS created_by_avatar_url,
      p.updated_by,
      ub.full_name AS updated_by_name,
      COALESCE(
        JSON_AGG(
          DISTINCT JSONB_BUILD_OBJECT(
            'id', au.id,
            'full_name', au.full_name,
            'designation', au.designation,
            'avatar_url', au.avatar_url
          )
        ) FILTER (WHERE au.id IS NOT NULL),
        '[]'
      ) AS assigned_to,
      COALESCE(
        JSON_AGG(
          DISTINCT JSONB_BUILD_OBJECT(
            'id', ct.id,
            'name', ${contactNameExpression},
            'designation', ct.designation,
            'emails', ct.emails,
            'phone_numbers', ct.phone_numbers
          )
        ) FILTER (WHERE ct.id IS NOT NULL),
        '[]'
      ) AS contacts
    `;
  };

  const getProjectCacheKey = (id: string) =>
    `project:detail:${PROJECT_DETAIL_CACHE_VERSION}:${id}`;

  const getProjectListCacheKey = (filters: ProjectFilters) => {
    const requestedSortBy =
      typeof filters.sortBy === "string" ? filters.sortBy : undefined;
    const sortBy =
      requestedSortBy && ALLOWED_SORT_COLUMNS.has(requestedSortBy)
        ? requestedSortBy
        : "created_at";
    const sortOrder = filters.sortOrder === "asc" ? "asc" : "desc";
    const limit = Math.min(filters.limit ?? 20, 5000);
    const page = Math.max(filters.page ?? 1, 1);

    return `project:list:${JSON.stringify({
      search: filters.search ?? null,
      project_name_search: filters.project_name_search ?? null,
      stage_id: filters.stage_id ?? null,
      priority: filters.priority ?? null,
      company_id: filters.company_id ?? null,
      state: filters.state ?? null,
      city: filters.city ?? null,
      ac_capacity: filters.ac_capacity ?? null,
      dc_capacity: filters.dc_capacity ?? null,
      epc: filters.epc ?? null,
      created_by: filters.created_by ?? null,
      updated_by: filters.updated_by ?? null,
      created_period: filters.created_period ?? null,
      created_at_from: filters.created_at_from ?? null,
      created_at_to: filters.created_at_to ?? null,
      updated_at_from: filters.updated_at_from ?? null,
      updated_at_to: filters.updated_at_to ?? null,
      assigned_to: filters.assigned_to ?? null,
      page,
      limit,
      sortBy,
      sortOrder,
      visibility_user_id: filters.visibility_user_id ?? null,
      visibility_scope: filters.visibility_scope ?? null,
    })}`;
  };

  const invalidateCompanyProjectCaches = async (
    ...companyIds: Array<string | null | undefined>
  ) => {
    const uniqueCompanyIds = Array.from(
      new Set(companyIds.filter((companyId): companyId is string => Boolean(companyId))),
    );

    await Promise.all([
      ...uniqueCompanyIds.map((companyId) => cacheDel(`company:${companyId}`)),
      cacheDelByPattern("companies:list:*"),
    ]);
  };

  const mapRow = (row: Record<string, any>): Project => row as any;

  const buildWhereClause = (filters: ProjectFilters) => {
    const conditions: string[] = ["p.is_active = true"];
    const values: unknown[] = [];
    let index = 1;

    if (filters.search) {
      conditions.push(`(p.name ILIKE $${index} OR COALESCE(p.epc, '') ILIKE $${index})`);
      values.push(`%${filters.search}%`);
      index++;
    }

    if (filters.project_name_search) {
      conditions.push(`p.name ILIKE $${index}`);
      values.push(`%${filters.project_name_search}%`);
      index++;
    }

    if (filters.stage_id) {
      conditions.push(`(
        EXISTS (
          SELECT 1 
          FROM jsonb_array_elements(COALESCE(p.stage_ids, '[]'::jsonb)) elem 
          WHERE (elem->>'stage_id')::uuid = $${index} AND (elem->>'is_active')::boolean = true
        )
        OR (
          (p.stage_ids IS NULL OR jsonb_array_length(p.stage_ids) = 0)
          AND p.stage_id = $${index}
        )
      )`);
      values.push(filters.stage_id);
      index++;
    }

    if (filters.priority) {
      conditions.push(`p.priority = $${index}`);
      values.push(filters.priority);
      index++;
    }

    if (filters.company_id) {
      conditions.push(`p.company_id = $${index}`);
      values.push(filters.company_id);
      index++;
    }

    if (filters.state) {
      conditions.push(`LOWER(p.state) = LOWER($${index})`);
      values.push(filters.state.trim());
      index++;
    }

    if (filters.city) {
      conditions.push(`LOWER(p.city) = LOWER($${index})`);
      values.push(filters.city.trim());
      index++;
    }

    if (filters.ac_capacity) {
      conditions.push(`LOWER(COALESCE(p.ac_capacity, '')) = LOWER($${index})`);
      values.push(filters.ac_capacity.trim());
      index++;
    }

    if (filters.dc_capacity) {
      conditions.push(`LOWER(COALESCE(p.dc_capacity, '')) = LOWER($${index})`);
      values.push(filters.dc_capacity.trim());
      index++;
    }

    if (filters.epc) {
      conditions.push(`COALESCE(p.epc, '') ILIKE $${index}`);
      values.push(`%${filters.epc.trim()}%`);
      index++;
    }

    if (filters.created_by) {
      conditions.push(`p.created_by = $${index}`);
      values.push(filters.created_by);
      index++;
    }

    if (filters.updated_by) {
      conditions.push(`p.updated_by = $${index}`);
      values.push(filters.updated_by);
      index++;
    }

    if (filters.created_period === "this_week") {
      conditions.push(`
        p.created_at >= date_trunc('week', CURRENT_DATE)
        AND p.created_at < (date_trunc('week', CURRENT_DATE) + interval '1 week')
      `);
    }

    if (filters.created_period === "this_month") {
      conditions.push(`
        p.created_at >= date_trunc('month', CURRENT_DATE)
        AND p.created_at < (date_trunc('month', CURRENT_DATE) + interval '1 month')
      `);
    }

    if (filters.created_at_from) {
      conditions.push(`p.created_at::date >= $${index}::date`);
      values.push(filters.created_at_from);
      index++;
    }

    if (filters.created_at_to) {
      conditions.push(`p.created_at::date <= $${index}::date`);
      values.push(filters.created_at_to);
      index++;
    }

    if (filters.updated_at_from) {
      conditions.push(`p.updated_at IS NOT NULL AND p.updated_at::date >= $${index}::date`);
      values.push(filters.updated_at_from);
      index++;
    }

    if (filters.updated_at_to) {
      conditions.push(`p.updated_at IS NOT NULL AND p.updated_at::date <= $${index}::date`);
      values.push(filters.updated_at_to);
      index++;
    }

    if (filters.assigned_to) {
      conditions.push(`$${index} = ANY(p.assigned_to)`);
      values.push(filters.assigned_to);
      index++;
    }

    if (filters.visibility_user_id && filters.visibility_scope === "assigned") {
      conditions.push(`$${index} = ANY(p.assigned_to)`);
      values.push(filters.visibility_user_id);
      index++;
    }

    if (filters.visibility_user_id && filters.visibility_scope === "own") {
      conditions.push(`p.created_by = $${index}`);
      values.push(filters.visibility_user_id);
      index++;
    }

    if (
      filters.visibility_user_id &&
      filters.visibility_scope === "assigned_or_own"
    ) {
      conditions.push(
        `($${index} = ANY(p.assigned_to) OR p.created_by = $${index})`,
      );
      values.push(filters.visibility_user_id);
      index++;
    }

    return {
      whereClause: `WHERE ${conditions.join(" AND ")}`,
      values,
      nextIndex: index,
    };
  };

  const findById = async (id: string): Promise<Project | null> => {
    const cacheKey = getProjectCacheKey(id);
    const cachedProject = await cacheGet(cacheKey);
    if (cachedProject) return cachedProject;
    const projectSelectColumns = await getProjectSelectColumns();

    const result = await Database.query(
      `SELECT ${projectSelectColumns}
       ${PROJECT_BASE_QUERY}
       WHERE p.id = $1 AND p.is_active = true
       ${PROJECT_GROUP_BY}`,
      [id],
    );

    if (!result.rows[0]) return null;

    const project = mapRow(result.rows[0]);
    await cacheSet(cacheKey, project, PROJECT_DETAIL_CACHE_TTL);
    return project;
  };

  const create = async (
    data: CreateProjectInput & {
      created_by: string;
      created_at?: Date;
      stage_id?: string;
      stage_ids?: any;
      timeline: ProjectTimeline;
      commissioning_date?: Date | null;
      commissioning_invoice_email_sent?: boolean;
    },
  ): Promise<Project | null> => {
    const id = uuidv7();
    const now = data.created_at ?? new Date();

    let stageIdsJson: any[] = [];
    let inputStageIds = data.stage_ids;
    if (typeof inputStageIds === 'string') {
      try {
        inputStageIds = JSON.parse(inputStageIds);
      } catch {
        inputStageIds = [];
      }
    }

    if (Array.isArray(inputStageIds)) {
      stageIdsJson = inputStageIds.map((item: any) => {
        if (typeof item === 'object' && item !== null && 'stage_id' in item) {
          return item;
        }
        return { stage_id: String(item), is_active: false };
      });
    } else if (data.stage_id) {
      stageIdsJson = [{ stage_id: data.stage_id, is_active: true }];
    }

    if (stageIdsJson.length > 0 && !stageIdsJson.some((s) => s.is_active)) {
      stageIdsJson[0].is_active = true;
    }

    const activeStageObj = stageIdsJson.find((s) => s.is_active);
    const stageId = activeStageObj ? activeStageObj.stage_id : (data.stage_id || null);

    const result = await Database.query(
      `INSERT INTO projects (
        id, name, description, state, city, ac_capacity, dc_capacity, epc,
        company_id, contacts_id, stage_id, stage_ids, is_active, commissioning_date, commissioning_invoice_email_sent,
        project_type_id, project_subtype_id, assigned_to, files, certificate, timeline, priority, created_by, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8,
        $9, $10, $11, $12, $13, $14, $15, $16, $17,
        $18, $19, $20, $21, $22, $23, $24, $25
      )
      RETURNING id`,
      [
        id,
        data.name,
        data.description ?? null,
        data.state?.trim() || null,
        data.city?.trim() || null,
        data.ac_capacity ?? null,
        data.dc_capacity ?? null,
        data.epc?.trim() || null,
        data.company_id,
        data.contacts_id ?? [],
        stageId,
        JSON.stringify(stageIdsJson),
        data.is_active ?? true,
        data.commissioning_date ?? null,
        data.commissioning_invoice_email_sent ?? false,
        data.project_type_id ?? null,
        data.project_subtype_id ?? null,
        Array.from(new Set([data.created_by, ...(data.assigned_to ?? [])])),
        data.files ?? [],
        data.certificate ?? [],
        data.timeline,
        data.priority ?? "medium",
        data.created_by,
        now,
        null,
      ],
    );

    if (!result.rows[0]) return null;

    await Promise.all([
      cacheDelByPattern("project:list:*"),
      invalidateCompanyProjectCaches(data.company_id),
    ]);
    return findById(result.rows[0].id);
  };

  const update = async (
    id: string,
    data: ProjectModelUpdateInput,
    updatedBy: string,
  ): Promise<Project | null> => {
    const finalData = { ...data };
    if (data.stage_ids !== undefined) {
      const currentProj = await findById(id);
      const currentStageIdsJson = Array.isArray(currentProj?.stage_ids) ? currentProj.stage_ids : [];

      // Build active map from existing JSONB stage_ids
      const currentActiveMap = new Map<string, boolean>();
      for (const item of currentStageIdsJson) {
        if (item && item.stage_id) {
          currentActiveMap.set(item.stage_id, !!item.is_active);
        }
      }

      // Also use the canonical stage_id column as a fallback source of truth.
      // This handles legacy projects where stage_ids JSONB was not previously set,
      // and prevents newly-added stages from being treated as active.
      const canonicalActiveStageId = currentProj?.stage_id ?? null;
      if (canonicalActiveStageId && !currentActiveMap.has(canonicalActiveStageId)) {
        currentActiveMap.set(canonicalActiveStageId, true);
      }

      let inputStageIds = data.stage_ids;
      if (typeof inputStageIds === 'string') {
        try {
          inputStageIds = JSON.parse(inputStageIds);
        } catch {
          inputStageIds = [];
        }
      }

      let nextStageIdsJson: any[] = [];
      if (Array.isArray(inputStageIds)) {
        nextStageIdsJson = inputStageIds.map((item: any) => {
          if (typeof item === 'object' && item !== null && 'stage_id' in item) {
            return item;
          }
          const sId = String(item);
          // Only mark a stage as active if it was already active in the current state.
          // Newly added stages (not in currentActiveMap) stay inactive by default.
          const is_active = currentActiveMap.get(sId) ?? false;
          return { stage_id: sId, is_active };
        });
      }

      // Extract completed stage IDs from timeline history to check if all stages are completed.
      const timelineEntries = Array.isArray((data.timeline as any)?.timeline)
        ? (data.timeline as any).timeline
        : Array.isArray((data.timeline as any)?.history)
          ? (data.timeline as any).history
          : Array.isArray((currentProj as any)?.timeline?.timeline)
            ? (currentProj as any).timeline.timeline
            : Array.isArray((currentProj as any)?.timeline?.history)
              ? (currentProj as any).timeline.history
              : [];

      const completedStageIds = new Set<string>();
      const latestEntries = new Map<string, any>();
      for (const entry of timelineEntries) {
        if (entry?.stage_id) {
          latestEntries.set(entry.stage_id, entry);
        }
      }
      for (const [stageId, entry] of latestEntries.entries()) {
        if (entry?.actual_end_date) {
          completedStageIds.add(stageId);
        }
      }

      // If no stage is active, activate the first uncompleted stage.
      // If all stages are completed, do not force any stage to be active.
      if (nextStageIdsJson.length > 0 && !nextStageIdsJson.some((s) => s.is_active)) {
        const firstUncompletedIdx = nextStageIdsJson.findIndex(
          (s) => !completedStageIds.has(s.stage_id)
        );
        if (firstUncompletedIdx !== -1) {
          const activatedStageId = nextStageIdsJson[firstUncompletedIdx].stage_id;
          nextStageIdsJson[firstUncompletedIdx].is_active = true;

          // Also set the actual_start_date for this fallback-activated stage in the timeline!
          const nowIso = new Date().toISOString();
          const updatedEntries = [...timelineEntries];
          const entryIndexFromEnd = [...updatedEntries]
            .reverse()
            .findIndex((e: any) => e?.stage_id === activatedStageId);
          const entryIndex = entryIndexFromEnd === -1
            ? -1
            : updatedEntries.length - 1 - entryIndexFromEnd;

          if (entryIndex === -1) {
            updatedEntries.push({
              stage_id: activatedStageId,
              stage_name: nextStageIdsJson[firstUncompletedIdx].stage_name || "Stage",
              expected_start_date: null,
              expected_end_date: null,
              actual_start_date: nowIso,
              actual_end_date: null,
              changed_by: updatedBy,
              changed_at: nowIso,
            });
          } else {
            updatedEntries[entryIndex] = {
              ...updatedEntries[entryIndex],
              actual_start_date: updatedEntries[entryIndex].actual_start_date ?? nowIso,
              actual_end_date: null,
              changed_by: updatedBy,
              changed_at: nowIso,
            };
          }

          finalData.timeline = {
            timeline: updatedEntries,
          } as any;
        }
      }

      const activeStageObj = nextStageIdsJson.find((s) => s.is_active);
      finalData.stage_id = activeStageObj ? activeStageObj.stage_id : null;
      finalData.stage_ids = JSON.stringify(nextStageIdsJson) as any;
    } else if (data.stage_id !== undefined) {
      const currentProj = await findById(id);
      let currentStageIdsJson = Array.isArray(currentProj?.stage_ids) ? currentProj.stage_ids : [];

      currentStageIdsJson = currentStageIdsJson.map((s: any) => ({
        ...s,
        is_active: s.stage_id === data.stage_id,
      }));

      if (!currentStageIdsJson.some((s: any) => s.stage_id === data.stage_id) && data.stage_id) {
        currentStageIdsJson.push({ stage_id: data.stage_id, is_active: true });
      }

      finalData.stage_id = data.stage_id;
      finalData.stage_ids = JSON.stringify(currentStageIdsJson) as any;
    }

    const fields: string[] = [];
    const values: unknown[] = [];
    let index = 1;

    const existingCompanyResult = await Database.query(
      `SELECT company_id
       FROM projects
       WHERE id = $1 AND is_active = true`,
      [id],
    );
    const previousCompanyId =
      (existingCompanyResult.rows[0] as { company_id?: string | null } | undefined)
        ?.company_id ?? null;

    for (const key of Object.keys(UPDATEABLE_FIELDS) as UpdatableField[]) {
      const value = finalData[key as keyof ProjectModelUpdateInput];
      if (value !== undefined) {
        fields.push(`${UPDATEABLE_FIELDS[key]} = $${index}`);
        values.push(value);
        index++;
      }
    }

    if (!fields.length) return null;

    fields.push(`updated_at = $${index}`);
    values.push(new Date());
    index++;

    fields.push(`updated_by = $${index}`);
    values.push(updatedBy);
    index++;

    values.push(id);

    const result = await Database.query(
      `UPDATE projects
       SET ${fields.join(", ")}
       WHERE id = $${index} AND is_active = true
       RETURNING id`,
      values,
    );

    if (!result.rows[0]) return null;

    await Promise.all([
      cacheDel(getProjectCacheKey(id)),
      cacheDelByPattern("project:list:*"),
      invalidateCompanyProjectCaches(previousCompanyId, data.company_id),
    ]);
    return findById(result.rows[0].id);
  };

  const softDelete = async (
    id: string,
    updatedBy: string,
  ): Promise<boolean> => {
    const result = await Database.query(
      `UPDATE projects
       SET is_active = false,
           updated_at = $2,
           updated_by = $3
       WHERE id = $1 AND is_active = true
       RETURNING id, company_id`,
      [id, new Date(), updatedBy],
    );

    if (!result.rows[0]) return false;

    await Promise.all([
      cacheDel(getProjectCacheKey(id)),
      cacheDelByPattern("project:list:*"),
      invalidateCompanyProjectCaches(result.rows[0].company_id),
    ]);
    return true;
  };

  const findAll = async (
    filters: ProjectFilters = {},
  ): Promise<{ projects: Project[]; total: number }> => {
    const cacheKey = getProjectListCacheKey(filters);
    const cachedProjects = await cacheGet(cacheKey);
    if (cachedProjects) return cachedProjects;
    const projectSelectColumns = await getProjectSelectColumns();

    const { whereClause, values, nextIndex } = buildWhereClause(filters);
    const requestedSortBy =
      typeof filters.sortBy === "string" ? filters.sortBy : undefined;
    const sortBy =
      requestedSortBy && ALLOWED_SORT_COLUMNS.has(requestedSortBy)
        ? requestedSortBy
        : "created_at";
    const sortOrder = filters.sortOrder === "asc" ? "ASC" : "DESC";
    const limit = Math.min(filters.limit ?? 20, 5000);
    const page = Math.max(filters.page ?? 1, 1);
    const offset = (page - 1) * limit;

    const [countResult, dataResult] = await Promise.all([
      Database.query(
        `SELECT COUNT(DISTINCT p.id)::int AS total
         FROM projects p
         ${whereClause}`,
        values,
      ),
      Database.query(
        `SELECT ${projectSelectColumns}
         ${PROJECT_BASE_QUERY}
         ${whereClause}
         ${PROJECT_GROUP_BY}
         ORDER BY p.${sortBy} ${sortOrder}
         LIMIT $${nextIndex} OFFSET $${nextIndex + 1}`,
        [...values, limit, offset],
      ),
    ]);

    const payload = {
      projects: dataResult.rows.map(mapRow),
      total: countResult.rows[0]?.total ?? 0,
    };

    await cacheSet(cacheKey, payload, PROJECT_LIST_CACHE_TTL);
    return payload;
  };

  const findBoardProjects = async (
    filters: ProjectFilters = {},
  ): Promise<{ projects: Project[]; total: number }> => {
    const projectSelectColumns = await getProjectSelectColumns();
    const { whereClause, values } = buildWhereClause(filters);

    const [countResult, dataResult] = await Promise.all([
      Database.query(
        `SELECT COUNT(DISTINCT p.id)::int AS total
         ${PROJECT_BASE_QUERY}
         ${whereClause}`,
        values,
      ),
      Database.query(
        `SELECT ${projectSelectColumns}
         ${PROJECT_BASE_QUERY}
         ${whereClause}
         ${PROJECT_GROUP_BY}
         ORDER BY p.created_at DESC`,
        values,
      ),
    ]);

    return {
      projects: dataResult.rows.map(mapRow),
      total: countResult.rows[0]?.total ?? 0,
    };
  };

  const assignUsers = async (
    id: string,
    userIds: string[],
    updatedBy: string,
  ): Promise<Project | null> => {
    const result = await Database.query(
      `UPDATE projects
       SET assigned_to = ARRAY(
             SELECT DISTINCT unnest(COALESCE(assigned_to, '{}'::uuid[]) || $2::uuid[])
           ),
           updated_at = $3,
           updated_by = $4
       WHERE id = $1 AND is_active = true
       RETURNING id`,
      [id, userIds, new Date(), updatedBy],
    );

    if (!result.rows[0]) return null;

    await cacheDel(getProjectCacheKey(id));
    await cacheDelByPattern("project:list:*");
    return findById(result.rows[0].id);
  };

  const unassignUser = async (
    id: string,
    userId: string,
    updatedBy: string,
  ): Promise<Project | null> => {
    const result = await Database.query(
      `UPDATE projects
       SET assigned_to = array_remove(assigned_to, $2::uuid),
           updated_at = $3,
           updated_by = $4
       WHERE id = $1 AND is_active = true
       RETURNING id`,
      [id, userId, new Date(), updatedBy],
    );

    if (!result.rows[0]) return null;

    await cacheDel(getProjectCacheKey(id));
    await cacheDelByPattern("project:list:*");
    return findById(result.rows[0].id);
  };

  const getAssignees = async (
    id: string,
  ): Promise<{ assigned_to: ProjectAssignedUser[] } | null> => {
    const result = await Database.query(
      `SELECT
         COALESCE(
           JSON_AGG(
             JSONB_BUILD_OBJECT(
               'id', u.id,
               'full_name', u.full_name,
               'designation', u.designation
             )
           ) FILTER (WHERE u.id IS NOT NULL),
           '[]'
         ) AS assigned_to
       FROM projects p
       LEFT JOIN users u ON u.id = ANY(p.assigned_to) AND u.is_active = true
       WHERE p.id = $1 AND p.is_active = true
       GROUP BY p.id`,
      [id],
    );

    if (!result.rows[0]) return null;
    return {
      assigned_to: normalizeArray<ProjectAssignedUser>(
        result.rows[0].assigned_to,
      ),
    };
  };

  return {
    create,
    findById,
    update,
    softDelete,
    findAll,
    findBoardProjects,
    assignUsers,
    unassignUser,
    getAssignees,
  };
};

export default makeProjectModel;
