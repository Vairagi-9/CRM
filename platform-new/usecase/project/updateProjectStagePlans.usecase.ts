const updateProjectStagePlansUsecase = ({
  buildProjectTimeline,
  canUpdateProjectStagePlans,
  normalizeProjectTimeline,
  notifyProjectUsers,
  projectModel,
  stageModel,
  sendNotificationsUsecase,
  AuthorizationError,
  NotFoundError,
  ValidationError,
  logger,
}: any) => {
  return async (
    projectId: string,
    data: any,
    userId: string,
    userPermissions: string[],
  ) => {
    const project = await projectModel.findById(projectId);

    if (!project) {
      logger.warn("Project not found for stage planning", { projectId, userId });
      throw new NotFoundError("Project");
    }

    if (!canUpdateProjectStagePlans(userPermissions)) {
      throw new AuthorizationError(
        "You do not have permission to update project stage plans.",
      );
    }

    const stages = await stageModel.findAll();
    if (!stages.length) {
      throw new ValidationError(
        "No active project stages are configured. Create a stage before planning project dates.",
      );
    }

    const history = [...normalizeProjectTimeline(project.timeline).timeline];
    const currentStageId = project.stage_id;
    const latestEntries = new Map<string, any>();
    for (const entry of history) {
      if (entry?.stage_id) {
        latestEntries.set(entry.stage_id, entry);
      }
    }
    const completedStageIds = new Set(
      Array.from(latestEntries.values())
        .filter((entry) => entry.actual_end_date && entry.stage_id !== currentStageId)
        .map((entry) => entry.stage_id),
    );
    const firstProjectStageId = history[0]?.stage_id ?? stages[0].id;
    const plannableStages = stages.filter(
      (stage: any) =>
        stage.id !== firstProjectStageId &&
        !completedStageIds.has(stage.id),
    );
    const requestedPlans = Array.isArray(data.stages) ? data.stages : [];

    const requestedStageIds = requestedPlans.map((stagePlan: any) => stagePlan.stage_id);
    const uniqueRequestedStageIds = new Set(requestedStageIds);

    if (uniqueRequestedStageIds.size !== requestedStageIds.length) {
      throw new ValidationError(
        "Duplicate stage plans are not allowed. Keep only one entry per stage.",
      );
    }

    const plannableStageIds = plannableStages.map((stage: any) => stage.id);
    const hasValidStageSet = requestedStageIds.every((stageId: string) =>
      plannableStageIds.includes(stageId),
    );

    if (!hasValidStageSet) {
      throw new ValidationError(
        "Expected dates can only be set for the current stage or future active stages.",
      );
    }

    const now = new Date().toISOString();
    const plansByStageId = new Map<string, any>(
      requestedPlans.map((stagePlan: any) => [stagePlan.stage_id, stagePlan]),
    );

    for (const stagePlan of requestedPlans) {
      const expectedStartDate = new Date(stagePlan.expected_start_date);
      const expectedEndDate = new Date(stagePlan.expected_end_date);

      if (expectedEndDate < expectedStartDate) {
        throw new ValidationError(
          "Expected end date cannot be earlier than the expected start date.",
        );
      }
    }

    for (const stage of plannableStages) {
      const stagePlan = plansByStageId.get(stage.id);
      if (!stagePlan) continue;

      const existingIndex = history.findIndex(
        (entry) => entry.stage_id === stage.id,
      );

      if (existingIndex >= 0) {
        const isCompletedStage =
          Boolean(history[existingIndex].actual_end_date) &&
          history[existingIndex].stage_id !== currentStageId;

        if (isCompletedStage) {
          continue;
        }

        history[existingIndex] = {
          ...history[existingIndex],
          stage_name: stage.name,
          expected_start_date: stagePlan.expected_start_date,
          expected_end_date: stagePlan.expected_end_date,
          changed_by: userId,
          changed_at: now,
          metadata: {
            ...(history[existingIndex].metadata ?? {}),
            stage_report: {
              expected_start_date: stagePlan.expected_start_date,
              expected_end_date: stagePlan.expected_end_date,
              source_type: "stage_plan",
              updated_by: userId,
              updated_at: now,
            },
          },
        };
      } else {
        history.push({
          stage_id: stage.id,
          stage_name: stage.name,
          expected_start_date: stagePlan.expected_start_date,
          expected_end_date: stagePlan.expected_end_date,
          actual_start_date: null,
          actual_end_date: null,
          changed_by: userId,
          changed_at: now,
          metadata: {
            stage_report: {
              expected_start_date: stagePlan.expected_start_date,
              expected_end_date: stagePlan.expected_end_date,
              source_type: "stage_plan",
              updated_by: userId,
              updated_at: now,
            },
          },
        });
      }
    }

    const updatedProject = await projectModel.update(
      projectId,
      {
        timeline: buildProjectTimeline(history),
      },
      userId,
    );

    if (!updatedProject) {
      logger.warn("Project not found after stage planning update", {
        projectId,
        userId,
      });
      throw new NotFoundError("Project");
    }

    logger.info("Project stage plans updated successfully", {
      projectId,
      userId,
      plannedStages: requestedPlans.length,
    });

    await notifyProjectUsers({
      project: updatedProject,
      sendNotificationsUsecase,
      title: "Project Stage Plan Updated",
      body: `Expected dates were updated for project ${updatedProject?.name}.`,
      data: {
        type: "project_stage_plan_updated",
        projectId: updatedProject?.id,
        plannedStages: requestedPlans.length,
      },
      excludeUserId: userId,
    });

    return updatedProject;
  };
};

export default updateProjectStagePlansUsecase;
