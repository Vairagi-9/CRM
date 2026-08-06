const getProjectProgressUsecase = ({
  normalizeProjectTimeline,
  getProjectByIdUsecase,
  stageModel,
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
    const timeline = normalizeProjectTimeline(project.timeline).timeline;

    const selectedStageIds = Array.isArray(project.stage_ids)
      ? project.stage_ids.map((s: any) => (s && typeof s === 'object' && 'stage_id' in s ? s.stage_id : String(s)))
      : [];
    const selectedStageSet = new Set<string>(selectedStageIds);

    const latestEntries = new Map<string, any>();
    for (const entry of timeline) {
      if (entry?.stage_id) {
        latestEntries.set(entry.stage_id, entry);
      }
    }

    const completedStages = Array.from(latestEntries.values())
      .filter((entry: any) => entry.actual_end_date && selectedStageSet.has(entry.stage_id))
      .length;

    const totalStages = Array.isArray(project.stage_ids) && project.stage_ids.length > 0
      ? project.stage_ids.length
      : (stages.length || 1);
    const remainingStages = Math.max(totalStages - completedStages, 0);
    const percentage =
      totalStages > 0
        ? Math.round((completedStages / totalStages) * 100)
        : 0;

    logger.info("Project progress fetched successfully", {
      projectId,
      userId,
      completedStages,
      totalStages,
    });

    return {
      completed_stages: completedStages,
      total_stages: totalStages,
      remaining_stages: remainingStages,
      percentage,
      current_stage_id: project.stage_id,
      current_stage_name: project.stage_name,
    };
  };
};

export default getProjectProgressUsecase;
