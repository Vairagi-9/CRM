const reopenProjectStageUsecase = ({
  buildProjectTimeline,
  normalizeProjectTimeline,
  projectModel,
  stageModel,
  notifyProjectUsers,
  sendNotificationsUsecase,
  AuthorizationError,
  NotFoundError,
  ValidationError,
  logger,
}: any) => {
  return async (
    projectId: string,
    data: { stageId: string; reason: string },
    userId: string,
    userPermissions: string[],
  ) => {
    logger.info("Reopening project stage", { projectId, stageId: data.stageId, userId });

    const hasPermission = userPermissions.includes("*") || userPermissions.includes("project:reopen-stage");
    if (!hasPermission) {
      throw new AuthorizationError(
        "You do not have permission to reopen project stages.",
      );
    }

    if (!data.reason || !data.reason.trim()) {
      throw new ValidationError("Reopen reason is required.");
    }

    const project = await projectModel.findById(projectId);
    if (!project) {
      throw new NotFoundError("Project");
    }

    const stage = await stageModel.findById(data.stageId);
    if (!stage) {
      throw new NotFoundError("Stage");
    }

    const currentStageIdsJson = Array.isArray(project.stage_ids) ? project.stage_ids : [];
    
    // Check if the stage is already active
    const isAlreadyActive = currentStageIdsJson.some(
      (s: any) => s && s.stage_id === data.stageId && s.is_active
    );
    if (isAlreadyActive) {
      throw new ValidationError("This stage is already active.");
    }

    // Update the stage_ids list to make this stage active
    let updatedStageIds = [...currentStageIdsJson];
    const targetIndex = updatedStageIds.findIndex((s: any) => s && s.stage_id === data.stageId);
    if (targetIndex !== -1) {
      updatedStageIds[targetIndex] = {
        ...updatedStageIds[targetIndex],
        is_active: true,
      };
    } else {
      updatedStageIds.push({
        stage_id: data.stageId,
        is_active: true,
      });
    }

    const history = [...normalizeProjectTimeline(project.timeline).timeline];
    const now = new Date().toISOString();
    const existingReopenEvents = history
      .filter((entry: any) => entry.stage_id === stage.id)
      .flatMap((entry: any) => {
        const reopenHistory = entry?.metadata?.reopen_history;
        if (Array.isArray(reopenHistory)) {
          return reopenHistory;
        }

        if (entry?.is_reopened || entry?.reopen_reason) {
          return [{
            reason: String(entry.reopen_reason ?? ""),
            reopened_by: entry.changed_by ?? null,
            reopened_at: entry.changed_at ?? now,
          }];
        }

        return [];
      });

    const reopenEvent = {
      reason: data.reason.trim(),
      reopened_by: userId,
      reopened_at: now,
    };

    // Push a new entry to the timeline for the reopened stage
    history.push({
      stage_id: stage.id,
      stage_name: stage.name,
      expected_start_date: null,
      expected_end_date: null,
      actual_start_date: now,
      actual_end_date: null,
      changed_by: userId,
      changed_at: now,
      source_type: "project",
      reopen_reason: data.reason.trim(),
      is_reopened: true,
      metadata: {
        reopen_history: [...existingReopenEvents, reopenEvent],
      },
    } as any);

    const updated = await projectModel.update(
      projectId,
      {
        stage_id: data.stageId, // Make this stage the current primary stage
        stage_ids: updatedStageIds,
        timeline: buildProjectTimeline(history),
      },
      userId,
    );

    if (!updated) {
      throw new NotFoundError("Project");
    }

    logger.info("Project stage reopened successfully", {
      projectId,
      userId,
      stageId: data.stageId,
    });

    try {
      await notifyProjectUsers({
        project: updated,
        sendNotificationsUsecase,
        title: "Project Stage Reopened",
        body: `${updated.name} stage "${stage.name}" has been reopened. Reason: ${data.reason}`,
        data: {
          type: "project_stage_reopened",
          projectId: updated.id,
          stageId: data.stageId,
          reason: data.reason,
        },
        excludeUserId: userId,
      });
    } catch (err) {
      logger.error("Failed to notify users about stage reopening", err);
    }

    return updated;
  };
};

export default reopenProjectStageUsecase;
