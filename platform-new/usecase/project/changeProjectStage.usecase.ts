import { Database } from '../../config/db';
import { sendEmail, emailTemplates } from '../../config/email';
import { sendManagerNotification } from '../notification';

const changeProjectStageUsecase = ({
  buildProjectTimeline,
  canChangeProjectStage,
  normalizeProjectTimeline,
  notifyProjectUsers,
  projectModel,
  invoiceModel,
  stageModel,
  userModel,
  sendNotificationsUsecase,
  AuthorizationError,
  NotFoundError,
  ValidationError,
  logger,
}: any) => {
  const sendCommissioningInvoiceAlerts = async (project: any, actorUserId: string) => {
    try {
      const invoices = await invoiceModel.getOutstandingByProjectId(project.id);
      if (!invoices.length) {
        logger.info('Skipping commissioning invoice alert because there are no outstanding invoices', { projectId: project.id });
        return false;
      }

      const totalDueAmount = invoices.reduce((sum: number, inv: any) => sum + inv.due_amount, 0);

      const assignedUsers: Array<{ id: string }> =
        Array.isArray(project.assigned_to) ? project.assigned_to : [];
      if (!assignedUsers.length) {
        logger.info('Skipping commissioning invoice alert because the project has no assigned users', { projectId: project.id });
        return false;
      }

      const userIds = assignedUsers.map((u) => u.id).filter(Boolean);
      if (!userIds.length) {
        logger.info('Skipping commissioning invoice alert because assigned users are missing ids', { projectId: project.id });
        return false;
      }

      const emailResult = await Database.query(
        `SELECT id, full_name, email FROM users WHERE id = ANY($1::uuid[]) AND is_active = true`,
        [userIds],
      );

      const deliverableUsers = emailResult.rows.filter((user: any) => Boolean(user.email));
      if (!deliverableUsers.length) {
        logger.info('Skipping commissioning invoice alert because assigned users have no active email addresses', { projectId: project.id });
        return false;
      }

      for (const user of deliverableUsers) {
        const template = emailTemplates.commissioningInvoiceAlert({
          recipientName: user.full_name || user.email,
          projectName: project.name,
          invoices,
          totalDueAmount,
          dashboardUrl: process.env.FRONTEND_URL,
        });
        await sendEmail({ to: user.email, subject: template.subject, html: template.html, text: template.text });
        logger.info('Commissioning invoice alert sent', { userId: user.id, projectId: project.id });
      }

      await projectModel.update(
        project.id,
        { commissioning_invoice_email_sent: true },
        actorUserId,
      );
      logger.info('Commissioning invoice alert marked as sent', { projectId: project.id });
      return true;
    } catch (err: any) {
      logger.error('Failed to send commissioning invoice alert', { projectId: project.id, error: err?.message });
      return false;
    }
  };
  return async (
    projectId: string,
    data: any,
    userId: string,
    userPermissions: string[],
  ) => {
    const project = await projectModel.findById(projectId);
 
    if (!project) {
      logger.warn("Project not found for stage change", { projectId, userId });
      throw new NotFoundError("Project");
    }

    const sourceContext = data.source_context ?? {};
    const isCompleteAction = sourceContext.action === "complete";

    if (!canChangeProjectStage(userPermissions)) {
      throw new AuthorizationError(
        "You do not have permission to change the stage of this project.",
      );
    }

    if (Array.isArray(data.stage_ids)) {
      const stages = await stageModel.findAll();
      const stageMap = new Map<string, any>(stages.map((s: any) => [s.id, s]));

      for (const sId of data.stage_ids) {
        if (!stageMap.has(sId)) {
          throw new ValidationError(`Stage with ID ${sId} does not exist.`);
        }
      }

      const history = [...normalizeProjectTimeline(project.timeline).timeline];
      const now = new Date().toISOString();

      const currentStageIdsJson = Array.isArray(project.stage_ids) ? project.stage_ids : [];
      const currentActiveStageIds = currentStageIdsJson.filter((s: any) => s && s.is_active).map((s: any) => s.stage_id);

      const addedStageIds = data.stage_ids.filter((id: string) => !currentActiveStageIds.includes(id));
      const removedStageIds = currentActiveStageIds.filter((id: string) => !data.stage_ids.includes(id));

      for (const addedId of addedStageIds) {
        const lastEntry = [...history]
          .reverse()
          .find((entry) => entry.stage_id === addedId);
        if (lastEntry && lastEntry.actual_end_date) {
          throw new ValidationError(
            `Stage "${stageMap.get(addedId)?.name || "Unknown"}" has already been completed and cannot be made active directly. Reopen the stage first.`,
          );
        }
      }

      for (const addedId of addedStageIds) {
        const targetStage = stageMap.get(addedId);
        const existingEntryIndexFromEnd = [...history]
          .reverse()
          .findIndex((entry) => entry.stage_id === addedId);
        const existingEntryIndex =
          existingEntryIndexFromEnd === -1
            ? -1
            : history.length - 1 - existingEntryIndexFromEnd;

        if (existingEntryIndex === -1) {
          history.push({
            stage_id: targetStage.id,
            stage_name: targetStage.name,
            expected_start_date: null,
            expected_end_date: null,
            actual_start_date: now,
            actual_end_date: null,
            changed_by: userId,
            changed_at: now,
            source_type: sourceContext.source_type ?? "project",
            source_activity_id: sourceContext.activity_id ?? null,
            source_activity_name: sourceContext.activity_name ?? null,
            source_activity_created_at: sourceContext.activity_created_at ?? null,
            source_notes: sourceContext.notes ?? null,
            metadata: {
              stage_report: {
                expected_start_date: null,
                expected_end_date: null,
                source_type: sourceContext.source_type ?? "project",
                source_activity_id: sourceContext.activity_id ?? null,
                source_activity_name: sourceContext.activity_name ?? null,
                source_activity_created_at: sourceContext.activity_created_at ?? null,
                source_notes: sourceContext.notes ?? null,
              },
            },
          });
        } else {
          history[existingEntryIndex] = {
            ...history[existingEntryIndex],
            actual_start_date: history[existingEntryIndex].actual_start_date ?? now,
            actual_end_date: null,
            changed_by: userId,
            changed_at: now,
            metadata: {
              ...(history[existingEntryIndex].metadata ?? {}),
              stage_report: {
                expected_start_date:
                  history[existingEntryIndex]?.metadata?.stage_report?.expected_start_date ??
                  history[existingEntryIndex]?.expected_start_date ??
                  null,
                expected_end_date:
                  history[existingEntryIndex]?.metadata?.stage_report?.expected_end_date ??
                  history[existingEntryIndex]?.expected_end_date ??
                  null,
                source_type:
                  sourceContext.source_type ??
                  history[existingEntryIndex]?.metadata?.stage_report?.source_type ??
                  history[existingEntryIndex]?.source_type ??
                  "project",
                source_activity_id:
                  sourceContext.activity_id ??
                  history[existingEntryIndex]?.metadata?.stage_report?.source_activity_id ??
                  history[existingEntryIndex]?.source_activity_id ??
                  null,
                source_activity_name:
                  sourceContext.activity_name ??
                  history[existingEntryIndex]?.metadata?.stage_report?.source_activity_name ??
                  history[existingEntryIndex]?.source_activity_name ??
                  null,
                source_activity_created_at:
                  sourceContext.activity_created_at ??
                  history[existingEntryIndex]?.metadata?.stage_report?.source_activity_created_at ??
                  history[existingEntryIndex]?.source_activity_created_at ??
                  null,
                source_notes:
                  sourceContext.notes ??
                  history[existingEntryIndex]?.metadata?.stage_report?.source_notes ??
                  history[existingEntryIndex]?.source_notes ??
                  null,
              },
            },
          };
        }
      }

      for (const removedId of removedStageIds) {
        const lastActiveEntryIndex = [...history]
          .reverse()
          .findIndex((entry) => entry.stage_id === removedId && !entry.actual_end_date);

        if (lastActiveEntryIndex !== -1) {
          const actualIndex = history.length - 1 - lastActiveEntryIndex;
          history[actualIndex] = {
            ...history[actualIndex],
            actual_start_date: isCompleteAction
              ? history[actualIndex].actual_start_date ?? now
              : null,
            actual_end_date: isCompleteAction ? now : null,
            changed_by: userId,
            changed_at: now,
            metadata: {
              ...(history[actualIndex].metadata ?? {}),
              stage_report: {
                expected_start_date:
                  history[actualIndex]?.metadata?.stage_report?.expected_start_date ??
                  history[actualIndex]?.expected_start_date ??
                  null,
                expected_end_date:
                  history[actualIndex]?.metadata?.stage_report?.expected_end_date ??
                  history[actualIndex]?.expected_end_date ??
                  null,
                source_type:
                  sourceContext.source_type ??
                  history[actualIndex]?.metadata?.stage_report?.source_type ??
                  history[actualIndex]?.source_type ??
                  "project",
                source_notes:
                  sourceContext.notes ??
                  history[actualIndex]?.metadata?.stage_report?.source_notes ??
                  history[actualIndex]?.source_notes ??
                  null,
              },
            },
          };
        }
      }

      // Construct updated JSONB stage_ids structure keeping config but changing active flags.
      // Also append any brand-new stage IDs that weren't in the existing list.
      const existingStageIdSet = new Set(currentStageIdsJson.map((s: any) => s.stage_id));
      const hasActiveSelection = Array.isArray(data.stage_ids) && data.stage_ids.length > 0;
      const nextStageIdsJson = [
        // Update active flags for existing stages
        ...currentStageIdsJson.map((s: any) => ({
          ...s,
          is_active: hasActiveSelection ? data.stage_ids.includes(s.stage_id) : false,
        })),
        // Add any genuinely new stage IDs not previously tracked
        ...((Array.isArray(data.stage_ids) ? data.stage_ids : [])
          .filter((id: string) => !existingStageIdSet.has(id))
          .map((id: string) => ({ stage_id: id, is_active: true }))),
      ];

      const nextActiveStageId = hasActiveSelection
        ? nextStageIdsJson.find((s: any) => s.is_active)?.stage_id ?? null
        : null;

      const updated = await projectModel.update(
        projectId,
        {
          stage_id: nextActiveStageId,
          stage_ids: nextStageIdsJson,
          timeline: buildProjectTimeline(history),
        },
        userId,
      );

      if (!updated) {
        throw new NotFoundError("Project");
      }

      logger.info("Project concurrent stages updated successfully", {
        projectId,
        userId,
        stageIds: Array.isArray(data.stage_ids) ? data.stage_ids : [],
      });

      await notifyProjectUsers({
        project: updated,
        sendNotificationsUsecase,
        title: "Project Stages Updated",
        body: Array.isArray(data.stage_ids) && data.stage_ids.length > 0
          ? `${updated.name} stages updated to: ${data.stage_ids.map((id: string) => stageMap.get(id)?.name).join(", ")}.`
          : `${updated.name} has no active stages remaining.`,
        data: {
          type: "project_stages_updated",
          projectId: updated.id,
          stageIds: Array.isArray(data.stage_ids) ? data.stage_ids : [],
        },
        excludeUserId: userId,
      });

      // Notify the actor's manager about the project stages change
      const assignedIds = Array.isArray(updated?.assigned_to)
        ? updated.assigned_to.map((u: any) => u?.id).filter(Boolean)
        : [];
      try {
        await sendManagerNotification({
          actorUserId: userId,
          userModel,
          sendNotificationsUsecase,
          title: "Project Stages Changed (Team)",
          body: Array.isArray(data.stage_ids) && data.stage_ids.length > 0
            ? `{actorName} updated stages of "${updated?.name}" to: ${data.stage_ids.map((id: string) => stageMap.get(id)?.name).join(", ")}.`
            : `{actorName} completed the last active stage for "${updated?.name}".`,
          data: {
            type: "project_stages_updated",
            projectId: updated?.id,
            stageIds: Array.isArray(data.stage_ids) ? data.stage_ids : [],
            managerNotification: true,
          },
          existingRecipientIds: [...assignedIds, updated?.created_by].filter(Boolean),
        });
      } catch (err) {
        logger.error("Failed to send manager notifications for concurrent stage update", err);
      }

      return updated;
    }

    const stage = await stageModel.findById(data.stage_id);
    if (!stage) {
      throw new ValidationError(
        "The selected stage does not exist or is no longer active.",
      );
    }

    // Resolve the previous stage name for notification messages.
    // project.stage_name can be null when the project is served from cache
    // and the stage JOIN was not populated, so we look it up explicitly.
    const fromStageResult = project.stage_id
      ? await stageModel.findById(project.stage_id)
      : null;
    const fromStageName: string =
      (fromStageResult?.name as string | undefined) ??
      (project.stage_name as string | undefined) ??
      'Unknown Stage';

    const expectedStartDate =
      data.expected_start_date !== undefined &&
      data.expected_start_date !== null &&
      data.expected_start_date !== ""
        ? new Date(data.expected_start_date)
        : null;
    const expectedEndDate =
      data.expected_end_date !== undefined &&
      data.expected_end_date !== null &&
      data.expected_end_date !== ""
        ? new Date(data.expected_end_date)
        : null;

    if (expectedStartDate && Number.isNaN(expectedStartDate.getTime())) {
      throw new ValidationError("Expected start date must be a valid date.");
    }

    if (expectedEndDate && Number.isNaN(expectedEndDate.getTime())) {
      throw new ValidationError("Expected end date must be a valid date.");
    }

    if ((expectedStartDate && !expectedEndDate) || (!expectedStartDate && expectedEndDate)) {
      throw new ValidationError(
        "Expected start date and expected end date must be provided together.",
      );
    }

    if (
      expectedStartDate &&
      expectedEndDate &&
      expectedEndDate < expectedStartDate
    ) {
      throw new ValidationError(
        "Expected end date cannot be earlier than the expected start date.",
      );
    }
 
    const history = [...normalizeProjectTimeline(project.timeline).timeline];
    const now = new Date().toISOString();
 
    const isCommissioningStage = (stageName?: string | null) =>
      (stageName || "").trim().toLowerCase() === "commissioning";
    const isLeavingCommissioningStage =
      isCommissioningStage(project.stage_name) && !isCommissioningStage(stage.name);
 
    const isVisitedStage = (entry: any) =>
      Boolean(entry?.actual_start_date || entry?.actual_end_date);
 
    const currentStageEntryIndexFromEnd = [...history]
      .reverse()
      .findIndex((entry) => entry.stage_id === project.stage_id);
 
    const currentStageEntryIndex =
      currentStageEntryIndexFromEnd === -1
        ? -1
        : history.length - 1 - currentStageEntryIndexFromEnd;
 
    const targetStageEntryIndex = history.findIndex(
      (entry) => entry.stage_id === data.stage_id,
    );

    const resolveExpectedDates = (existingEntry?: any) => ({
      expected_start_date:
        data.expected_start_date ??
        existingEntry?.metadata?.stage_report?.expected_start_date ??
        existingEntry?.expected_start_date ??
        null,
      expected_end_date:
        data.expected_end_date ??
        existingEntry?.metadata?.stage_report?.expected_end_date ??
        existingEntry?.expected_end_date ??
        null,
    });



    const hasExpectedDateUpdate =
      data.expected_start_date !== undefined || data.expected_end_date !== undefined;

    if (project.stage_id === data.stage_id && !hasExpectedDateUpdate) {
      throw new ValidationError("Project is already on this stage.");
    }

    if (project.stage_id === data.stage_id) {
      const currentExpectedDates = resolveExpectedDates(
        currentStageEntryIndex === -1 ? undefined : history[currentStageEntryIndex],
      );

      if (currentStageEntryIndex === -1) {
        history.push({
          stage_id: stage.id,
          stage_name: stage.name,
          expected_start_date: currentExpectedDates.expected_start_date,
          expected_end_date: currentExpectedDates.expected_end_date,
          actual_start_date: project.created_at?.toISOString?.() ?? now,
          actual_end_date: null,
          changed_by: userId,
          changed_at: now,
          source_type: sourceContext.source_type ?? "project",
          source_activity_id: sourceContext.activity_id ?? null,
          source_activity_name: sourceContext.activity_name ?? null,
          source_activity_created_at: sourceContext.activity_created_at ?? null,
          source_notes: sourceContext.notes ?? null,
          metadata: {
            stage_report: {
              expected_start_date: currentExpectedDates.expected_start_date,
              expected_end_date: currentExpectedDates.expected_end_date,
              source_type: sourceContext.source_type ?? "project",
              source_activity_id: sourceContext.activity_id ?? null,
              source_activity_name: sourceContext.activity_name ?? null,
              source_activity_created_at: sourceContext.activity_created_at ?? null,
              source_notes: sourceContext.notes ?? null,
            },
          },
        });
      } else {
        history[currentStageEntryIndex] = {
          ...history[currentStageEntryIndex],
          stage_id: stage.id,
          stage_name: stage.name,
          expected_start_date: currentExpectedDates.expected_start_date,
          expected_end_date: currentExpectedDates.expected_end_date,
          changed_by: userId,
          changed_at: now,
          source_type:
            sourceContext.source_type ??
            history[currentStageEntryIndex].source_type ??
            "project",
          source_activity_id:
            sourceContext.activity_id ??
            history[currentStageEntryIndex].source_activity_id ??
            null,
          source_activity_name:
            sourceContext.activity_name ??
            history[currentStageEntryIndex].source_activity_name ??
            null,
          source_activity_created_at:
            sourceContext.activity_created_at ??
            history[currentStageEntryIndex].source_activity_created_at ??
            null,
          source_notes:
            sourceContext.notes ??
            history[currentStageEntryIndex].source_notes ??
            null,
          metadata: {
            ...(history[currentStageEntryIndex].metadata ?? {}),
            stage_report: {
              expected_start_date: currentExpectedDates.expected_start_date,
              expected_end_date: currentExpectedDates.expected_end_date,
              source_type:
                sourceContext.source_type ??
                history[currentStageEntryIndex]?.metadata?.stage_report?.source_type ??
                history[currentStageEntryIndex]?.source_type ??
                "project",
              source_activity_id:
                sourceContext.activity_id ??
                history[currentStageEntryIndex]?.metadata?.stage_report?.source_activity_id ??
                history[currentStageEntryIndex]?.source_activity_id ??
                null,
              source_activity_name:
                sourceContext.activity_name ??
                history[currentStageEntryIndex]?.metadata?.stage_report?.source_activity_name ??
                history[currentStageEntryIndex]?.source_activity_name ??
                null,
              source_activity_created_at:
                sourceContext.activity_created_at ??
                history[currentStageEntryIndex]?.metadata?.stage_report?.source_activity_created_at ??
                history[currentStageEntryIndex]?.source_activity_created_at ??
                null,
              source_notes:
                sourceContext.notes ??
                history[currentStageEntryIndex]?.metadata?.stage_report?.source_notes ??
                history[currentStageEntryIndex]?.source_notes ??
                null,
            },
          },
        };
      }
 
      const updatedCurrentStage = await projectModel.update(
        projectId,
        {
          timeline: buildProjectTimeline(history),
        },
        userId,
      );
 
      if (!updatedCurrentStage) {
        logger.warn("Project not found after expected dates update", {
          projectId,
          userId,
        });
        throw new NotFoundError("Project");
      }
 
      logger.info("Project stage expected dates updated successfully", {
        projectId,
        userId,
        stageId: stage.id,
      });
 
      return updatedCurrentStage;
    }
 
    if (
      history.some(
        (entry) => entry.stage_id === data.stage_id && isVisitedStage(entry),
      )
    ) {
      throw new ValidationError(
        "This project cannot be moved back to a stage that was already completed.",
      );
    }

    if (currentStageEntryIndex === -1) {
      history.push({
        stage_id: project.stage_id,
        stage_name: project.stage_name ?? "Unknown Stage",
        expected_start_date: null,
        expected_end_date: null,
        actual_start_date: project.created_at?.toISOString?.() ?? now,
        actual_end_date: now,
        changed_by: project.created_by,
        changed_at: project.created_at?.toISOString?.() ?? now,
        source_type: "project",
        source_activity_id: null,
        source_activity_name: null,
        source_activity_created_at: null,
        source_notes: null,
      });
    } else {
      history[currentStageEntryIndex] = {
        ...history[currentStageEntryIndex],
        actual_end_date: history[currentStageEntryIndex].actual_end_date ?? now,
      };
    }

    let commissioningCompletedAt: Date | null = null;

    const targetExpectedDates = resolveExpectedDates(
      targetStageEntryIndex === -1 ? undefined : history[targetStageEntryIndex],
    );
    const nextStageEntry = {
      stage_id: stage.id,
      stage_name: stage.name,
      expected_start_date: targetExpectedDates.expected_start_date,
      expected_end_date: targetExpectedDates.expected_end_date,
      actual_start_date: now,
      actual_end_date: null,
      changed_by: userId,
      changed_at: now,
      source_type: sourceContext.source_type ?? "project",
      source_activity_id: sourceContext.activity_id ?? null,
      source_activity_name: sourceContext.activity_name ?? null,
      source_activity_created_at: sourceContext.activity_created_at ?? null,
      source_notes: sourceContext.notes ?? null,
      metadata: {
        stage_report: {
          expected_start_date: targetExpectedDates.expected_start_date,
          expected_end_date: targetExpectedDates.expected_end_date,
          source_type: sourceContext.source_type ?? "project",
          source_activity_id: sourceContext.activity_id ?? null,
          source_activity_name: sourceContext.activity_name ?? null,
          source_activity_created_at: sourceContext.activity_created_at ?? null,
          source_notes: sourceContext.notes ?? null,
        },
      },
    };
 
    if (
      targetStageEntryIndex !== -1 &&
      !isVisitedStage(history[targetStageEntryIndex])
    ) {
      history[targetStageEntryIndex] = {
        ...history[targetStageEntryIndex],
        ...nextStageEntry,
      };
    } else {
      history.push(nextStageEntry);
    }
 
    if (isLeavingCommissioningStage) {
      const entryIndex =
        currentStageEntryIndex !== -1
          ? currentStageEntryIndex
          : history.findIndex((entry) => entry.stage_id === project.stage_id);

      if (entryIndex !== -1) {
        const existingEnd = history[entryIndex]?.actual_end_date ?? null;
        if (!existingEnd) {
          history[entryIndex] = {
            ...history[entryIndex],
            actual_end_date: now,
          };
          commissioningCompletedAt = new Date(now);
        } else {
          commissioningCompletedAt = new Date(existingEnd);
        }
      } else {
        commissioningCompletedAt = new Date(now);
      }
    }

    const updated = await projectModel.update(
      projectId,
      {
        stage_id: stage.id,
        timeline: buildProjectTimeline(history),
        commissioning_date:
          !project.commissioning_date && commissioningCompletedAt
            ? commissioningCompletedAt
            : undefined,
        commissioning_invoice_email_sent:
          isCommissioningStage(stage.name) && !project.commissioning_date
            ? false
            : undefined,
      },
      userId,
    );
 
    if (!updated) {
      logger.warn("Project not found after stage change", {
        projectId,
        userId,
      });
      throw new NotFoundError("Project");
    }
 
    logger.info("Project stage changed successfully", {
      projectId,
      userId,
      fromStageId: project.stage_id,
      toStageId: stage.id,
      sourceType: sourceContext.source_type ?? "project",
      sourceActivityId: sourceContext.activity_id ?? null,
    });

    await notifyProjectUsers({
      project: updated,
      sendNotificationsUsecase,
      title: "Project Stage Changed",
      body: `${updated?.name} moved from ${fromStageName} to ${stage.name}.`,
      data: {
        type: "project_stage_changed",
        projectId: updated?.id,
        fromStageId: project.stage_id,
        fromStageName,
        toStageId: stage.id,
        toStageName: stage.name,
      },
      excludeUserId: userId,
    });

    // Notify the actor's manager about the project stage change
    const assignedIds = Array.isArray(updated?.assigned_to)
      ? updated.assigned_to.map((u: any) => u?.id).filter(Boolean)
      : [];
    await sendManagerNotification({
      actorUserId: userId,
      userModel,
      sendNotificationsUsecase,
      title: 'Project Stage Changed (Team)',
      body: `{actorName} moved "${updated?.name}" from ${fromStageName} to ${stage.name}.`,
      data: {
        type: 'project_stage_changed',
        projectId: updated?.id,
        fromStageId: project.stage_id,
        fromStageName,
        toStageId: stage.id,
        toStageName: stage.name,
        managerNotification: true,
      },
      existingRecipientIds: [...assignedIds, updated?.created_by].filter(Boolean),
      logger,
    });

    const shouldAttemptCommissioningInvoiceAlert =
      (isCommissioningStage(stage.name) || Boolean(updated?.commissioning_date)) &&
      !Boolean(updated?.commissioning_invoice_email_sent);

    if (shouldAttemptCommissioningInvoiceAlert) {
      await sendCommissioningInvoiceAlerts(updated, userId);
    }

    return updated;
  };
};
 
export default changeProjectStageUsecase;
 
