import {
  canBeSalesTargetAssignee,
  canCreateSalesTargets,
} from "./reportAccess.helpers";

const ALLOWED_PERIOD_TYPES = new Set(["year", "quarter", "month", "week"]);
const PARENT_PERIOD_BY_CHILD: Record<string, "year" | "quarter" | "month" | null> = {
  year: null,
  quarter: "year",
  month: "quarter",
  week: "month",
};
const CHILD_PERIOD_BY_PARENT: Record<string, "quarter" | "month" | "week" | null> = {
  year: "quarter",
  quarter: "month",
  month: "week",
  week: null,
};
const MONTH_NAME_TO_CALENDAR_NUMBER: Record<string, number> = {
  january: 1,
  february: 2,
  march: 3,
  april: 4,
  may: 5,
  june: 6,
  july: 7,
  august: 8,
  september: 9,
  october: 10,
  november: 11,
  december: 12,
};

const getFinancialQuarterFromCalendarMonth = (calendarMonth: number) => {
  if (calendarMonth >= 4 && calendarMonth <= 6) return 1;
  if (calendarMonth >= 7 && calendarMonth <= 9) return 2;
  if (calendarMonth >= 10 && calendarMonth <= 12) return 3;
  return 4; // Jan-Mar
};

const createSalesTargetUsecase = ({
  Database,
  reportModel,
  userModel,
  sendNotificationUsecase,
  AuthorizationError,
  ValidationError,
  ConflictError,
  NotFoundError,
  logger,
}: any) => {
  const assertChildrenWithinParentTarget = async ({
    parentTarget,
    childTargetAmount,
    excludeChildId,
    transaction,
  }: {
    parentTarget: any;
    childTargetAmount: number;
    excludeChildId?: string | null;
    transaction?: any;
  }) => {
    const existingChildrenTotal = await reportModel.getDirectChildrenTargetAmountTotal(
      parentTarget.id,
      excludeChildId ?? null,
      transaction,
    );
    const projectedTotal = Number((existingChildrenTotal + Number(childTargetAmount ?? 0)).toFixed(2));
    const parentAmount = Number(parentTarget.target_amount ?? 0);

    if (projectedTotal > Number(parentAmount.toFixed(2))) {
      throw new ValidationError(
        `Cumulative ${String(parentTarget.period_type ?? "parent")} child targets cannot exceed the parent target amount. Please update the parent target first.`,
      );
    }
  };

  const assertParentCanCoverExistingChildren = async ({
    parentTargetId,
    parentTargetAmount,
    transaction,
  }: {
    parentTargetId: string;
    parentTargetAmount: number;
    transaction?: any;
  }) => {
    const existingChildrenTotal = await reportModel.getDirectChildrenTargetAmountTotal(
      parentTargetId,
      null,
      transaction,
    );
    if (Number(existingChildrenTotal.toFixed(2)) > Number(Number(parentTargetAmount ?? 0).toFixed(2))) {
      throw new ValidationError(
        "Parent target amount cannot be less than the cumulative target amount of linked child targets.",
      );
    }
  };

  const isDateRangeWithinParent = (
    childStart: string,
    childEnd: string,
    parentStart: string | null | undefined,
    parentEnd: string | null | undefined,
  ) => {
    if (!parentStart || !parentEnd) return false;
    return childStart >= parentStart && childEnd <= parentEnd;
  };

  return async (payload: any, currentUser: any) => {
    if (!canCreateSalesTargets(currentUser)) {
      throw new AuthorizationError("You are not allowed to create sales targets");
    }

    const periodType = String(payload.period_type ?? "").trim().toLowerCase();
    if (!ALLOWED_PERIOD_TYPES.has(periodType)) {
      throw new ValidationError("period_type must be one of year, quarter, month, or week");
    }

    const startDate = new Date(payload.start_date);
    const endDate = new Date(payload.end_date);

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      throw new ValidationError("Invalid target date range");
    }

    if (endDate < startDate) {
      throw new ValidationError("end_date cannot be before start_date");
    }

    const weekNumber =
      payload.week_number === undefined || payload.week_number === null
        ? null
        : Number(payload.week_number);
    let quarterNumber =
      payload.quarter_number === undefined || payload.quarter_number === null
        ? null
        : Number(payload.quarter_number);
    const monthNumber =
      payload.month_number === undefined || payload.month_number === null
        ? null
        : Number(payload.month_number);
    const monthName =
      payload.month_name === undefined || payload.month_name === null
        ? null
        : String(payload.month_name).trim();
    const requestedParentId =
      payload.parent_id === undefined || payload.parent_id === null
        ? null
        : String(payload.parent_id).trim();

    if (periodType === "week" && (!weekNumber || weekNumber < 1 || weekNumber > 53)) {
      throw new ValidationError("week_number must be between 1 and 53 for weekly targets");
    }

    if (periodType !== "week" && weekNumber !== null) {
      throw new ValidationError("week_number is only allowed for weekly targets");
    }

    if (periodType === "quarter" || periodType === "month") {
      if (!quarterNumber || quarterNumber < 1 || quarterNumber > 4) {
        throw new ValidationError("quarter_number must be between 1 and 4 for quarterly and monthly targets");
      }
    }

    if (periodType === "year" || periodType === "week") {
      if (quarterNumber !== null) {
        throw new ValidationError("quarter_number is only allowed for quarterly and monthly targets");
      }
    }

    if (periodType === "month") {
      if (!monthNumber || monthNumber < 1 || monthNumber > 12) {
        throw new ValidationError("month_number must be between 1 and 12 for monthly targets");
      }
      if (!monthName) {
        throw new ValidationError("month_name is required for monthly targets");
      }

      const normalizedMonthName = monthName.toLowerCase();
      const calendarMonthFromName = MONTH_NAME_TO_CALENDAR_NUMBER[normalizedMonthName];
      if (!calendarMonthFromName) {
        throw new ValidationError("month_name must be a valid month");
      }

      if (monthNumber !== calendarMonthFromName) {
        throw new ValidationError(
          `month_number does not match month_name ${monthName}. Expected ${calendarMonthFromName}`,
        );
      }

      const derivedQuarter = getFinancialQuarterFromCalendarMonth(calendarMonthFromName);
      if (quarterNumber === null) {
        quarterNumber = derivedQuarter;
      } else if (quarterNumber !== derivedQuarter) {
        throw new ValidationError(
          `quarter_number does not match financial-year quarter for ${monthName}. Expected Q${derivedQuarter}`,
        );
      }
    }

    if (periodType !== "month") {
      if (monthNumber !== null) {
        throw new ValidationError("month_number is only allowed for monthly targets");
      }
      if (monthName) {
        throw new ValidationError("month_name is only allowed for monthly targets");
      }
    }

    const rawAssigneeIds = Array.isArray(payload.assigned_to_user_ids)
      ? payload.assigned_to_user_ids
      : payload.assigned_to_user_id
        ? [payload.assigned_to_user_id]
        : [currentUser.id];

    const assigneeIds = Array.from(
      new Set(
        rawAssigneeIds
          .map((value: unknown) => String(value ?? "").trim())
          .filter(Boolean),
      ),
    );

    if (!assigneeIds.length) {
      throw new ValidationError("Unable to resolve target assignee");
    }

    // getUserById uses effective permissions (role or explicit), which we rely on here.
    const assignees = await Promise.all(
      assigneeIds.map((assigneeId) => userModel.getUserById(assigneeId)),
    );

    assignees.forEach((assignee, index) => {
      if (!assignee) {
        throw new NotFoundError(`Assignee ${assigneeIds[index]}`);
      }

      if (!canBeSalesTargetAssignee(assignee)) {
        throw new ValidationError(
          "Targets can only be assigned to users who have own sales target access",
        );
      }
    });

    try {
      const transaction = await Database.beginTransaction();
      let committed = false;

      try {
        const targets = [];
        for (const assigneeId of assigneeIds) {
          let resolvedParentId: string | null = null;
          const expectedParentPeriod = PARENT_PERIOD_BY_CHILD[periodType] ?? null;

          if (expectedParentPeriod) {
            if (requestedParentId) {
              const parentTarget = await reportModel.findSalesTargetById(requestedParentId, transaction);
              if (!parentTarget) {
                throw new NotFoundError(`Parent sales target ${requestedParentId}`);
              }

              if (parentTarget.period_type !== expectedParentPeriod) {
                throw new ValidationError(
                  `Invalid parent target period. ${periodType} targets must use a ${expectedParentPeriod} parent.`,
                );
              }

              if (String(parentTarget.assigned_to_user_id ?? "") !== assigneeId) {
                throw new ValidationError("Parent target assignee must match child target assignee");
              }

              if (String(parentTarget.report_year ?? "") !== String(payload.report_year ?? "").trim()) {
                throw new ValidationError("Parent target report_year must match child target report_year");
              }

              if (
                !isDateRangeWithinParent(
                  payload.start_date,
                  payload.end_date,
                  parentTarget.start_date,
                  parentTarget.end_date,
                )
              ) {
                throw new ValidationError("Child target dates must fall within parent target date range");
              }

              if (
                periodType === "month" &&
                quarterNumber !== null &&
                Number(parentTarget.quarter_number ?? 0) !== Number(quarterNumber)
              ) {
                throw new ValidationError("Monthly target quarter_number must match the selected parent quarter");
              }

              await assertChildrenWithinParentTarget({
                parentTarget,
                childTargetAmount: Number(payload.target_amount ?? 0),
                transaction,
              });

              resolvedParentId = parentTarget.id;
            } else {
              const candidates = await reportModel.listCandidateSalesTargetParents(
                {
                  assigned_to_user_id: assigneeId,
                  report_year: String(payload.report_year ?? "").trim(),
                  parent_period_type: expectedParentPeriod,
                  start_date: payload.start_date,
                  end_date: payload.end_date,
                  quarter_number: periodType === "month" ? quarterNumber : null,
                },
                transaction,
              );

              if (candidates.length > 1) {
                throw new ValidationError(
                  `Multiple matching ${expectedParentPeriod} targets found. Please provide parent_id explicitly.`,
                );
              }

              if (candidates[0]) {
                await assertChildrenWithinParentTarget({
                  parentTarget: candidates[0],
                  childTargetAmount: Number(payload.target_amount ?? 0),
                  transaction,
                });
              }

              resolvedParentId = candidates[0]?.id ?? null;
            }
          }

          const existing = await reportModel.findDuplicateSalesTarget(
            {
              assigned_to_user_id: assigneeId,
              report_year: String(payload.report_year ?? "").trim(),
              period_type: periodType,
              month_number: monthNumber,
              quarter_number: quarterNumber,
              week_number: weekNumber,
            },
            transaction,
          );

          if (existing) {
            throw new ConflictError(
              `A sales target already exists for this user for the specified ${periodType} period`,
            );
          }

          const target = await reportModel.createSalesTarget(
            {
              report_name: payload.report_name,
              report_year: payload.report_year,
              period_type: periodType,
              quarter_number: quarterNumber,
              month_number: monthNumber,
              month_name: monthName,
              start_date: payload.start_date,
              end_date: payload.end_date,
              target_amount: payload.target_amount,
              week_number: weekNumber,
              parent_id: resolvedParentId,
              assigned_to_user_id: assigneeId,
              assigned_by_user_id: currentUser.id,
              is_active: payload.is_active ?? true,
              created_by: currentUser.id,
            },
            transaction,
          );

          targets.push(target);

          const created = target;
          const childPeriod = CHILD_PERIOD_BY_PARENT[created?.period_type ?? ""] ?? null;
          if (childPeriod && created?.assigned_to_user_id && created?.report_year) {
            await reportModel.attachChildSalesTargets(
              {
                id: created.id,
                assigned_to_user_id: created.assigned_to_user_id,
                report_year: created.report_year,
                period_type: created.period_type,
                start_date: created.start_date,
                end_date: created.end_date,
                quarter_number: created.quarter_number ?? null,
              },
              childPeriod,
              transaction,
            );
            await assertParentCanCoverExistingChildren({
              parentTargetId: created.id,
              parentTargetAmount: Number(created.target_amount ?? 0),
              transaction,
            });
          }
        }

        await Database.commitTransaction(transaction);
        committed = true;

        logger.info("Sales target created successfully", {
          reportTargetIds: targets.map((target: any) => target?.id),
          assignedToUserIds: assigneeIds,
          assignedByUserId: currentUser.id,
        });

        for (const target of targets) {
          if (!target?.assigned_to_user_id) continue;
          try {
            const periodLabel = target.week_number ? `Week ${target.week_number}` : target.period_type;
            await sendNotificationUsecase({
              userId: target.assigned_to_user_id,
              title: "Sales target assigned",
              body: `You have been assigned a ${periodLabel} sales target for ${target.report_year}. Target: INR ${target.target_amount}.`,
              data: {
                reportTargetId: target.id,
                periodType: target.period_type,
                reportYear: target.report_year,
                weekNumber: target.week_number ?? null,
                startDate: target.start_date ?? null,
                endDate: target.end_date ?? null,
                targetAmount: target.target_amount,
                assignedByUserId: currentUser.id,
              },
            });
          } catch (error: any) {
            logger.error("Failed to send sales target assignment notification", {
              reportTargetId: target?.id,
              assignedToUserId: target?.assigned_to_user_id,
              error: error?.message,
            });
          }
        }

        return targets.length === 1 ? targets[0] : targets;
      } catch (error) {
        if (!committed) {
          await Database.rollbackTransaction(transaction);
        }
        throw error;
      }
    } catch (error: any) {
      if (error?.code === "23505") {
        throw new ConflictError("A sales target already exists for this user and period");
      }
      throw error;
    }
  };
};

export default createSalesTargetUsecase;
