const updateProjectUsecase = ({
  projectModel,
  stageModel,
  canUpdateProject,
  NotFoundError,
  AuthorizationError,
  ValidationError,
  logger,
}: any) => {
  return async (id: string, data: any, userId: string, userPermissions: string[]) => {
    const existing = await projectModel.findById(id);

    if (!existing) {
      logger.warn('Project not found for update', { projectId: id, userId });
      throw new NotFoundError('Project');
    }

    if (data.commissioning_date !== undefined) {
      throw new ValidationError(
        'Commissioning date is set automatically when the project reaches the commissioning stage.',
      );
    }

    if (data.stage_id !== undefined || data.timeline !== undefined) {
      throw new ValidationError(
        'Stage and timeline updates are not allowed here. Use the project stage update action instead.',
      );
    }

    if (data.stage_ids !== undefined) {
      const requestedStageIds = Array.isArray(data.stage_ids)
        ? data.stage_ids
        : typeof data.stage_ids === 'string'
          ? (() => {
              try {
                const parsed = JSON.parse(data.stage_ids);
                return Array.isArray(parsed) ? parsed : [];
              } catch {
                return [];
              }
            })()
          : [];

      const selectedStageIds = requestedStageIds
        .map((stage: any) =>
          typeof stage === 'object' && stage !== null && 'stage_id' in stage
            ? String(stage.stage_id)
            : String(stage),
        )
        .filter(Boolean);

      if (selectedStageIds.length > 0) {
        const stages = await stageModel.findAll();
        const stageMap = new Map(stages.map((stage: any) => [stage.id, stage]));

        const resolvedStages = selectedStageIds.map((stageId: string) => {
          const stage = stageMap.get(stageId);

          if (!stage) {
            throw new ValidationError(
              `Stage with ID ${stageId} does not exist or is no longer active.`,
            );
          }

          return stage;
        });

        const sortedStages = resolvedStages.sort(
          (left: any, right: any) =>
            (left.order_number || 0) - (right.order_number || 0) ||
            String(left.name || '').localeCompare(String(right.name || '')),
        );

        data.stage_ids = sortedStages.map((stage: any) => stage.id);
      }

      const currentStageIdsJson = Array.isArray(existing.stage_ids)
        ? existing.stage_ids
        : [];
      const currentStageIds = currentStageIdsJson
        .map((stage: any) => String(stage?.stage_id ?? stage))
        .filter(Boolean);

      const timelineEntries = Array.isArray(existing?.timeline?.timeline)
        ? existing.timeline.timeline
        : Array.isArray(existing?.timeline?.history)
          ? existing.timeline.history
          : [];
      const completedStageIds = new Set(
        timelineEntries
          .filter((entry: any) => entry?.stage_id && entry?.actual_end_date)
          .map((entry: any) => String(entry.stage_id)),
      );
      const requestedStageIdSet = new Set(
        (Array.isArray(data.stage_ids) ? data.stage_ids : []).map((stage: any) =>
          String(
            typeof stage === 'object' && stage !== null && 'stage_id' in stage
              ? stage.stage_id
              : stage,
          ),
        ),
      );

      const removedCompletedStageIds = currentStageIds.filter(
        (stageId: string) => completedStageIds.has(stageId) && !requestedStageIdSet.has(stageId),
      );

      if (removedCompletedStageIds.length > 0) {
        throw new ValidationError(
          'Completed stages cannot be removed from a project. Reopen the stage first if you need to change it.',
        );
      }
    }

    if (!canUpdateProject({ project: existing, userId, permissions: userPermissions })) {
      throw new AuthorizationError('You do not have permission to update this project.');
    }

    const updated = await projectModel.update(id, data, userId);

    if (!updated) {
      logger.warn('No valid project fields provided for update', { projectId: id, userId });
      throw new ValidationError(
        'Provide at least one editable project field to update.',
      );
    }

    logger.info('Project updated successfully', { projectId: id, userId });
    return updated;
  };
};

export default updateProjectUsecase;
