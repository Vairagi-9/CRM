import type {
  CreateStageDefaultActivityInput,
  CreateStageInput,
  Stage,
  StageDefaultActivityTemplate,
  UpdateStageDefaultActivityInput,
  UpdateStageInput,
} from "../types";

const normalizeDefaultActivities = (value: unknown): StageDefaultActivityTemplate[] => {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => {
      if (typeof item === "string") {
        try {
          const parsed = JSON.parse(item) as Record<string, unknown>;
          return parsed;
        } catch {
          return null;
        }
      }

      if (item && typeof item === "object") {
        return item as Record<string, unknown>;
      }

      return null;
    })
    .filter((item): item is Record<string, unknown> => !!item)
    .map((item): StageDefaultActivityTemplate => ({
      id: String(item.id ?? ""),
      name: String(item.name ?? ""),
      description: item.description ? String(item.description) : "",
      priority:
        item.priority === "low" || item.priority === "high" || item.priority === "medium"
          ? item.priority
          : "medium",
      expected_time:
        typeof item.expected_time === "number" && Number.isFinite(item.expected_time)
          ? item.expected_time
          : item.expected_time == null
            ? null
            : Number(item.expected_time) || null,
    }))
    .filter((item) => item.id && item.name);
};

const mapStageRow = (row: Record<string, unknown>): Stage => ({
  id: String(row.id ?? ""),
  name: String(row.name ?? ""),
  order_number:
    typeof row.order_number === "number"
      ? row.order_number
      : Number(row.order_number) || 0,
  is_active: Boolean(row.is_active),
  default_activities: normalizeDefaultActivities(row.default_activities),
});

const clampOrderNumber = (orderNumber: number, max: number) =>
  Math.min(Math.max(orderNumber, 1), max);

const makeStageModel = ({ Database, uuidv7, cacheDelByPattern }: any) => {
  const getDefaultActivitiesColumnMetadata = async (transaction?: any) => {
    const result = await Database.query(
      `SELECT data_type, udt_name
       FROM information_schema.columns
       WHERE table_schema = 'public'
         AND table_name = 'stages'
         AND column_name = 'default_activities'
       LIMIT 1`,
      [],
      transaction,
    );

    return result.rows[0] as
      | {
          data_type?: string;
          udt_name?: string;
        }
      | undefined;
  };

  const persistDefaultActivities = async (
    stageId: string,
    activities: StageDefaultActivityTemplate[],
    transaction: any,
  ) => {
    const columnMetadata = await getDefaultActivitiesColumnMetadata(transaction);
    const isTextArray =
      columnMetadata?.data_type === "ARRAY" && columnMetadata?.udt_name === "_text";

    if (isTextArray) {
      await Database.query(
        `UPDATE stages
         SET default_activities = $2::text[]
         WHERE id = $1
           AND is_active = true`,
        [stageId, activities.map((item) => JSON.stringify(item))],
        transaction,
      );
      return;
    }

    await Database.query(
      `UPDATE stages
       SET default_activities = $2::jsonb
       WHERE id = $1
         AND is_active = true`,
      [stageId, JSON.stringify(activities)],
      transaction,
    );
  };

  const clearProjectCaches = async () => {
    await Promise.all([
      cacheDelByPattern("project:list:*"),
      cacheDelByPattern("project:detail:*"),
    ]);
  };

  const findByIdInternal = async (
    id: string,
    includeInactive: boolean = false,
    transaction?: any,
  ): Promise<Stage | null> => {
    const result = await Database.query(
      `SELECT id, name, order_number, is_active, default_activities
       FROM stages
       WHERE id = $1
         ${includeInactive ? "" : "AND is_active = true"}
       LIMIT 1`,
      [id],
      transaction,
    );

    if (!result.rows[0]) return null;

    return mapStageRow(result.rows[0]);
  };

  const findAllInternal = async (
    includeInactive: boolean = false,
    transaction?: any,
  ): Promise<Stage[]> => {
    const result = await Database.query(
      `SELECT id, name, order_number, is_active, default_activities
       FROM stages
       ${includeInactive ? "" : "WHERE is_active = true"}
       ORDER BY is_active DESC, order_number ASC, name ASC`,
      [],
      transaction,
    );

    return result.rows.map(mapStageRow);
  };

  const findByNameInternal = async (
    name: string,
    transaction?: any,
  ): Promise<Stage | null> => {
    const result = await Database.query(
      `SELECT id, name, order_number, is_active, default_activities
       FROM stages
       WHERE LOWER(name) = LOWER($1)
         AND is_active = true
       LIMIT 1`,
      [name.trim()],
      transaction,
    );

    if (!result.rows[0]) return null;

    return mapStageRow(result.rows[0]);
  };

  const getActiveStageCount = async (transaction?: any): Promise<number> => {
    const result = await Database.query(
      `SELECT COUNT(*)::int AS total
       FROM stages
       WHERE is_active = true`,
      [],
      transaction,
    );

    return (result.rows[0]?.total as number | undefined) ?? 0;
  };

  const countActiveProjectReferences = async (
    stageId: string,
    transaction?: any,
  ): Promise<number> => {
    const result = await Database.query(
      `SELECT COUNT(DISTINCT p.id)::int AS total
       FROM projects p
       WHERE p.is_active = true
         AND (
           p.stage_id = $1
           OR EXISTS (
             SELECT 1
             FROM jsonb_array_elements(
               CASE
                 WHEN jsonb_typeof(p.timeline->'timeline') = 'array'
                   THEN p.timeline->'timeline'
                 WHEN jsonb_typeof(p.timeline->'history') = 'array'
                   THEN p.timeline->'history'
                 ELSE '[]'::jsonb
               END
             ) AS timeline_entry
             WHERE timeline_entry->>'stage_id' = $1::text
           )
         )`,
      [stageId],
      transaction,
    );

    return (result.rows[0]?.total as number | undefined) ?? 0;
  };

  const findById = (id: string) => findByIdInternal(id);

  const findAll = (includeInactive: boolean = false) =>
    findAllInternal(includeInactive);

  const findByName = (name: string) => findByNameInternal(name);

  const findFirstActive = async (): Promise<Stage | null> => {
    const result = await Database.query(
      `SELECT id, name, order_number, is_active, default_activities
       FROM stages
       WHERE is_active = true
       ORDER BY order_number ASC, name ASC
       LIMIT 1`,
    );

    if (!result.rows[0]) return null;

    return mapStageRow(result.rows[0]);
  };

  const create = async (data: CreateStageInput): Promise<Stage | null> => {
    const transaction = await Database.beginTransaction();

    try {
      const activeStageCount = await getActiveStageCount(transaction);
      const orderNumber = clampOrderNumber(
        data.order_number ?? activeStageCount + 1,
        activeStageCount + 1,
      );

      await Database.query(
        `UPDATE stages
         SET order_number = order_number + 1
         WHERE is_active = true
           AND order_number >= $1`,
        [orderNumber],
        transaction,
      );

      const id = uuidv7();
      const result = await Database.query(
        `INSERT INTO stages (id, name, order_number, is_active)
         VALUES ($1, $2, $3, true)
         RETURNING id`,
        [id, data.name.trim(), orderNumber],
        transaction,
      );

      await Database.commitTransaction(transaction);
      await clearProjectCaches();

      if (!result.rows[0]) return null;

      return findById(result.rows[0].id as string);
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }
  };

  const update = async (
    id: string,
    data: UpdateStageInput,
  ): Promise<Stage | null> => {
    const transaction = await Database.beginTransaction();

    try {
      const existing = await findByIdInternal(id, true, transaction);
      if (!existing || !existing.is_active) {
        await Database.rollbackTransaction(transaction);
        return null;
      }

      let targetOrderNumber = existing.order_number;
      if (data.order_number !== undefined) {
        const activeStageCount = await getActiveStageCount(transaction);
        targetOrderNumber = clampOrderNumber(data.order_number, activeStageCount);

        if (targetOrderNumber < existing.order_number) {
          await Database.query(
            `UPDATE stages
             SET order_number = order_number + 1
             WHERE is_active = true
               AND id <> $1
               AND order_number >= $2
               AND order_number < $3`,
            [id, targetOrderNumber, existing.order_number],
            transaction,
          );
        } else if (targetOrderNumber > existing.order_number) {
          await Database.query(
            `UPDATE stages
             SET order_number = order_number - 1
             WHERE is_active = true
               AND id <> $1
               AND order_number > $2
               AND order_number <= $3`,
            [id, existing.order_number, targetOrderNumber],
            transaction,
          );
        }
      }

      const result = await Database.query(
        `UPDATE stages
         SET name = $2,
             order_number = $3
         WHERE id = $1
           AND is_active = true
         RETURNING id`,
        [id, data.name?.trim() ?? existing.name, targetOrderNumber],
        transaction,
      );

      await Database.commitTransaction(transaction);
      await clearProjectCaches();

      if (!result.rows[0]) return null;

      return findById(result.rows[0].id as string);
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }
  };

  const reorder = async (stageIds: string[]): Promise<Stage[]> => {
    const transaction = await Database.beginTransaction();

    try {
      for (let index = 0; index < stageIds.length; index += 1) {
        await Database.query(
          `UPDATE stages
           SET order_number = $2
           WHERE id = $1
             AND is_active = true`,
          [stageIds[index], index + 1],
          transaction,
        );
      }

      await Database.commitTransaction(transaction);
      await clearProjectCaches();

      return findAll();
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }
  };

  const softDelete = async (id: string): Promise<boolean> => {
    const transaction = await Database.beginTransaction();

    try {
      const existing = await findByIdInternal(id, true, transaction);
      if (!existing || !existing.is_active) {
        await Database.rollbackTransaction(transaction);
        return false;
      }

      const result = await Database.query(
        `UPDATE stages
         SET is_active = false
         WHERE id = $1
           AND is_active = true
         RETURNING id`,
        [id],
        transaction,
      );

      if (!result.rows[0]) {
        await Database.rollbackTransaction(transaction);
        return false;
      }

      await Database.query(
        `UPDATE stages
         SET order_number = order_number - 1
         WHERE is_active = true
           AND order_number > $1`,
        [existing.order_number],
        transaction,
      );

      await Database.commitTransaction(transaction);
      await clearProjectCaches();
      return true;
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }
  };

  const listDefaultActivities = async (
    stageId: string,
  ): Promise<StageDefaultActivityTemplate[] | null> => {
    const stage = await findByIdInternal(stageId);
    if (!stage) return null;
    return normalizeDefaultActivities(stage.default_activities);
  };

  const createDefaultActivity = async (
    stageId: string,
    data: CreateStageDefaultActivityInput,
  ): Promise<StageDefaultActivityTemplate[] | null> => {
    const transaction = await Database.beginTransaction();

    try {
      const stage = await findByIdInternal(stageId, false, transaction);
      if (!stage) {
        await Database.rollbackTransaction(transaction);
        return null;
      }

      const nextActivities = [
        ...normalizeDefaultActivities(stage.default_activities),
        {
          id: uuidv7(),
          name: data.name.trim(),
          description: data.description?.trim() ?? "",
          priority: data.priority ?? "medium",
          expected_time: data.expected_time ?? null,
        },
      ];

      await persistDefaultActivities(stageId, nextActivities, transaction);

      await Database.commitTransaction(transaction);
      await clearProjectCaches();
      return nextActivities;
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }
  };

  const updateDefaultActivity = async (
    stageId: string,
    templateId: string,
    data: UpdateStageDefaultActivityInput,
  ): Promise<StageDefaultActivityTemplate[] | null> => {
    const transaction = await Database.beginTransaction();

    try {
      const stage = await findByIdInternal(stageId, false, transaction);
      if (!stage) {
        await Database.rollbackTransaction(transaction);
        return null;
      }

      const currentActivities = normalizeDefaultActivities(stage.default_activities);
      const templateIndex = currentActivities.findIndex((item) => item.id === templateId);

      if (templateIndex === -1) {
        await Database.rollbackTransaction(transaction);
        return null;
      }

      currentActivities[templateIndex] = {
        ...currentActivities[templateIndex],
        ...(data.name !== undefined ? { name: data.name.trim() } : {}),
        ...(data.description !== undefined ? { description: data.description.trim() } : {}),
        ...(data.priority !== undefined ? { priority: data.priority } : {}),
        ...(data.expected_time !== undefined ? { expected_time: data.expected_time } : {}),
      };

      await persistDefaultActivities(stageId, currentActivities, transaction);

      await Database.commitTransaction(transaction);
      await clearProjectCaches();
      return currentActivities;
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }
  };

  const deleteDefaultActivity = async (
    stageId: string,
    templateId: string,
  ): Promise<StageDefaultActivityTemplate[] | null> => {
    const transaction = await Database.beginTransaction();

    try {
      const stage = await findByIdInternal(stageId, false, transaction);
      if (!stage) {
        await Database.rollbackTransaction(transaction);
        return null;
      }

      const currentActivities = normalizeDefaultActivities(stage.default_activities);
      const nextActivities = currentActivities.filter((item) => item.id !== templateId);

      if (nextActivities.length === currentActivities.length) {
        await Database.rollbackTransaction(transaction);
        return null;
      }

      await persistDefaultActivities(stageId, nextActivities, transaction);

      await Database.commitTransaction(transaction);
      await clearProjectCaches();
      return nextActivities;
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }
  };

  return {
    findById,
    findAll,
    findByName,
    findFirstActive,
    countActiveProjectReferences,
    create,
    update,
    reorder,
    softDelete,
    listDefaultActivities,
    createDefaultActivity,
    updateDefaultActivity,
    deleteDefaultActivity,
  };
};

export default makeStageModel;
