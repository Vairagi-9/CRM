const getExpensePdfUsecase = ({
  getExpenseByIdUsecase,
  projectModel,
  generateExpensePdfBuffer,
  logger,
}: any) => {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  const normalizeProjectIds = (value: unknown): string[] => {
    if (value === undefined || value === null) return [];

    if (Array.isArray(value)) {
      return value
        .flatMap((entry) => normalizeProjectIds(entry))
        .filter((id, index, array) => array.indexOf(id) === index);
    }

    if (typeof value === "object") {
      const maybeObject = value as Record<string, unknown>;
      const candidate =
        maybeObject.project_id ??
        maybeObject.projectId ??
        maybeObject.project_ids ??
        maybeObject.projectIds ??
        maybeObject.id ??
        maybeObject.value;
      return normalizeProjectIds(candidate);
    }

    const raw = String(value).trim();
    if (!raw) return [];

    // JSON array string
    if (raw.startsWith("[") && raw.endsWith("]")) {
      try {
        const parsed = JSON.parse(raw);
        return normalizeProjectIds(parsed);
      } catch {
        // fall through
      }
    }

    // Postgres array string: {uuid,uuid}
    const pgArray =
      raw.startsWith("{") && raw.endsWith("}") ? raw.slice(1, -1).trim() : "";
    const normalizedSource = pgArray || raw;

    const candidates = normalizedSource
      .split(",")
      .map((entry) => entry.trim().replace(/^"+|"+$/g, ""))
      .filter(Boolean);

    const ids = candidates.filter((entry) => uuidRegex.test(entry));
    return ids.filter((id, index, array) => array.indexOf(id) === index);
  };

  return async (
    id: string,
    userId: string,
    userRole: string,
    userPermissions: string[] = [],
    options?: { embedded_attachments?: string[] },
  ) => {
    const expense = await getExpenseByIdUsecase(id, userId, userRole, userPermissions);

    const hasProjectNames =
      Array.isArray(expense?.project_names) && expense.project_names.some((name: unknown) => String(name ?? "").trim());

    let enrichedExpense = expense;
    if (!hasProjectNames && projectModel?.findById) {
      const normalizedProjectIds = normalizeProjectIds(
        (expense as any)?.project_id ??
          (expense as any)?.project_ids ??
          (expense as any)?.projectId ??
          (expense as any)?.projectIds,
      );

      if (normalizedProjectIds.length) {
        const projects = await Promise.all(
          normalizedProjectIds.map(async (projectId: string) => {
            try {
              return await projectModel.findById(projectId);
            } catch {
              return null;
            }
          }),
        );

        const names = projects
          .map((project: any) => String(project?.name ?? "").trim())
          .filter(Boolean);

        if (names.length) {
          enrichedExpense = {
            ...expense,
            project_names: names,
          };
        }
      }
    }

    const embedded = Array.isArray(options?.embedded_attachments)
      ? options?.embedded_attachments
          .map((entry) => String(entry ?? "").trim())
          .filter(Boolean)
      : [];

    if (embedded.length) {
      const existingAttachments = Array.isArray((enrichedExpense as any)?.attachments)
        ? ((enrichedExpense as any).attachments as unknown[]).map((entry) => String(entry ?? "").trim()).filter(Boolean)
        : [];

      enrichedExpense = {
        ...enrichedExpense,
        attachments: Array.from(new Set([...existingAttachments, ...embedded])),
      };
    }

    if (Array.isArray(enrichedExpense?.items)) {
      enrichedExpense.items = enrichedExpense.items.filter(
        (item: any) => item.status === "approved"
      );
      
      const newTotalAmount = enrichedExpense.items.reduce((sum: number, item: any) => {
        let amount = Number(item?.amount ?? 0);
        // If it's a legacy sales food item where the actual money is parsed into `total_amount` in description
        if (item?.description && typeof item.description === 'object') {
          const rawDesc = item.description as any;
          if (rawDesc.total_amount !== undefined) amount = Number(rawDesc.total_amount);
          else if (rawDesc.totalAmount !== undefined) amount = Number(rawDesc.totalAmount);
          else if (rawDesc.food_total !== undefined) amount = Number(rawDesc.food_total);
          else if (rawDesc.foodTotal !== undefined) amount = Number(rawDesc.foodTotal);
          else if (rawDesc.total !== undefined) amount = Number(rawDesc.total);
        }
        return sum + (Number.isFinite(amount) ? amount : 0);
      }, 0);
      
      enrichedExpense.total_amount = newTotalAmount;
    }

    const buffer = await generateExpensePdfBuffer(enrichedExpense);

    logger.info("Expense PDF generated successfully", {
      expenseId: id,
      userId,
      projectIds: expense?.project_id ?? null,
      projectNames: enrichedExpense?.project_names ?? null,
    });

    return { expense: enrichedExpense, buffer };
  };
};

export default getExpensePdfUsecase;
