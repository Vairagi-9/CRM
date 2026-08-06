import { sendManagerNotification } from '../notification';

const createProjectUsecase = ({
  buildProjectTimeline,
  notifyProjectUsers,
  projectModel,
  stageModel,
  sendNotificationsUsecase,
  userModel,
  ValidationError,
  logger,
}: any) => {
  return async (data: any, userId: string) => {
    logger.info("Creating project", { userId, name: data.name });

    let timelineStages = [];
    let stageIdsToUse = [];

    if (Array.isArray(data.stage_ids) && data.stage_ids.length > 0) {
      const stages = await Promise.all(
        data.stage_ids.map((id: string) => stageModel.findById(id))
      );
      const activeStages = stages.filter(Boolean);
      if (activeStages.length === 0) {
        throw new ValidationError("None of the selected stages are valid or active.");
      }
      // Sort chronologically by order_number
      timelineStages = activeStages.sort((a: any, b: any) => (a.order_number || 0) - (b.order_number || 0));
      stageIdsToUse = timelineStages.map((s: any, idx: number) => ({
        stage_id: s.id,
        is_active: idx === 0,
      }));
    } else {
      const stage = await stageModel.findFirstActive();
      if (!stage) {
        throw new ValidationError(
          "No active project stages are configured. Create a stage before creating a project.",
        );
      }
      timelineStages = [stage];
      stageIdsToUse = [{
        stage_id: stage.id,
        is_active: true,
      }];
    }

    const createdAt = new Date();
    const createdAtIso = createdAt.toISOString();

    const timelineHistory = timelineStages.map((stage: any, index: number) => ({
      stage_id: stage.id,
      stage_name: stage.name,
      actual_start_date: index === 0 ? createdAtIso : null,
      actual_end_date: null,
      expected_start_date: null,
      expected_end_date: null,
      changed_by: userId,
      changed_at: createdAtIso,
      metadata: {
        stage_report: {
          expected_start_date: null,
          expected_end_date: null,
          source_type: "project",
        },
      },
    }));

    const timeline = buildProjectTimeline(timelineHistory);

    const project = await projectModel.create({
      name: data.name,
      description: data.description,
      state: data.state?.trim(),
      city: data.city?.trim(),
      ac_capacity: data.ac_capacity?.trim(),
      dc_capacity: data.dc_capacity?.trim(),
      epc: data.epc?.trim(),
      company_id: data.company_id,
      contacts_id: data.contacts_id,
      is_active: data.is_active,
      assigned_to: data.assigned_to,
      files: data.files,
      priority: data.priority,
      created_by: userId,
      created_at: createdAt,
      stage_id: timelineStages[0]?.id || null,
      stage_ids: JSON.stringify(stageIdsToUse) as any, // Stringify to avoid pg driver array-mapping issue
      timeline,
      project_type_id: data.project_type_id,
      project_subtype_id: data.project_subtype_id,
      commissioning_date: timelineStages.length > 0 && timelineStages[0].name.trim().toLowerCase() === "commissioning"
        ? createdAt
        : null,
    });

    logger.info("Project created successfully", {
      userId,
      projectId: project?.id,
    });

    await notifyProjectUsers({
      project,
      sendNotificationsUsecase,
      title: "New Project Assigned",
      body: `You have been assigned to project ${project?.name}.`,
      data: {
        type: "project_created",
        projectId: project?.id,
      },
      excludeUserId: userId,
    });

    // Notify the creator's manager about the new project
    const assignedIds = Array.isArray(project?.assigned_to)
      ? project.assigned_to.map((u: any) => u?.id).filter(Boolean)
      : [];
    await sendManagerNotification({
      actorUserId: userId,
      userModel,
      sendNotificationsUsecase,
      title: 'New Project Created (Team)',
      body: `{actorName} created a new project: "${project?.name}".`,
      data: {
        type: 'project_created',
        projectId: project?.id,
        managerNotification: true,
      },
      existingRecipientIds: assignedIds,
      logger,
    });

    return project;
  };
};

export default createProjectUsecase;
