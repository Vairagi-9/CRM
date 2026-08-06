import type {
  DashboardActivityStatistics,
  DashboardBusiestProjectItem,
  DashboardFilters,
  DashboardPersonalSalesTargetItem,
  DashboardProjectStageSummaryItem,
  DashboardResponse,
  DashboardSalesTargetSummary,
  DashboardTicketStatistics,
  DashboardUser,
  InvoiceSummary,
  OrderSummary,
} from "../../types";

  const getDashboardSummaryUsecaseFactory = ({
  userModel,
  orderModel,
  invoiceModel,
  testingDeviceModel,
  leadModel,
  followUpModel,
  getCompanySummaryUsecase,
  getProjectBoardUsecase,
  listProjectsUsecase,
  listTasksUsecase,
  getTaskStatisticsUsecase,
  getActivityStatisticsUsecase,
  listRecentActivitiesDashboardUsecase,
  listTicketsUsecase,
  getTicketStatisticsUsecase,
  getOrderSummaryUsecase,
  listOrdersUsecase,
  getInvoiceSummaryUsecase,
  listInvoicesUsecase,
  getReportDashboardUsecase,
  listReportTargetsUsecase,
  listSalesTargetSummaryUsecase,
  cacheGet,
  cacheSet,
  AuthorizationError,
  logger,
}: any) => {
  const DASHBOARD_CACHE_TTL = 60;
  const DASHBOARD_CACHE_VERSION = "v29";
  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  const SALES_TARGET_PERIOD_ORDER = ["week", "month", "quarter", "year"] as const;

  const hasAnyPermission = (userPermissions: string[], candidates: string[]) =>
    candidates.some((permission) => userPermissions.includes(permission));

  const normalizeDepartmentKey = (value: unknown) =>
    String(value ?? "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "");

  const isAfterSalesSupportDepartment = (department: unknown) =>
    normalizeDepartmentKey(department) === "aftersalessupport";

  const isSalesDepartment = (department: unknown) =>
    normalizeDepartmentKey(department) === "sales";

  type DashboardSalesTargetPeriodKey = (typeof SALES_TARGET_PERIOD_ORDER)[number];

  const isDashboardSalesTargetPeriodKey = (
    value: string,
  ): value is DashboardSalesTargetPeriodKey =>
    SALES_TARGET_PERIOD_ORDER.includes(value as DashboardSalesTargetPeriodKey);

  const toUtcDateOnly = (value: unknown) => {
    if (!value) return null;
    const normalized = String(value).slice(0, 10);
    const parsed = new Date(`${normalized}T00:00:00.000Z`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  };

  const getSalesTargetPeriodPriority = (periodType?: string | null) => {
    const normalizedPeriod = String(periodType ?? "").toLowerCase();
    const index = SALES_TARGET_PERIOD_ORDER.findIndex((period) => period === normalizedPeriod);
    return index === -1 ? SALES_TARGET_PERIOD_ORDER.length : index;
  };

  const isSalesTargetCurrent = (
    target: Pick<DashboardPersonalSalesTargetItem, "start_date" | "end_date">,
    referenceDate: Date,
  ) => {
    const startDate = toUtcDateOnly(target.start_date);
    const endDate = toUtcDateOnly(target.end_date);

    if (!startDate || !endDate) {
      return false;
    }

    return startDate.getTime() <= referenceDate.getTime() && referenceDate.getTime() <= endDate.getTime();
  };

  const sortDashboardSalesTargets = (
    targets: DashboardPersonalSalesTargetItem[],
    referenceDate: Date,
  ) =>
    [...targets].sort((left, right) => {
      const leftCurrent = isSalesTargetCurrent(left, referenceDate);
      const rightCurrent = isSalesTargetCurrent(right, referenceDate);
      if (leftCurrent !== rightCurrent) {
        return leftCurrent ? -1 : 1;
      }

      const leftActive = Boolean(left.is_active);
      const rightActive = Boolean(right.is_active);
      if (leftActive !== rightActive) {
        return leftActive ? -1 : 1;
      }

      const leftPeriodPriority = getSalesTargetPeriodPriority(left.period_type);
      const rightPeriodPriority = getSalesTargetPeriodPriority(right.period_type);
      if (leftPeriodPriority !== rightPeriodPriority) {
        return leftPeriodPriority - rightPeriodPriority;
      }

      const leftStart = toUtcDateOnly(left.start_date)?.getTime() ?? 0;
      const rightStart = toUtcDateOnly(right.start_date)?.getTime() ?? 0;
      if (leftStart !== rightStart) {
        return rightStart - leftStart;
      }

      return String(left.report_name ?? "").localeCompare(String(right.report_name ?? ""));
    });

  const buildDashboardSalesTargetSummary = (
    targets: DashboardPersonalSalesTargetItem[],
    referenceDate: Date,
  ): DashboardSalesTargetSummary => {
    const sortedTargets = sortDashboardSalesTargets(targets, referenceDate);
    const byPeriod: DashboardSalesTargetSummary["byPeriod"] = {
      week: [],
      month: [],
      quarter: [],
      year: [],
    };

    sortedTargets.forEach((target) => {
      const normalizedPeriod = String(target.period_type ?? "").toLowerCase();
      if (!isDashboardSalesTargetPeriodKey(normalizedPeriod)) {
        return;
      }

      byPeriod[normalizedPeriod].push(target);
    });

    const highlights: DashboardSalesTargetSummary["highlights"] = {
      week: byPeriod.week[0] ?? null,
      month: byPeriod.month[0] ?? null,
      quarter: byPeriod.quarter[0] ?? null,
      year: byPeriod.year[0] ?? null,
    };

    const current =
      SALES_TARGET_PERIOD_ORDER
        .map((period) => highlights[period])
        .find((target): target is DashboardPersonalSalesTargetItem => Boolean(target && isSalesTargetCurrent(target, referenceDate))) ??
      SALES_TARGET_PERIOD_ORDER
        .map((period) => highlights[period])
        .find((target): target is DashboardPersonalSalesTargetItem => Boolean(target)) ??
      sortedTargets[0] ??
      null;

    return {
      current,
      counts: {
        total: sortedTargets.length,
        active: sortedTargets.filter((target) => Boolean(target.is_active)).length,
        byPeriod: {
          week: byPeriod.week.length,
          month: byPeriod.month.length,
          quarter: byPeriod.quarter.length,
          year: byPeriod.year.length,
        },
      },
      highlights,
      byPeriod,
    };
  };

  const buildDashboardCacheKey = (filters: DashboardFilters, user: DashboardUser) => {
    const normalizedPermissions = [...(user.permissions ?? [])].sort();

    return `dashboard:${DASHBOARD_CACHE_VERSION}:${JSON.stringify({
      user_id: user.id,
      role: user.role,
      department: normalizeDepartmentKey(user.department) || null,
      permissions: normalizedPermissions,
      filters: {
        project_id: filters.project_id ?? null,
        report_target_id: filters.report_target_id ?? null,
        date_from: filters.date_from ?? null,
        date_to: filters.date_to ?? null,
      },
    })}`;
  };

  const resolveReportTargetId = async (requestedReportTargetId?: string) => {
    if (requestedReportTargetId) {
      return requestedReportTargetId;
    }

    const activeTargets = await listReportTargetsUsecase({
      is_active: true,
      page: 1,
      limit: 1,
      sortBy: "updated_at",
      sortOrder: "desc",
    });

    const activeTargetId = activeTargets?.targets?.[0]?.id;
    if (activeTargetId) {
      return activeTargetId;
    }

    const latestTargets = await listReportTargetsUsecase({
      page: 1,
      limit: 1,
      sortBy: "updated_at",
      sortOrder: "desc",
    });

    return latestTargets?.targets?.[0]?.id ?? undefined;
  };

  const toMonthStart = (value: unknown) => {
    const date = new Date(String(value ?? ""));
    if (Number.isNaN(date.getTime())) return null;
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
  };

  const toMonthLabel = (date: Date) =>
    date.toLocaleString("en-US", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });

  const formatUtcDate = (date: Date) => date.toISOString().slice(0, 10);

  const normalizeReportMonthRevenue = (month: any) => {
    const monthStartValue = String(month?.month_start ?? "");
    const monthStartDate = new Date(`${monthStartValue}T00:00:00.000Z`);
    const hasValidMonthStart = !Number.isNaN(monthStartDate.getTime());

    return {
      month_number: hasValidMonthStart
        ? monthStartDate.getUTCMonth() + 1
        : Number(month?.month_number ?? 0),
      month_name: hasValidMonthStart
        ? monthStartDate.toLocaleDateString("en-US", {
            month: "long",
            timeZone: "UTC",
          })
        : String(month?.month_name ?? ""),
      month_start: monthStartValue,
      revenue: Number(month?.revenue ?? 0),
      target_amount: Number(month?.target_amount ?? 0),
      achievement_percent: Number(month?.achievement_percent ?? 0),
      status: month?.status,
    };
  };

  const toUtcDayStart = (value: unknown) => {
    const date = new Date(String(value ?? ""));
    if (Number.isNaN(date.getTime())) return null;
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  };

  const DASHBOARD_TIME_ZONE = process.env.DAILY_DIGEST_TIMEZONE?.trim() || "Asia/Kolkata";

  const getLocalDateKey = (date: Date, timeZone: string) => {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });

    const parts = formatter.formatToParts(date);
    const get = (type: string) => parts.find((part) => part.type === type)?.value || "";
    const year = Number(get("year"));
    const month = get("month");
    const day = get("day");
    if (!year || !month || !day) {
      return date.toISOString().slice(0, 10);
    }

    return `${year}-${month}-${day}`;
  };

  const getInvoiceAchievementDate = (invoice: any) =>
    toUtcDayStart(invoice?.pi_date ?? invoice?.created_at);

  const getInvoiceAchievementAmount = (invoice: any) =>
    Number(invoice?.advance_amount ?? 0);

  const buildRevenueTrendSections = (
    invoices: any[],
    now: Date,
    reportDashboard?: any | null,
  ) => {
    const validInvoices = invoices
      .map((invoice) => ({
        date: getInvoiceAchievementDate(invoice),
        revenue: getInvoiceAchievementAmount(invoice),
      }))
      .filter((entry): entry is { date: Date; revenue: number } => Boolean(entry.date));

    const reportStart = toUtcDayStart(reportDashboard?.target?.start_date);
    const reportEnd = toUtcDayStart(reportDashboard?.target?.end_date);

    const scopedInvoices = validInvoices.filter(({ date }) => {
      if (reportStart && date < reportStart) return false;
      if (reportEnd && date > reportEnd) return false;
      return true;
    });

    const latestScopedInvoiceDate = scopedInvoices.reduce<Date | null>((latest, entry) => {
      if (!latest || entry.date.getTime() > latest.getTime()) {
        return entry.date;
      }
      return latest;
    }, null);

    const effectiveEnd = (() => {
      if (reportStart && now.getTime() < reportStart.getTime()) {
        return latestScopedInvoiceDate ?? reportStart;
      }

      if (reportEnd && reportEnd.getTime() < now.getTime()) {
        return latestScopedInvoiceDate && latestScopedInvoiceDate.getTime() < reportEnd.getTime()
          ? latestScopedInvoiceDate
          : reportEnd;
      }

      return latestScopedInvoiceDate && latestScopedInvoiceDate.getTime() > now.getTime()
        ? latestScopedInvoiceDate
        : now;
    })();
    const effectiveEndDayStart = new Date(
      Date.UTC(
        effectiveEnd.getUTCFullYear(),
        effectiveEnd.getUTCMonth(),
        effectiveEnd.getUTCDate(),
      ),
    );
    const last30Start = new Date(effectiveEndDayStart);
    last30Start.setUTCDate(last30Start.getUTCDate() - 29);

    if (reportStart && last30Start < reportStart) {
      last30Start.setTime(reportStart.getTime());
    }

    if (reportEnd && last30Start > reportEnd) {
      last30Start.setTime(reportEnd.getTime());
    }

    const dailyRevenueMap = new Map<string, number>();
    for (
      let cursor = new Date(last30Start);
      cursor.getTime() <= effectiveEndDayStart.getTime();
      cursor.setUTCDate(cursor.getUTCDate() + 1)
    ) {
      dailyRevenueMap.set(formatUtcDate(cursor), 0);
    }

    scopedInvoices.forEach(({ date, revenue }) => {
      const key = formatUtcDate(date);
      if (dailyRevenueMap.has(key)) {
        dailyRevenueMap.set(key, Number(((dailyRevenueMap.get(key) ?? 0) + revenue).toFixed(2)));
      }
    });

    const last30DaysRevenue = Array.from(dailyRevenueMap.entries()).map(([date, revenue]) => {
      const currentDate = new Date(`${date}T00:00:00.000Z`);
      return {
        date,
        label: currentDate.toLocaleDateString("en-US", {
          day: "numeric",
          month: "short",
          timeZone: "UTC",
        }),
        revenue,
      };
    });

    const weekwiseRevenueMap = new Map<string, { week_start: string; week_end: string; revenue: number }>();
    last30DaysRevenue.forEach((entry) => {
      const currentDate = new Date(`${entry.date}T00:00:00.000Z`);
      const dayOfWeek = currentDate.getUTCDay();
      const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      const weekStart = new Date(currentDate);
      weekStart.setUTCDate(currentDate.getUTCDate() - diffToMonday);
      const weekEnd = new Date(weekStart);
      weekEnd.setUTCDate(weekStart.getUTCDate() + 6);

      if (reportStart && weekStart < reportStart) {
        weekStart.setTime(reportStart.getTime());
      }
      if (reportEnd && weekEnd > reportEnd) {
        weekEnd.setTime(reportEnd.getTime());
      }

      const weekKey = formatUtcDate(weekStart);
      const bucket = weekwiseRevenueMap.get(weekKey) ?? {
        week_start: formatUtcDate(weekStart),
        week_end: formatUtcDate(weekEnd),
        revenue: 0,
      };
      bucket.revenue = Number((bucket.revenue + entry.revenue).toFixed(2));
      weekwiseRevenueMap.set(weekKey, bucket);
    });

    const weekwiseRevenue = Array.from(weekwiseRevenueMap.values())
      .sort((left, right) => left.week_start.localeCompare(right.week_start))
      .map((entry) => ({
        ...entry,
        label: `${entry.week_start} to ${entry.week_end}`,
      }));

    const monthwiseRevenue = Array.isArray(reportDashboard?.monthwise_revenue)
      ? reportDashboard.monthwise_revenue
          .map((month: any) => normalizeReportMonthRevenue(month))
          .sort((left: any, right: any) => left.month_start.localeCompare(right.month_start))
      : (() => {
          const monthwiseRevenueMap = new Map<string, number>();
          const monthBaseInvoices = reportStart || reportEnd ? scopedInvoices : validInvoices;

          monthBaseInvoices.forEach(({ date, revenue }) => {
            const monthStart = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
            const monthKey = formatUtcDate(monthStart);
            monthwiseRevenueMap.set(
              monthKey,
              Number(((monthwiseRevenueMap.get(monthKey) ?? 0) + revenue).toFixed(2)),
            );
          });

          return Array.from(monthwiseRevenueMap.entries())
            .sort((left, right) => left[0].localeCompare(right[0]))
            .map(([month_start, revenue], index) => {
              const monthDate = new Date(`${month_start}T00:00:00.000Z`);
              return {
                month_number: index + 1,
                month_name: monthDate.toLocaleDateString("en-US", {
                  month: "long",
                  timeZone: "UTC",
                }),
                month_start,
                revenue,
                target_amount: 0,
                achievement_percent: 0,
                status: "achieved" as const,
              };
            });
        })();

    const yearlyRevenueMap = scopedInvoices.reduce((map, { date, revenue }) => {
      const year = date.getUTCFullYear();
      map.set(year, Number(((map.get(year) ?? 0) + revenue).toFixed(2)));
      return map;
    }, new Map<number, number>());

    const yearlyRevenue = Array.from(yearlyRevenueMap.entries())
      .sort((left, right) => left[0] - right[0])
      .map(([year, revenue]) => ({
        year,
        revenue,
      }));

    return {
      last30DaysRevenue,
      weekwiseRevenue,
      monthwiseRevenue,
      yearlyRevenue,
    };
  };

  const calculateAgeDays = (value: unknown, now: Date) => {
    const date = new Date(String(value ?? ""));
    if (Number.isNaN(date.getTime())) return 0;
    return Math.max(0, Math.floor((now.getTime() - date.getTime()) / MS_PER_DAY));
  };

  const getProjectTimelineEntries = (project: any) => {
    const timelineEntries = Array.isArray(project?.timeline?.timeline)
      ? [...project.timeline.timeline]
      : [];

    timelineEntries.sort(
      (left: any, right: any) =>
        new Date(String(left?.changed_at ?? 0)).getTime() -
        new Date(String(right?.changed_at ?? 0)).getTime(),
    );

    return timelineEntries;
  };

  const getProjectCurrentStageInfo = (project: any, now: Date) => {
    const timelineEntries = getProjectTimelineEntries(project);
    const currentStageEntry =
      timelineEntries.find((entry: any) => String(entry?.stage_id ?? "") === String(project?.stage_id ?? "")) ??
      timelineEntries[timelineEntries.length - 1];

    const changedAt = new Date(String(currentStageEntry?.changed_at ?? project?.updated_at ?? project?.created_at ?? now));
    const safeChangedAt = Number.isNaN(changedAt.getTime()) ? now : changedAt;

    return {
      stage_id: String(project?.stage_id ?? currentStageEntry?.stage_id ?? ""),
      stage_name: String(project?.stage_name ?? currentStageEntry?.stage_name ?? "Unknown Stage"),
      changed_at: safeChangedAt,
      expected_end_date: currentStageEntry?.expected_end_date ?? null,
      actual_end_date: currentStageEntry?.actual_end_date ?? null,
      timelineEntries,
    };
  };

  const toFiniteNumber = (value: unknown) => {
    const numeric = Number(value ?? 0);
    return Number.isFinite(numeric) ? numeric : 0;
  };

  const roundPercentage = (value: number) => Number(value.toFixed(2));

  const resolveDashboardTaskScopeUserIds = async (user: DashboardUser) => {
    const fallbackUserIds = [user.id];

    if (!user?.id || typeof userModel?.getMyReportees !== "function") {
      return fallbackUserIds;
    }

    try {
      const reporteesResult = await userModel.getMyReportees(
        { managerId: user.id },
        1,
        5000,
      );

      const reporteeIds = Array.isArray(reporteesResult?.users)
        ? reporteesResult.users
            .map((reportee: any) =>
              typeof reportee?.id === "string" ? reportee.id.trim() : "",
            )
            .filter(Boolean)
        : [];

      return Array.from(new Set([user.id, ...reporteeIds]));
    } catch (error: any) {
      logger.warn("Failed to resolve dashboard task scope, falling back to current user", {
        userId: user.id,
        error: error?.message ?? String(error),
      });
      return fallbackUserIds;
    }
  };

  return async (filters: DashboardFilters, user: DashboardUser): Promise<DashboardResponse> => {
    const permissions = user.permissions ?? [];
    const isSuperAdmin = user.role === "super_admin";

    const canReadCompanies =
      isSuperAdmin ||
      hasAnyPermission(permissions, ["company:read", "company:manage", "*"]);
    const canReadContacts =
      isSuperAdmin ||
      hasAnyPermission(permissions, ["contact:read", "contact:manage", "contact:read:assigned", "*"]);
    const canReadTestingDevices =
      isSuperAdmin ||
      hasAnyPermission(permissions, ["testing:read", "testing:manage", "*"]);
    const canReadAllProjects =
      isSuperAdmin ||
      hasAnyPermission(permissions, ["project:read:all", "*"]);
    const canReadAssignedProjects =
      isSuperAdmin || permissions.includes("project:read:assigned");
    const canReadOwnProjects = isSuperAdmin || permissions.includes("project:read:own");
    const canReadProjects =
      canReadAllProjects || canReadAssignedProjects || canReadOwnProjects;
    const canReadTasks =
      isSuperAdmin ||
      hasAnyPermission(permissions, [
        "task:read:all",
        "task:read:assigned",
        "task:manage",
        "*",
      ]);
    const canReadActivities =
      isSuperAdmin ||
      hasAnyPermission(permissions, [
        "activity:read:all",
        "activity:read:own",
        "activity:manage",
        "*",
      ]);
    const canReadTickets =
      isSuperAdmin ||
      hasAnyPermission(permissions, [
        "ticket:read:all",
        "ticket:read:assigned",
        "ticket:manage",
        "*",
      ]);
    const canReadOrdersAll =
      isSuperAdmin ||
      hasAnyPermission(permissions, ["order:read", "*"]);
    const canReadOrdersOwn =
      hasAnyPermission(permissions, ["order:read:own"]);
    const canReadOrders = canReadOrdersAll || canReadOrdersOwn;
    const canReadInvoices =
      isSuperAdmin ||
      hasAnyPermission(permissions, [
        "invoice:read",
        "invoice:read:assigned",
        "invoice:manage",
        "*",
      ]);
    const canReadReports =
      isSuperAdmin ||
      hasAnyPermission(permissions, ["report:read", "*"]);
    const canReadSalesReports =
      isSuperAdmin ||
      hasAnyPermission(permissions, [
        "report:read",
        "report:read:own",
        "report:read:team",
        "report:read:company",
        "report:create:team-target",
        "report:create:company",
        "*",
      ]);
    const isAdmin = user.role === "admin";
    const canReadAllLeads =
      isSuperAdmin ||
      hasAnyPermission(permissions, ["lead:read:all", "lead:manage", "*"]);

    const leadAccessModes: Array<"own" | "accessible" | "assigned" | "team"> = [];
    if (hasAnyPermission(permissions, ["lead:read:own", "lead:manage", "*"])) {
      leadAccessModes.push("own");
    }
    if (hasAnyPermission(permissions, ["lead:read:accessible", "lead:manage", "*"])) {
      leadAccessModes.push("accessible");
      if (isAdmin) {
        leadAccessModes.push("team");
      }
    }
    if (hasAnyPermission(permissions, ["lead:read:assigned", "lead:manage", "*"])) {
      leadAccessModes.push("assigned");
    }

    const canReadLeads = canReadAllLeads || leadAccessModes.length > 0;
    const canReadFollowUps =
      Boolean(followUpModel?.getDueStatsByUser) &&
      Boolean(followUpModel?.getRecentByUser) &&
      (isSuperAdmin ||
        hasAnyPermission(permissions, [
          "contact:read",
          "contact:read:assigned",
          "contact:manage",
          "file-contact:read:own",
          "file-contact:read:all",
          "file-contact:manage",
          "lead:read:all",
          "lead:read:accessible",
          "lead:read:own",
          "lead:read:assigned",
          "lead:manage",
          "*",
        ]));

    const hasReportees =
      !isSuperAdmin && typeof userModel?.getMyReportees === "function"
        ? (await userModel.getMyReportees({ managerId: user.id }, 1, 1))?.total > 0
        : false;

    // Dashboard "All leads" section should be visible only for privileged users.
    // Regular users may still access leads elsewhere based on their permissions,
    // but the dashboard must not show the global lead pipeline without explicit access.
    const canShowAllLeadsOnDashboard =
      (canReadAllLeads || leadAccessModes.includes("team")) &&
      (isSuperAdmin || (isAdmin && hasReportees));

    const leadAllVisibility: "all" | "team" | "self" = canShowAllLeadsOnDashboard
      ? canReadAllLeads
        ? "all"
        : "team"
      : "self";

    if (
      !canReadCompanies &&
      !canReadContacts &&
      !canReadTestingDevices &&
      !canReadProjects &&
      !canReadTasks &&
      !canReadActivities &&
      !canReadTickets &&
      !canReadOrders &&
      !canReadInvoices &&
      !canReadReports &&
      !canReadSalesReports &&
      !canReadLeads &&
      !canReadFollowUps
    ) {
      throw new AuthorizationError("You do not have permission to access dashboard data");
    }

    const now = new Date();
    const localDateKey = getLocalDateKey(now, DASHBOARD_TIME_ZONE);
    const last30ActivityStart = new Date(now);
    last30ActivityStart.setDate(last30ActivityStart.getDate() - 29);

    const activityFilters = {
      projectId: filters.project_id,
      dateFrom: filters.date_from,
      dateTo: filters.date_to,
    };
    const recentActivityFilters = {
      projectId: filters.project_id,
      dateFrom: last30ActivityStart.toISOString(),
      dateTo: now.toISOString(),
    };
    const last7DaysOrderStart = new Date(now);
    last7DaysOrderStart.setUTCDate(last7DaysOrderStart.getUTCDate() - 6);
    const last7DaysOrderFilters = {
      project_id: filters.project_id,
      order_date_from: formatUtcDate(last7DaysOrderStart),
      order_date_to: formatUtcDate(now),
      page: 1,
      limit: 20,
      sortBy: "order_date",
      sortOrder: "desc" as const,
    };
    const resolvedReportTargetId = canReadReports
      ? await resolveReportTargetId(filters.report_target_id)
      : undefined;
    const resolvedFilters = {
      ...filters,
      ...(resolvedReportTargetId ? { report_target_id: resolvedReportTargetId } : {}),
    };
    const dashboardTaskScopeUserIds =
      canReadTasks
        ? await resolveDashboardTaskScopeUserIds(user)
        : [];
    const dashboardCacheKey = buildDashboardCacheKey(resolvedFilters, user);

    const canSeeOrderDispatchInsights =
      canReadOrders &&
      typeof orderModel?.getDispatchInsights === "function" &&
      isAfterSalesSupportDepartment(user?.department);

    const canSeeCommissioningOrders =
      canReadOrders &&
      canReadInvoices &&
      (isSuperAdmin || (isAdmin && isSalesDepartment(user?.department)));

    const shouldShowTeamFollowUps =
      !isSuperAdmin &&
      canReadFollowUps &&
      typeof userModel?.getMyReportees === "function"
        ? hasReportees
        : false;
    const followUpVisibility: "self" | "team" | "all" = isSuperAdmin
      ? "all"
      : shouldShowTeamFollowUps
        ? "team"
        : "self";

    const cachedDashboard = await cacheGet(dashboardCacheKey);
      if (cachedDashboard) {
        logger.info("Dashboard cache hit", {
          userId: user.id,
          department: user?.department ?? null,
          canSeeOrderDispatchInsights,
          cacheKey: dashboardCacheKey,
        });
        if (cachedDashboard?.summary?.orders && "dailyInsights" in cachedDashboard.summary.orders) {
          delete cachedDashboard.summary.orders.dailyInsights;
        }
        return cachedDashboard;
      }

    logger.info("Building dashboard summary", {
      userId: user.id,
      role: user.role,
      department: user?.department ?? null,
      canSeeOrderDispatchInsights,
      canSeeCommissioningOrders,
      filters: resolvedFilters,
      sections: {
        companies: canReadCompanies,
        contacts: canReadContacts,
        testingDevices: canReadTestingDevices,
        projects: canReadProjects,
        tasks: canReadTasks,
        activities: canReadActivities,
        tickets: canReadTickets,
        orders: canReadOrders,
        invoices: canReadInvoices,
        reports: canReadReports,
        salesReports: canReadSalesReports,
        leads: canReadLeads,
      },
    });

		    const [
		      companySummary,
		      testingDeviceSummary,
		      projectBoard,
		      projectListResult,
		      taskListResult,
	      taskStatistics,
      activityStatistics,
      recentActivityStatistics,
      recentActivityResult,
      ticketListResult,
      ticketStatistics,
      orderSummary,
      orderDispatchInsightsRaw,
      recentOrderListResult,
      invoiceSummary,
      invoiceListResult,
	      reportDashboard,
      personalSalesTargetSummary,
      leadAllByStatus,
      leadMyByStatus,
      recentFollowUps,
      followUpsDue,
		    ] = await Promise.all([
		      canReadCompanies ? getCompanySummaryUsecase() : Promise.resolve(null),
		      canReadTestingDevices && testingDeviceModel?.getSummary
		        ? testingDeviceModel.getSummary({ project_id: filters.project_id ?? null })
		        : Promise.resolve(null),

	      canReadProjects
	        ? getProjectBoardUsecase(
	            {
              page: 1,
              limit: 5000,
            },
            user.id,
            permissions,
          )
        : Promise.resolve(null),
      canReadProjects
        ? listProjectsUsecase(
            {
              project_id: filters.project_id,
              page: 1,
              limit: 5000,
              sortBy: "commissioning_date",
              sortOrder: "asc",
            },
            user.id,
            permissions,
          )
        : Promise.resolve(null),
      canReadTasks
        ? listTasksUsecase(
            {
              for_user_ids: dashboardTaskScopeUserIds,
              project_id: filters.project_id,
              page: 1,
              limit: 5000,
              sortBy: "created_at",
              sortOrder: "desc",
            },
            user.id,
            user.role,
            permissions,
            true,
          )
        : Promise.resolve(null),
      canReadTasks
        ? getTaskStatisticsUsecase(
            user.id,
            permissions,
            filters.project_id,
            dashboardTaskScopeUserIds,
            true,
          )
        : Promise.resolve(null),
      canReadActivities
        ? getActivityStatisticsUsecase(activityFilters, user.id, permissions)
        : Promise.resolve(null),
      canReadActivities
        ? getActivityStatisticsUsecase(recentActivityFilters, user.id, permissions)
        : Promise.resolve(null),
      canReadActivities
        ? listRecentActivitiesDashboardUsecase(
            {
              project_id: filters.project_id,
              date_from: filters.date_from,
              date_to: filters.date_to,
              limit: 10,
            },
            user.id,
            permissions,
          )
        : Promise.resolve(null),
      canReadTickets
        ? listTicketsUsecase(
            {
              project_id: filters.project_id,
              page: 1,
              limit: 5000,
              sortBy: "created_at",
              sortOrder: "desc",
            },
            user.id,
            user.role,
            permissions,
          )
        : Promise.resolve(null),
      canReadTickets
        ? getTicketStatisticsUsecase(user.id, user.role, permissions, filters.project_id)
        : Promise.resolve(null),
      canReadOrders
        ? getOrderSummaryUsecase(filters, user.id, permissions)
        : Promise.resolve(null),
      canSeeOrderDispatchInsights
        ? orderModel.getDispatchInsights(
            !canReadOrdersAll && canReadOrdersOwn
              ? { ...filters, own_user_id: user.id }
              : filters,
            {
              localDate: localDateKey,
              timeZone: DASHBOARD_TIME_ZONE,
              limit: 20,
            }
          )
        : Promise.resolve(null),
      canReadOrders
        ? listOrdersUsecase(last7DaysOrderFilters, user.id, permissions)
        : Promise.resolve(null),
      canReadInvoices
        ? getInvoiceSummaryUsecase(filters, user)
        : Promise.resolve(null),
      canReadInvoices
        ? listInvoicesUsecase(
            {
              project_id: filters.project_id,
              pi_date_from: filters.date_from,
              pi_date_to: filters.date_to,
              page: 1,
              limit: 5000,
              sortBy: "pi_date",
              sortOrder: "asc",
            },
            user.id,
            permissions,
            user.role,
          )
        : Promise.resolve(null),
      canReadReports && resolvedReportTargetId
        ? getReportDashboardUsecase(resolvedReportTargetId)
        : Promise.resolve(null),
      canReadSalesReports
        ? listSalesTargetSummaryUsecase(
            {
              assigned_to_user_id: user.id,
              page: 1,
              limit: 200,
              sortBy: "start_date",
              sortOrder: "desc",
            },
            user,
          )
        : Promise.resolve(null),
      canShowAllLeadsOnDashboard && leadModel?.getStatusGroupedStats
        ? leadModel.getStatusGroupedStats({
            currentUserId: String(user.id),
            scope: "all",
            visibility: leadAllVisibility,
            ...(canReadAllLeads ? {} : { accessModes: leadAccessModes }),
          })
        : Promise.resolve({}),
	      !isSuperAdmin && (canReadAllLeads || leadAccessModes.includes("own")) && leadModel?.getStatusGroupedStats
	        ? leadModel.getStatusGroupedStats({
	            currentUserId: String(user.id),
	            scope: "mylead",
	            visibility: "self",
              accessModes: ["own"],
	          })
        : Promise.resolve({}),
        canReadFollowUps
          ? followUpModel.getRecentByUser({
              user_id: String(user.id),
              localDate: localDateKey,
              timeZone: DASHBOARD_TIME_ZONE,
              visibility: followUpVisibility,
              limit: 20,
            })
          : Promise.resolve(null),
        canReadFollowUps
          ? followUpModel.getDueStatsByUser({
              user_id: String(user.id),
              localDate: localDateKey,
              timeZone: DASHBOARD_TIME_ZONE,
              visibility: followUpVisibility,
              limitUpcoming: 20,
            })
          : Promise.resolve(null),
	    ]);

	    const normalizedProjectBoard = Array.isArray(projectBoard?.board) ? projectBoard.board : [];
	    const projectList = Array.isArray(projectListResult?.projects) ? projectListResult.projects : [];
	    const projectByPriority: Record<string, number> = {
	      high: 0,
      medium: 0,
      low: 0,
    };
    const projectStageCounts = projectList.reduce(
      (map: Map<string, DashboardProjectStageSummaryItem>, project: any) => {
        const stageId = String(project?.stage_id ?? "");
        const stageName = String(project?.stage_name ?? "Unknown Stage");
        const key = stageId || stageName;
        const existing = map.get(key) ?? {
          stage_id: stageId,
          stage_name: stageName,
          total: 0,
        };

        existing.total += 1;
        map.set(key, existing);

        const priority = String(project?.priority ?? "").toLowerCase();
        if (priority) {
          projectByPriority[priority] = (projectByPriority[priority] ?? 0) + 1;
        }

        return map;
      },
      new Map<string, DashboardProjectStageSummaryItem>(),
    );
    const totalProjects = Number(projectListResult?.pagination?.total ?? projectList.length);

    const projectByStage: DashboardProjectStageSummaryItem[] = normalizedProjectBoard.length
      ? normalizedProjectBoard.map((stage: any) => {
          const stageId = String(stage.id);
          const stageName = String(stage.name);
          const key = stageId || stageName;
          const countedStage = projectStageCounts.get(key);

          projectStageCounts.delete(key);

          return {
            stage_id: stageId,
            stage_name: stageName,
            total: countedStage?.total ?? 0,
          };
        })
      : [];

    if (projectStageCounts.size > 0) {
      projectByStage.push(
        ...(Array.from(projectStageCounts.values()) as DashboardProjectStageSummaryItem[]),
      );
    }

    let commissioningOrders: any[] = [];
    if (canSeeCommissioningOrders && typeof invoiceModel.getOutstandingCommissioningInvoices === "function") {
      const projectVisibilityFilter: {
        visibility_user_id?: string;
        visibility_scope?: "assigned" | "own" | "assigned_or_own";
      } = {};

      if (!canReadAllProjects) {
        if (canReadAssignedProjects && canReadOwnProjects) {
          projectVisibilityFilter.visibility_user_id = String(user.id);
          projectVisibilityFilter.visibility_scope = "assigned_or_own";
        } else if (canReadAssignedProjects) {
          projectVisibilityFilter.visibility_user_id = String(user.id);
          projectVisibilityFilter.visibility_scope = "assigned";
        } else if (canReadOwnProjects) {
          projectVisibilityFilter.visibility_user_id = String(user.id);
          projectVisibilityFilter.visibility_scope = "own";
        }
      }

      if (canReadAllProjects || projectVisibilityFilter.visibility_scope) {
        const outstandingCommissioningInvoices = await invoiceModel.getOutstandingCommissioningInvoices({
          project_id: filters.project_id ?? null,
          ...projectVisibilityFilter,
        });
        const invoicesByOrder: Map<string, any[]> = outstandingCommissioningInvoices.reduce(
          (map: Map<string, any[]>, invoice: any) => {
            const projectId = String(invoice.project_id ?? "");
            if (!projectId) return map;
            const orderId = invoice.order_id ? String(invoice.order_id) : "no-order";
            const key = `${projectId}:${orderId}`;
            const existing = map.get(key) ?? [];
            existing.push(invoice);
            map.set(key, existing);
            return map;
          },
          new Map<string, any[]>(),
        );

        commissioningOrders = Array.from(invoicesByOrder.values()).map((invoices) => {
          const firstInvoice = invoices[0] ?? {};
          const projectId = String(firstInvoice.project_id ?? "");
          const totalAmount = toFiniteNumber(firstInvoice.order_total_amount) || toFiniteNumber(firstInvoice.total_amount);
          const invoiceMilestoneAmount = (invoice: any) => {
            const advanceAmount = toFiniteNumber(invoice.advance_amount);
            if (advanceAmount > 0) return advanceAmount;
            const paidAmount = toFiniteNumber(invoice.paid_amount);
            if (paidAmount > 0) return paidAmount;
            return toFiniteNumber(invoice.total_amount);
          };
          const isPaidInvoice = (invoice: any) => String(invoice.status ?? "").toLowerCase() === "paid";
          const paidAmount = invoices.reduce(
            (sum: number, invoice: any) => sum + (isPaidInvoice(invoice) ? invoiceMilestoneAmount(invoice) : 0),
            0,
          );
          const dueAmount = invoices.reduce(
            (sum: number, invoice: any) => sum + (!isPaidInvoice(invoice) ? invoiceMilestoneAmount(invoice) : 0),
            0,
          );
          const percentageBase = totalAmount > 0 ? totalAmount : paidAmount + dueAmount;
          const paidPercentage = percentageBase > 0 ? roundPercentage((paidAmount / percentageBase) * 100) : 0;
          const unpaidPercentage = percentageBase > 0 ? roundPercentage((dueAmount / percentageBase) * 100) : 0;
          const unpaidInvoiceCount = invoices.filter((invoice: any) => !isPaidInvoice(invoice)).length;
          const poNumbers = Array.from(new Set(invoices.map((invoice: any) => invoice.po_number).filter(Boolean))) as string[];
          const soCodes = Array.from(new Set(invoices.map((invoice: any) => invoice.so_code).filter(Boolean))) as string[];
          const piNumbers = Array.from(new Set(invoices.map((invoice: any) => invoice.pi_number).filter(Boolean))) as string[];

          return {
            project_id: projectId,
            project_name: firstInvoice.project_name,
            stage_id: firstInvoice.stage_id,
            stage_name: firstInvoice.stage_name,
            commissioning_date: firstInvoice.commissioning_date ?? null,
            order_id: firstInvoice.order_id ?? null,
            po_number: poNumbers[0] ?? null,
            so_code: soCodes[0] ?? null,
            pi_number: piNumbers[0] ?? null,
            pi_numbers: piNumbers,
            total_amount: totalAmount,
            po_amount: totalAmount,
            invoiced_amount: invoices.reduce((sum: number, invoice: any) => sum + invoiceMilestoneAmount(invoice), 0),
            paid_amount: paidAmount,
            unpaid_amount: dueAmount,
            remaining_amount: dueAmount,
            due_amount: dueAmount,
            payment_percentage: paidPercentage,
            paid_percentage: paidPercentage,
            unpaid_percentage: unpaidPercentage,
            remaining_percentage: unpaidPercentage,
            invoice_count: invoices.length,
            unpaid_invoice_count: unpaidInvoiceCount,
            total_due_amount: dueAmount,
            invoices,
          };
        });
      }
    }

    const busiestProjectsMap = new Map<string, DashboardBusiestProjectItem>();

    normalizedProjectBoard.forEach((stage: any) => {
      const stageProjects = Array.isArray(stage.projects) ? stage.projects : [];
      stageProjects.forEach((project: any) => {
        const projectId = String(project.id);
        busiestProjectsMap.set(projectId, {
          project_id: projectId,
          project_name: String(project.name ?? ""),
          stage_id: String(stage.id),
          stage_name: String(stage.name),
          open_tasks: 0,
          open_activities: 0,
          open_tickets: 0,
          overdue_items: 0,
          busiest_score: 0,
        });
      });
	    });

	    const taskList = Array.isArray(taskListResult?.tasks) ? taskListResult.tasks : [];
	    const invoiceList = Array.isArray(invoiceListResult?.invoices) ? invoiceListResult.invoices : [];
	    taskList.forEach((task: any) => {
	      const projectId = task?.project_id ? String(task.project_id) : "";
	      const bucket = busiestProjectsMap.get(projectId);
      if (!bucket) return;

      const status = String(task?.status ?? "").toLowerCase();
      const isOpen = status !== "completed" && status !== "cancelled";
      if (isOpen) {
        bucket.open_tasks += 1;

        if (task?.due_date && new Date(task.due_date) < new Date()) {
          bucket.overdue_items += 1;
        }
      }
    });

    const activityByProject =
      (activityStatistics as DashboardActivityStatistics | null)?.breakdowns?.project ?? [];
    activityByProject.forEach((entry: any) => {
      const projectId = entry?.project_id ? String(entry.project_id) : "";
      const bucket = busiestProjectsMap.get(projectId);
      if (!bucket) return;

      const total = Number(entry?.total_activities ?? 0);
      const completed = Number(entry?.completed ?? 0);
      bucket.open_activities += Math.max(total - completed, 0);
    });

    const ticketList = Array.isArray(ticketListResult?.tickets)
      ? ticketListResult.tickets
      : [];
    const assignedProjects = projectList.slice(0, 10).map((project: any) => ({
      id: String(project?.id ?? project?.project_id ?? ""),
      name: String(project?.name ?? project?.project_name ?? "Project"),
      stage_name: String(project?.stage_name ?? project?.current_stage ?? "Unknown"),
      current_stage: String(project?.current_stage ?? project?.stage_name ?? "Unknown"),
    }));
    const recentTasks = taskList.slice(0, 10).map((task: any) => ({
      id: String(task?.id ?? task?.task_id ?? ""),
      title: String(task?.title ?? task?.name ?? "Task"),
      name: String(task?.name ?? task?.title ?? "Task"),
      status: String(task?.status ?? "todo"),
      priority: String(task?.priority ?? "medium"),
      due_date: task?.due_date ? new Date(task.due_date).toISOString() : null,
    }));
    const recentTickets = ticketList.slice(0, 10).map((ticket: any) => ({
      id: String(ticket?.id ?? ticket?.ticket_id ?? ""),
      title: String(ticket?.title ?? ticket?.subject ?? "Ticket"),
      subject: String(ticket?.subject ?? ticket?.title ?? "Ticket"),
      status: String(ticket?.status ?? "open"),
      priority: String(ticket?.priority ?? "medium"),
      department: String(ticket?.department ?? ""),
    }));
    const recentOrders = Array.isArray(recentOrderListResult?.orders)
      ? recentOrderListResult.orders.map((order: any) => ({
          id: String(order?.id ?? ""),
          po_number: order?.po_number ? String(order.po_number) : null,
          so_code: order?.so_code ? String(order.so_code) : null,
          project_name: String(order?.project_name ?? "Unassigned Project"),
          status: String(order?.status ?? ""),
          order_date: order?.order_date ? new Date(order.order_date).toISOString() : null,
          expected_dispatch_date:
            order?.expected_dispatch_date ? new Date(order.expected_dispatch_date).toISOString() : null,
          actual_dispatch_date:
            order?.actual_dispatch_date ? new Date(order.actual_dispatch_date).toISOString() : null,
          total_order_amount: Number(order?.total_order_amount ?? 0),
        }))
      : [];
    ticketList.forEach((ticket: any) => {
      const projectId = ticket?.project_id ? String(ticket.project_id) : "";
      const bucket = busiestProjectsMap.get(projectId);
      if (!bucket) return;

      const status = String(ticket?.status ?? "").toLowerCase();
      const isOpen = status !== "resolved" && status !== "closed";
      if (isOpen) {
        bucket.open_tickets += 1;

        if (ticket?.due_date && new Date(ticket.due_date) < new Date()) {
          bucket.overdue_items += 1;
        }
      }
    }); 

    const busiestProjects = Array.from(busiestProjectsMap.values())
      .map((project) => ({
        ...project,
        busiest_score:
          project.open_tasks +
          project.open_activities +
          project.open_tickets * 2 +
          project.overdue_items * 3,
      }))
      .filter((project) => project.busiest_score > 0)
      .sort(
        (left: DashboardBusiestProjectItem, right: DashboardBusiestProjectItem) =>
          right.busiest_score - left.busiest_score,
      )
      .slice(0, 5);
    const recentActivity = Array.isArray(recentActivityResult?.activities)
      ? recentActivityResult.activities.slice(0, 10).map((activity: any) => ({
          activity_id: String(activity?.id ?? ""),
          activity_name: String(activity?.name ?? "Untitled Activity"),
          project_id: activity?.project_id ? String(activity.project_id) : null,
          project_name: String(activity?.project_name ?? "Unassigned Project"),
          description: activity?.description ? String(activity.description) : null,
          created_at:
            activity?.created_at instanceof Date
              ? activity.created_at.toISOString()
              : String(activity?.created_at ?? ""),
        }))
      : [];

    const normalizedOrderSummary = orderSummary as OrderSummary | null;
    const normalizedInvoiceSummary = invoiceSummary as InvoiceSummary | null;
    const normalizedReportDashboard = reportDashboard as any | null;
    const normalizedPersonalSalesTargets = Array.isArray(personalSalesTargetSummary?.targets)
      ? personalSalesTargetSummary.targets
      : [];
    const personalSalesTargets = normalizedPersonalSalesTargets
      .filter((target: any) => String(target?.assigned_to_user_id ?? "") === String(user.id))
      .map((target: any): DashboardPersonalSalesTargetItem => ({
        id: String(target?.id ?? ""),
        report_name: String(target?.report_name ?? ""),
        report_year: String(target?.report_year ?? ""),
        period_type: String(target?.period_type ?? ""),
        quarter_number: target?.quarter_number == null ? null : Number(target.quarter_number),
        month_number: target?.month_number == null ? null : Number(target.month_number),
        month_name: target?.month_name == null ? null : String(target.month_name),
        week_number: target?.week_number == null ? null : Number(target.week_number),
        start_date: target?.start_date ? String(target.start_date) : null,
        end_date: target?.end_date ? String(target.end_date) : null,
        target_amount: Number(target?.target_amount ?? 0),
        achieved_amount: Number(target?.achieved_amount ?? 0),
        remaining_amount: Number(target?.remaining_amount ?? 0),
        variance_amount: Number(target?.variance_amount ?? 0),
        achievement_percent: Number(target?.achievement_percent ?? 0),
        status: String(target?.status ?? "achieved"),
        is_active: Boolean(target?.is_active),
        assigned_by_user_id: target?.assigned_by_user_id ? String(target.assigned_by_user_id) : null,
        assigned_by_name: target?.assigned_by_name ? String(target.assigned_by_name) : null,
        assigned_by_email: target?.assigned_by_email ? String(target.assigned_by_email) : null,
      }))
      .slice(0, 24);
    const salesTargetReferenceDate = toUtcDateOnly(now) ?? now;
    const sortedPersonalSalesTargets = sortDashboardSalesTargets(
      personalSalesTargets,
      salesTargetReferenceDate,
    );
    const salesTargetSummary = canReadSalesReports
      ? buildDashboardSalesTargetSummary(sortedPersonalSalesTargets, salesTargetReferenceDate)
      : undefined;
    const canReadTrends = user.role === "super_admin" && canReadInvoices;
    const revenueTrends = canReadTrends
      ? buildRevenueTrendSections(invoiceList, now, normalizedReportDashboard)
      : null;
    const recentActivityByProject =
      (recentActivityStatistics as DashboardActivityStatistics | null)?.breakdowns?.project ?? [];
    const projectStageLookup = projectList.reduce((map: Map<string, { project_name: string; stage_name: string }>, project: any) => {
      const projectId = String(project?.id ?? project?.project_id ?? "");
      if (!projectId) return map;
      map.set(projectId, {
        project_name: String(project?.name ?? project?.project_name ?? "Unnamed Project"),
        stage_name: String(project?.stage_name ?? project?.current_stage ?? "Unknown Stage"),
      });
      return map;
    }, new Map<string, { project_name: string; stage_name: string }>());
    const busiestProjectsByActivity = recentActivityByProject
      .map((entry: any) => {
        const projectId = String(entry?.project_id ?? "");
        const projectMeta = projectStageLookup.get(projectId);
        return {
          project_id: projectId,
          project_name: String(entry?.project_name ?? projectMeta?.project_name ?? "Unassigned Project"),
          stage_name: String(projectMeta?.stage_name ?? "Unknown Stage"),
          activity_count: Number(entry?.total_activities ?? 0),
        };
      })
      .filter((project: any) => project.project_id && project.activity_count > 0)
      .sort((left: any, right: any) => right.activity_count - left.activity_count)
      .slice(0, 5);

    const pipeline = {
      projects: canReadProjects
        ? {
            byStage: projectByStage,
          }
        : undefined,
      tasks: taskStatistics
        ? {
            byStatus: taskStatistics.byStatus,
            byPriority: taskStatistics.byPriority,
          }
        : undefined,
      activities: (activityStatistics as DashboardActivityStatistics | null)?.breakdowns
        ? {
            project: (activityStatistics as DashboardActivityStatistics | null)?.breakdowns?.project,
          }
        : undefined,
      tickets: (ticketStatistics as DashboardTicketStatistics | null)
        ? {
            byStatus: ticketStatistics.byStatus,
            byPriority: ticketStatistics.byPriority,
          }
        : undefined,
      orders: normalizedOrderSummary
        ? {
            byProject: normalizedOrderSummary.by_project
              .slice(0, 10)
              .map((entry: any) => ({
                total_amount: Number(entry?.total_amount ?? 0),
              })),
          }
        : undefined,
      invoices: normalizedInvoiceSummary
        ? {
            byStatus: normalizedInvoiceSummary.by_status,
          }
        : undefined,
    };

    const trends = {
      reports:
        canReadTrends && revenueTrends
          ? {
              monthwiseRevenue: revenueTrends.monthwiseRevenue,
              last30DaysRevenue: revenueTrends.last30DaysRevenue,
              weekwiseRevenue: revenueTrends.weekwiseRevenue,
              yearlyRevenue: revenueTrends.yearlyRevenue,
            }
          : undefined,
    };

		    const responseSections = {
		      companies: canReadCompanies,
		      contacts: canReadContacts,
		      testingDevices: canReadTestingDevices,
		      projects: canReadProjects,
		      tasks: canReadTasks,
		      activities: canReadActivities,
          followUps: canReadFollowUps,
	      tickets: canReadTickets,
	      orders: canReadOrders,
	      invoices: canReadInvoices,
	      reports: canReadReports,
	      salesReports: canReadSalesReports,
	      leads: canReadLeads,
	    };

		    const responseSummary = {
		      companies: companySummary,
		      testingDevices: testingDeviceSummary ?? undefined,
      leads: canReadLeads
        ? {
            all: canShowAllLeadsOnDashboard ? (leadAllByStatus ?? {}) : {},
            ...(isSuperAdmin ? {} : { mylead: leadMyByStatus ?? {} }),
          }
        : undefined,
	      personalSalesTargets: sortedPersonalSalesTargets.length > 0 ? sortedPersonalSalesTargets : undefined,
	      salesTargets: salesTargetSummary,
	      projects: canReadProjects
	        ? {
            total: totalProjects,
            byPriority: {
              high: Number(projectByPriority.high ?? 0),
              medium: Number(projectByPriority.medium ?? 0),
            },
            byStage: projectByStage,
          }
        : undefined,
      tasks: taskStatistics
        ? {
            total: taskStatistics.total,
            overdue: taskStatistics.overdue,
            completedToday: taskStatistics.completedToday,
            averageCompletionTime: taskStatistics.averageCompletionTime ?? null,
          }
        : undefined,
      tickets: ticketStatistics
        ? {
            total: ticketStatistics.total,
            overdue: ticketStatistics.overdue,
          }
        : undefined,
      orders: normalizedOrderSummary
        ? {
            total: normalizedOrderSummary.total,
            totalAmount: normalizedOrderSummary.total_amount,
            withExpectedDispatchDate: normalizedOrderSummary.with_expected_dispatch_date,
            withActualDispatchDate: normalizedOrderSummary.with_actual_dispatch_date,
            pendingDispatchCount: normalizedOrderSummary.pending_dispatch_count,
            last7DaysTotal: Number(recentOrderListResult?.pagination?.total ?? recentOrders.length),
            dispatchInsights: orderDispatchInsightsRaw ?? undefined,
          }
        : undefined,
	      invoices: normalizedInvoiceSummary
	        ? {
	            total: normalizedInvoiceSummary.total,
	            totalAmount: normalizedInvoiceSummary.total_amount,
	            paidAmount: normalizedInvoiceSummary.paid_amount,
	            dueAmount: normalizedInvoiceSummary.due_amount,
	          }
	        : undefined,
        recentFollowUps: recentFollowUps
          ? {
              visibility: followUpVisibility,
              total: recentFollowUps.total,
              localDate: recentFollowUps.localDate,
              timeZone: recentFollowUps.timeZone,
              follow_ups: recentFollowUps.follow_ups,
            }
          : undefined,
        followUpsDue: followUpsDue
          ? {
              visibility: followUpVisibility,
              dueToday: followUpsDue.dueToday,
              overdue: followUpsDue.overdue,
              upcoming: followUpsDue.upcoming,
            }
          : undefined,
        commissioningOrders: commissioningOrders.length > 0 ? commissioningOrders : undefined,
	    };

	    const response = {
	      sections: responseSections,
	      summary: responseSummary,
	      assignedProjects,
	      recentTasks,
	      recentTickets,
	      recentOrders,
      recentActivity: recentActivity.map((activity: any) => ({
        id: activity.activity_id,
        activity_name: activity.activity_name,
        project_name: activity.project_name,
        project_id: activity.project_id,
        description: activity.description,
        created_at: activity.created_at,
      })),
      pipeline,
      trends,
      busiestProjects: busiestProjectsByActivity.map((project) => ({
        project_id: project.project_id,
        project_name: project.project_name,
        stage_name: project.stage_name,
        activity_count: project.activity_count,
      })),
    };

    await cacheSet(dashboardCacheKey, response, DASHBOARD_CACHE_TTL);

    return response;
  };
};

export default getDashboardSummaryUsecaseFactory;
