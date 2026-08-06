const getProjectTimelineUsecase = ({
  normalizeProjectTimeline,
  getProjectByIdUsecase,
  stageModel,
  userModel,
  logger,
}: any) => {
  return async (
    projectId: string,
    userId: string,
    userPermissions: string[],
    userRole?: string,
  ) => {
    const project = await getProjectByIdUsecase(
      projectId,
      userId,
      userPermissions,
      userRole,
    );
    const stages = await stageModel.findAll();
    const timelineEntries = normalizeProjectTimeline(project.timeline).timeline;
    const firstProjectStageId = stages[0]?.id ?? timelineEntries[0]?.stage_id;

    // Keep last-entry map for current stage metadata (expected dates etc.)
    const timelineEntryByStageId = new Map<string, any>();
    for (const entry of timelineEntries) {
      if (entry?.stage_id) {
        timelineEntryByStageId.set(entry.stage_id, entry);
      }
    }

    // Collect ALL entries per stage to reconstruct full reopen history
    const timelineEntriesByStageId = new Map<string, any[]>();
    for (const entry of timelineEntries) {
      if (!entry?.stage_id) continue;
      const existing = timelineEntriesByStageId.get(entry.stage_id) ?? [];
      timelineEntriesByStageId.set(entry.stage_id, [...existing, entry]);
    }

    // Resolve user full names for timeline entries + reopen_history actors
    const userMap = new Map<string, string>();
    const userIds = [
      ...new Set([
        ...timelineEntries.map((e: any) => e.changed_by).filter(Boolean),
        ...timelineEntries.flatMap((e: any) =>
          Array.isArray(e?.metadata?.reopen_history)
            ? e.metadata.reopen_history.map((r: any) => r.reopened_by).filter(Boolean)
            : []
        ),
      ]),
    ];
    if (userIds.length > 0) {
      const users = await Promise.all(
        userIds.map(async (id: any) => {
          try {
            return await userModel.getUserById(id);
          } catch {
            return null;
          }
        })
      );
      users.forEach((user: any, idx: number) => {
        if (user && user.fullName) {
          userMap.set(userIds[idx] as string, user.fullName);
        }
      });
    }

    const currentStageIdsJson = Array.isArray(project.stage_ids) ? project.stage_ids : [];
    const activeStageIds = currentStageIdsJson.filter((s: any) => s && s.is_active).map((s: any) => s.stage_id);
    const currentStageIds = activeStageIds.length > 0
      ? activeStageIds
      : currentStageIdsJson.length === 0 && project.stage_id
        ? [project.stage_id]
        : [];

    const completedStageIds = new Set<string>();
    for (const [stageId, entry] of timelineEntryByStageId.entries()) {
      if (entry?.actual_end_date) {
        completedStageIds.add(stageId);
      }
    }

    const allSelectedStageIds = currentStageIdsJson.map((s: any) => s.stage_id);
    let filteredStages = stages;
    if (allSelectedStageIds.length > 0) {
      filteredStages = stages.filter((stage: any) => allSelectedStageIds.includes(stage.id));
    }

    const stageStates = filteredStages.map((stage: any) => {
      const timelineEntry = timelineEntryByStageId.get(stage.id);
      const allEntries = timelineEntriesByStageId.get(stage.id) ?? [];
      const isCompletedStage = completedStageIds.has(stage.id);
      const isCurrentStage = currentStageIds.includes(stage.id) && !isCompletedStage;
      const stageReportMetadata = timelineEntry?.metadata?.stage_report ?? {};

      // Get the latest entry's reopen_history if it exists, otherwise build it from all entries
      let reopenHistory: any[] = [];
      const latestEntry = timelineEntry;
      if (Array.isArray(latestEntry?.metadata?.reopen_history) && latestEntry.metadata.reopen_history.length > 0) {
        reopenHistory = latestEntry.metadata.reopen_history.map((r: any) => ({
          reason: r.reason ?? "",
          reopened_by: r.reopened_by ?? null,
          reopened_by_name: r.reopened_by ? (userMap.get(r.reopened_by) ?? null) : null,
          reopened_at: r.reopened_at ?? null,
        }));
      } else {
        reopenHistory = allEntries.flatMap((entry: any) => {
          if (entry?.is_reopened || entry?.reopen_reason) {
            return [{
              reason: entry.reopen_reason ?? "",
              reopened_by: entry.changed_by ?? null,
              reopened_by_name: entry.changed_by ? (userMap.get(entry.changed_by) ?? null) : null,
              reopened_at: entry.changed_at ?? null,
            }];
          }
          return [];
        });
      }

      const lastReopenEvent = reopenHistory.length > 0
        ? reopenHistory[reopenHistory.length - 1]
        : null;
      const status = isCurrentStage
        ? "current"
        : isCompletedStage
          ? "completed"
          : "future";

      return {
        stage_id: stage.id,
        stage_name: stage.name,
        status,
        editable: stage.id !== firstProjectStageId && status !== "completed",
        expected_start_date: timelineEntry?.expected_start_date ?? stageReportMetadata.expected_start_date ?? null,
        expected_end_date: timelineEntry?.expected_end_date ?? stageReportMetadata.expected_end_date ?? null,
        actual_start_date: timelineEntry?.actual_start_date ?? null,
        actual_end_date: timelineEntry?.actual_end_date ?? null,
        changed_by: timelineEntry?.changed_by ?? null,
        changed_by_name: timelineEntry?.changed_by ? (userMap.get(timelineEntry.changed_by) ?? null) : null,
        changed_at: timelineEntry?.changed_at ?? null,
        is_reopened: reopenHistory.length > 0,
        reopen_reason: lastReopenEvent?.reason ?? null,
        reopen_history: reopenHistory,
        metadata: timelineEntry?.metadata ?? null,
      };
    });

    logger.info("Project timeline state fetched successfully", {
      projectId,
      userId,
      stagesCount: stageStates.length,
    });

    return {
      stages: stageStates,
    };
  };
};

export default getProjectTimelineUsecase;
