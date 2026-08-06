import { useState, useEffect, useMemo, useCallback } from "react";
import { useQueries } from "@tanstack/react-query";
import { Zap, AlertTriangle, Ticket, FolderOpen, Loader2, X, ChevronLeft, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import HighchartsReact from "highcharts-react-official";
import * as Highcharts from "highcharts";
import { useMediaQuery } from "usehooks-ts";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setReportsSelectedTargetId } from "@/store/reportSlice";
import { api } from "@/services/api";
import { contactEndpoints, dashboardEndpoints } from "@/services/endpoints";
import { UserDashboardSkeleton } from "@/components/core/Skeleton/DashboardSkeleton";
import { useGetAllContactsQuery, useGetMyContactsQuery, type Contact as ContactListItem, type ContactListFilters, type ContactFollowUp } from "@/services/operations/contactAPI";
import { isSalesDepartment } from "@/utils/salesDepartment";
import { useTheme } from "./useTheme";
import { TASK_STATUS_COLORS, PRIORITY_COLORS, TICKET_STATUS_COLORS, STAGE_COLORS } from "./constants";
import { TasksVariablePieChart } from "./charts/TasksVariablePieChart";

type DashboardUserLike = {
  firstName?: string | null;
  fullName?: string | null;
  displayName?: string | null;
  email?: string | null;
};

type DashboardTaskItem = {
  id?: string;
  task_id?: string;
  _id?: string;
  title?: string;
  name?: string;
  status?: string;
  priority?: string;
  due_date?: string | null;
};

type DashboardTicketItem = {
  id?: string;
  ticket_id?: string;
  _id?: string;
  title?: string;
  subject?: string;
  status?: string;
  priority?: string;
  department?: string;
};

type DashboardProjectItem = {
  id?: string;
  project_id?: string;
  _id?: string;
  name?: string;
  project_name?: string;
  stage_name?: string;
  current_stage?: string;
};

type DashboardProjectStageItem = {
  stage_name?: string;
  current_stage?: string;
  total?: number;
};

type DashboardRecentActivityItem = {
  id?: string;
  activity_id?: string;
  project_id?: string | null;
  activity_name?: string;
  project_name?: string;
  description?: string;
  status?: string;
  priority?: string;
  created_at?: string;
};

type DashboardPersonalSalesTargetItem = {
  id: string;
  report_name?: string;
  report_year?: string;
  period_type?: string;
  quarter_number?: number | null;
  month_number?: number | null;
  month_name?: string | null;
  week_number?: number | null;
  parent_id?: string | null;
  assigned_to_user_id?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  target_amount?: number;
  achieved_amount?: number;
  remaining_amount?: number;
  variance_amount?: number;
  achievement_percent?: number;
  status?: string;
  is_active?: boolean;
};

type DashboardContactsBucket = {
  total?: number;
  contact_type?: string;
  new?: number;
  follow_up?: number;
  hot?: number;
  cold?: number;
  converted?: number;
  cancelled?: number;
  next_follow_ups?: number;
};

type DashboardLeadItem = {
  id: string;
  created_by?: string | null;
  contact_name?: string | null;
  company_name?: string | null;
};

type DashboardLeadStatusBucket = {
  total?: number;
  lead_ids?: string[];
  leads?: DashboardLeadItem[];
};

type DashboardLeadsData = {
  all?: Record<string, DashboardLeadStatusBucket>;
  mylead?: Record<string, DashboardLeadStatusBucket>;
};

type DashboardFollowUpsDueBucket = {
  total?: number;
  follow_up_ids?: string[];
  follow_ups?: Array<{
    id?: string;
    title?: string | null;
    description?: string | null;
    next_follow_up_date?: string | null;
  }>;
};

type DashboardFollowUpsDueData = {
  visibility?: string;
  dueToday?: DashboardFollowUpsDueBucket;
  overdue?: DashboardFollowUpsDueBucket;
  upcoming?: DashboardFollowUpsDueBucket;
};

type DashboardRecentFollowUpItem = {
  id?: string;
  contact_id?: string | null;
  title?: string | null;
  description?: string | null;
  status?: string | null;
  follow_up_type?: string | null;
  follow_up_date?: string | null;
  next_follow_up_date?: string | null;
  contact_type?: string | null;
  contact_name?: string | null;
  company_name?: string | null;
  import_file_id?: string | null;
  created_at?: string | null;
  created_by?: string | null;
  created_by_name?: string | null;
};

type DashboardRecentFollowUpsData = {
  visibility?: string;
  total?: number;
  localDate?: string;
  timeZone?: string;
  follow_ups?: DashboardRecentFollowUpItem[];
};

// ── Orders types ──────────────────────────────────────────────────────────
type OrderDispatchItem = {
  id?: string;
  po_number?: string;
  actual_dispatch_date?: string | null;
  expected_dispatch_date?: string | null;
};

type DashboardOrdersData = {
  total?: number;
  totalAmount?: number;
  withExpectedDispatchDate?: number;
  withActualDispatchDate?: number;
  pendingDispatchCount?: number;
  last7DaysTotal?: number;
  dispatchInsights?: {
    local_date?: string;
    time_zone?: string;
    dispatched_count?: number;
    expected_within_1_month_count?: number;
    expected_within_1_month?: OrderDispatchItem[];
    expected_within_2_months_count?: number;
    expected_within_2_months?: OrderDispatchItem[];
    last7days_pending_with_expected_count?: number;
    last7days_pending_with_expected?: OrderDispatchItem[];
    dispatched?: OrderDispatchItem[];
    pending_dispatch?: OrderDispatchItem[];
  };
};
// ─────────────────────────────────────────────────────────────────────────

type DashboardCommissioningOrder = {
  project_id?: string;
  order_id?: string;
  po_number?: string | null;
  so_code?: string | null;
  pi_number?: string | null;
  pi_numbers?: string[];
  project_name?: string | null;
  total_amount?: number;
  po_amount?: number;
  paid_amount?: number;
  due_amount?: number;
  unpaid_amount?: number;
  remaining_amount?: number;
  invoice_count?: number;
  invoiced_amount?: number;
  unpaid_invoice_count?: number;
  payment_percentage?: number;
  paid_percentage?: number;
  remaining_percentage?: number;
  unpaid_percentage?: number;
  total_due_amount?: number;
  invoices?: Array<{
    id?: string;
    pi_number?: string;
    advance_percent?: number;
    advance_amount?: number;
    pi_date?: string;
    total_amount?: number;
    paid_amount?: number;
    due_amount?: number;
    status?: string;
  }>;
};

type TestingDeviceStatusDevice = {
  device?: string | null;
  total?: number;
};

type TestingDeviceStatusTester = {
  tested_by?: string | null;
  tested_by_name?: string | null;
  total?: number;
  devices?: TestingDeviceStatusDevice[];
};

type TestingDeviceStatusGroup = {
  status?: string | null;
  total?: number;
  tested_by?: TestingDeviceStatusTester[];
};

type TestingDeviceProjectGroup = {
  project_id?: string;
  project_name?: string | null;
  total?: number;
  byStatus?: Record<string, number>;
};

type DashboardTestingDevicesData = {
  total?: number;
  byStatus?: TestingDeviceStatusGroup[];
  byProject?: TestingDeviceProjectGroup[];
};

type ContactStatusKey = "new" | "follow_up" | "hot" | "cold" | "converted" | "cancelled";
type LeadStatusKey = "new" | "follow_up" | "negotiation" | "technical_offer" | "hold" | "tellicalling" | "cancelled";
type FollowUpDueTabKey = "dueToday" | "overdue" | "upcoming";
type LeadPanelTabKey = "recentFollowUps" | "followUpsDue" | "leads";
type ContactBucketKey = "organization" | "my_contacts";
type DashboardSectionId = "contacts" | "tasksOverview" | "tasksPriority" | "salesTargets" | "currentActivity" | "assignedProjects" | "recentTasks" | "recentTickets" | "orders" | "commissioningInvoices" | "testingDevices";
type DashboardSectionConfig = {
  id: DashboardSectionId;
  short: string;
  visible?: boolean;
  renderMobile: () => React.ReactNode;
  renderDesktop?: () => React.ReactNode;
};

const LEAD_STATUS_ORDER: LeadStatusKey[] = ["new", "follow_up", "negotiation", "technical_offer", "hold", "tellicalling", "cancelled"];
const LEAD_STATUS_COLORS: Record<LeadStatusKey, string> = {
  new: "#2563EB",
  follow_up: "#F97316",
  negotiation: "#7C3AED",
  technical_offer: "#4F46E5",
  hold: "#EA580C",
  tellicalling: "#0891B2",
  cancelled: "#6B7280",
};

type UserDashboardData = {
  sections?: {
    tasks?: boolean;
    tickets?: boolean;
    projects?: boolean;
    reports?: boolean;
    salesReports?: boolean;
    followUps?: boolean;
    activities?: boolean;
  };
  contacts?: {
    total?: number;
    organization?: DashboardContactsBucket;
    my_contacts?: DashboardContactsBucket;
  };
  recentTasks?: DashboardTaskItem[];
  recentTickets?: DashboardTicketItem[];
  recentActivity?: DashboardRecentActivityItem[];
  assignedProjects?: DashboardProjectItem[];
  pipeline?: {
    tasks?: {
      byStatus?: Record<string, number>;
      byPriority?: Record<string, number>;
    };
    tickets?: {
      byStatus?: Record<string, number>;
      byPriority?: Record<string, number>;
    };
    projects?: {
      byStage?: DashboardProjectStageItem[];
    };
  };
  summary?: {
    contacts?: {
      total?: number;
      organization?: DashboardContactsBucket | null;
      my_contacts?: DashboardContactsBucket | null;
    };
    leads?: DashboardLeadsData;
    recentFollowUps?: DashboardRecentFollowUpsData;
    followUpsDue?: DashboardFollowUpsDueData;
    personalSalesTargets?: DashboardPersonalSalesTargetItem[];
    tasks?: {
      total?: number;
      overdue?: number;
    };
    tickets?: {
      total?: number;
    };
    projects?: {
      total?: number;
      byStage?: DashboardProjectStageItem[];
    };
    orders?: DashboardOrdersData;
    testingDevices?: DashboardTestingDevicesData;
    commissioningOrders?: DashboardCommissioningOrder[];
  };
  orders?: DashboardOrdersData;
  testingDevices?: DashboardTestingDevicesData;
};

const deriveDisplayName = (user?: DashboardUserLike | null) => {
  const firstToken = (value?: string | null) => value?.trim().split(" ").filter(Boolean)[0];
  const fallback = firstToken(user?.firstName) ?? firstToken(user?.fullName) ?? firstToken(user?.displayName);
  if (fallback) return fallback;
  if (user?.email) { const prefix = user.email.split("@")[0]; if (prefix) return prefix; }
  return "there";
};

export function UserDashboard() {
  const { user, permissions: authPermissions } = useAppSelector((s) => s.auth);
  const dispatch = useAppDispatch();
  const { isDark, text, sub, cardBg, cardBorder, cardShadow } = useTheme();
  const [data, setData] = useState<UserDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const displayName = useMemo(() => deriveDisplayName(user), [user]);

  const dashboardCardBg = isDark ? "#171717" : (cardBg || "#FFFFFF");
  const normalizedDepartment = String(user?.department ?? "").trim().toLowerCase();
  const isAfterSalesUser = normalizedDepartment === "after_sales_support" || normalizedDepartment === "after sales support" || normalizedDepartment === "after sales";
  const isSalesUser = !isAfterSalesUser && isSalesDepartment(user?.department);
  const isAdminSalesUser = (user?.role === "admin" || user?.role === "super_admin") && isSalesUser;
  
  const userPerms = authPermissions ?? user?.permissions ?? [];
  const hasContactPermission = user?.role === "super_admin" || userPerms.some((p: string) => p === "*" || p.startsWith("lead:") || p === "module:lead");

  const isMobile = useMediaQuery("(max-width: 639px)");
  const isBelowThirteen = useMediaQuery("(max-width: 1299px)");
  const isBelowNine = useMediaQuery("(max-width: 899px)");

  const cs: React.CSSProperties = { background: dashboardCardBg, border: `1px solid ${cardBorder}`, boxShadow: cardShadow, borderRadius: "1rem" };
  const navigate = useNavigate();
  const [activeMobileTab, setActiveMobileTab] = useState<DashboardSectionId>("contacts");
  const [activeSalesTargetIndex, setActiveSalesTargetIndex] = useState(0);
  const [activeLeadPanelTab, setActiveLeadPanelTab] = useState<LeadPanelTabKey>("recentFollowUps");
  const [activeFollowUpDueTab, setActiveFollowUpDueTab] = useState<FollowUpDueTabKey>("dueToday");
  const [activeLeadStatusTab, setActiveLeadStatusTab] = useState<LeadStatusKey | "all">("new");
  const [contactStatusModal, setContactStatusModal] = useState<{
    bucket: ContactBucketKey;
    status: ContactStatusKey;
  } | null>(null);

  const resolveTaskId = (task: DashboardTaskItem) => task?.id ?? task?.task_id ?? task?._id;
  const resolveTicketId = (ticket: DashboardTicketItem) => ticket?.id ?? ticket?.ticket_id ?? ticket?._id;
  const resolveProjectId = (project: DashboardProjectItem) => project?.id ?? project?.project_id ?? project?._id;
  const resolveActivityId = (activity: DashboardRecentActivityItem) => activity?.activity_id ?? activity?.id;
  const resolveOrderId = (order: OrderDispatchItem) => order?.id;

  const openTaskDetail = (task: DashboardTaskItem) => {
    const id = resolveTaskId(task);
    if (!id) return;
    navigate(`/tasks/${encodeURIComponent(id)}`);
  };
  const openTicketDetail = (ticket: DashboardTicketItem) => {
    const id = resolveTicketId(ticket);
    if (!id) return;
    navigate(`/tickets/${encodeURIComponent(id)}`);
  };
  const openProjectDetail = (project: DashboardProjectItem) => {
    const id = resolveProjectId(project);
    if (!id) return;
    navigate(`/projects/${encodeURIComponent(id)}`);
  };
  const openActivityDetail = (activity: DashboardRecentActivityItem) => {
    const projectId = activity?.project_id ? String(activity.project_id) : "";
    const activityId = resolveActivityId(activity);
    if (projectId && activityId) {
      navigate(`/projects/${encodeURIComponent(projectId)}/activity/${encodeURIComponent(activityId)}`);
      return;
    }
    if (projectId) {
      navigate(`/projects/${encodeURIComponent(projectId)}`);
      return;
    }
    navigate("/projects");
  };
  const openOrderDetail = (order: OrderDispatchItem) => {
    const id = resolveOrderId(order);
    if (!id) return;
    navigate(`/order/${encodeURIComponent(id)}`);
  };
  const openSalesTargetDetail = (targetId?: string) => {
    if (!targetId) {
      navigate("/reports");
      return;
    }
    dispatch(setReportsSelectedTargetId(String(targetId)));
    navigate("/reports");
  };
  const openLeadDetail = (leadId?: string | null) => {
    const normalizedLeadId = String(leadId ?? "").trim();
    if (!normalizedLeadId) return;
    navigate(`/leads/${encodeURIComponent(normalizedLeadId)}`);
  };
  const openFollowUpContactDetail = (followUp?: any) => {
    const contactType = String(followUp?.contact_type ?? "").trim();
    const contactId = String(followUp?.contact_id ?? followUp?.id ?? "").trim();
    if (contactType === "lead" && contactId) {
      navigate(`/leads/${encodeURIComponent(contactId)}`);
      return;
    }
    if (contactType === "file_contact" && contactId) {
      const importFileId = String(followUp?.import_file_id ?? "").trim();
      if (importFileId) {
        navigate(`/sales-imports/${encodeURIComponent(importFileId)}/contacts/${encodeURIComponent(contactId)}`);
        return;
      }
    }
    navigate("/follow-ups");
  };
  const fetchDashboard = useCallback(() => {
    api.get(dashboardEndpoints.GET_DASHBOARD)
      .then((response) => setData(response.data.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchDashboard();
    const refreshOnFocus = () => { fetchDashboard(); };
    const intervalId = window.setInterval(fetchDashboard, 30_000);
    window.addEventListener("focus", refreshOnFocus);
    document.addEventListener("visibilitychange", refreshOnFocus);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refreshOnFocus);
      document.removeEventListener("visibilitychange", refreshOnFocus);
    };
  }, [fetchDashboard]);

  const sections = data?.sections ?? {};
  const tasks = useMemo<DashboardTaskItem[]>(
    () => (Array.isArray(data?.recentTasks) ? data.recentTasks : []),
    [data],
  );
  const tickets = useMemo<DashboardTicketItem[]>(
    () => (Array.isArray(data?.recentTickets) ? data.recentTickets : []),
    [data],
  );
  const projects = useMemo<DashboardProjectItem[]>(
    () => (Array.isArray(data?.assignedProjects) ? data.assignedProjects : []),
    [data],
  );
  const recentActivities = useMemo<DashboardRecentActivityItem[]>(
    () => (Array.isArray(data?.recentActivity) ? data.recentActivity : []),
    [data],
  );

  const taskByStatus = useMemo<Record<string, number>>(
    () => data?.pipeline?.tasks?.byStatus ?? {},
    [data],
  );
  const taskByPriority = useMemo<Record<string, number>>(
    () => data?.pipeline?.tasks?.byPriority ?? {},
    [data],
  );
  const ticketByStatus = useMemo<Record<string, number>>(
    () => data?.pipeline?.tickets?.byStatus ?? {},
    [data],
  );
  const ticketByPriority = useMemo<Record<string, number>>(
    () => data?.pipeline?.tickets?.byPriority ?? {},
    [data],
  );
  const projectByStageList = useMemo<DashboardProjectStageItem[]>(
    () => data?.summary?.projects?.byStage ?? data?.pipeline?.projects?.byStage ?? [],
    [data],
  );
  const personalSalesTargets = useMemo<DashboardPersonalSalesTargetItem[]>(
    () => (Array.isArray(data?.summary?.personalSalesTargets) ? data.summary.personalSalesTargets : []),
    [data],
  );
  const effectivePersonalSalesTargets = useMemo(() => {
    const hasCoveringParent = (target: DashboardPersonalSalesTargetItem) => {
      if (target.parent_id) return true;
      const periodType = String(target.period_type ?? "").toLowerCase();
      const expectedParent =
        periodType === "quarter" ? "year"
          : periodType === "month" ? "quarter"
            : periodType === "week" ? "month"
              : null;
      if (!expectedParent) return false;
      return personalSalesTargets.some((parent) => {
        if (String(parent.period_type ?? "").toLowerCase() !== expectedParent) return false;
        if (String(parent.assigned_to_user_id ?? "") !== String(target.assigned_to_user_id ?? "")) return false;
        if (String(parent.report_year ?? "") !== String(target.report_year ?? "")) return false;
        if (!parent.start_date || !parent.end_date || !target.start_date || !target.end_date) return false;
        if (target.start_date < parent.start_date || target.end_date > parent.end_date) return false;
        if (
          periodType === "month" &&
          target.quarter_number != null &&
          Number(parent.quarter_number ?? 0) !== Number(target.quarter_number)
        ) { return false; }
        return true;
      });
    };
    return personalSalesTargets.filter((item) => !hasCoveringParent(item));
  }, [personalSalesTargets]);
  const shouldShowSalesTargetKpi = Boolean(data?.sections?.reports || data?.sections?.salesReports || effectivePersonalSalesTargets.length > 0);
  const primaryDepartmentSection: DashboardSectionId = isSalesUser
    ? "salesTargets"
    : isAfterSalesUser
      ? "orders"
      : "tasksPriority";

  const countByKeys = (source: Record<string, number>, keys: string[]) =>
    keys.reduce((total, key) => total + Number(source?.[key] ?? 0), 0);

  const taskStats = useMemo(() => ({
    total: Number(data?.summary?.tasks?.total ?? 0),
    overdue: Number(data?.summary?.tasks?.overdue ?? 0),
    completed: countByKeys(taskByStatus, ["completed"]),
    inprog: countByKeys(taskByStatus, ["in_progress", "inprogress"]),
    byStatus: taskByStatus,
    byPriority: taskByPriority,
  }), [data, taskByPriority, taskByStatus]);

  const myLeadStats = useMemo(() => {
    const scopedLeadBuckets = data?.summary?.leads?.mylead ?? {};
    const allLeadBuckets = data?.summary?.leads?.all ?? {};
    const sourceLeadBuckets = Object.keys(scopedLeadBuckets).length > 0 ? scopedLeadBuckets : allLeadBuckets;
    const formatLeadLabel = (value?: string) =>
      (value?.trim() ? value : "Unknown").replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
    const orderedKeys = [
      ...LEAD_STATUS_ORDER,
      ...Object.keys(sourceLeadBuckets).filter((key) => !LEAD_STATUS_ORDER.includes(key as LeadStatusKey)),
    ];

    const items = orderedKeys.map((status) => {
      const bucket = sourceLeadBuckets[status] ?? {};
      const leadsArr: Array<{ id: string; contact_name?: string | null; company_name?: string | null }> =
        Array.isArray(bucket.leads) ? bucket.leads : [];
      return {
        status,
        label: formatLeadLabel(status),
        total: Number(bucket.total ?? 0),
        leadIdCount: Array.isArray(bucket.lead_ids) ? bucket.lead_ids.length : 0,
        leadCount: leadsArr.length,
        previewLeadIds: Array.isArray(bucket.lead_ids)
          ? bucket.lead_ids.filter((id): id is string => Boolean(id))
          : leadsArr.map((l) => l.id).filter(Boolean),
        leads: leadsArr,
      };
    });

    return {
      total: items.reduce((sum, item) => sum + item.total, 0),
      totalStatuses: items.length,
      items,
    };
  }, [data]);

  const followUpsDueStats = useMemo(() => {
    const followUpsDue = data?.summary?.followUpsDue ?? {};
    const items = [
      {
        key: "dueToday",
        label: "Due Today",
        total: Number(followUpsDue.dueToday?.total ?? 0),
        ids: Array.isArray(followUpsDue.dueToday?.follow_up_ids)
          ? followUpsDue.dueToday?.follow_up_ids
          : Array.isArray(followUpsDue.dueToday?.follow_ups)
            ? followUpsDue.dueToday.follow_ups.map((followUp) => String(followUp?.id ?? "")).filter(Boolean)
            : [],
        records: Array.isArray(followUpsDue.dueToday?.follow_ups) ? followUpsDue.dueToday.follow_ups : [],
        color: "#F97316",
      },
      {
        key: "overdue",
        label: "Overdue",
        total: Number(followUpsDue.overdue?.total ?? 0),
        ids: Array.isArray(followUpsDue.overdue?.follow_up_ids)
          ? followUpsDue.overdue?.follow_up_ids
          : Array.isArray(followUpsDue.overdue?.follow_ups)
            ? followUpsDue.overdue.follow_ups.map((followUp) => String(followUp?.id ?? "")).filter(Boolean)
            : [],
        records: Array.isArray(followUpsDue.overdue?.follow_ups) ? followUpsDue.overdue.follow_ups : [],
        color: "#EF4444",
      },
      {
        key: "upcoming",
        label: "Upcoming",
        total: Number(followUpsDue.upcoming?.total ?? 0),
        ids: Array.isArray(followUpsDue.upcoming?.follow_up_ids)
          ? followUpsDue.upcoming?.follow_up_ids
          : Array.isArray(followUpsDue.upcoming?.follow_ups)
            ? followUpsDue.upcoming.follow_ups.map((followUp) => String(followUp?.id ?? "")).filter(Boolean)
            : [],
        records: Array.isArray(followUpsDue.upcoming?.follow_ups) ? followUpsDue.upcoming.follow_ups : [],
        color: "#0EA5E9",
      },
    ] as const;

    return {
      visibility: followUpsDue.visibility ?? "self",
      total: items.reduce((sum, item) => sum + item.total, 0),
      items,
    };
  }, [data]);

  const recentFollowUps = useMemo<DashboardRecentFollowUpItem[]>(
    () => (Array.isArray(data?.summary?.recentFollowUps?.follow_ups) ? data.summary.recentFollowUps.follow_ups : []),
    [data],
  );
  const showRecentFollowUps = Boolean(data?.sections?.followUps || data?.summary?.recentFollowUps) && recentFollowUps.length > 0;
  const effectiveActiveLeadPanelTab: LeadPanelTabKey =
    !showRecentFollowUps && activeLeadPanelTab === "recentFollowUps"
      ? "followUpsDue"
      : activeLeadPanelTab;

  const followUpDueIds = useMemo(() => {
    const seen = new Set<string>();
    const collected: string[] = [];

    followUpsDueStats.items.forEach((item) => {
      item.ids.forEach((followUpId) => {
        if (!followUpId || seen.has(followUpId)) return;
        seen.add(followUpId);
        collected.push(followUpId);
      });
    });

    return collected;
  }, [followUpsDueStats]);

  const followUpDueQueries = useQueries({
    queries: followUpDueIds.map((followUpId) => ({
      queryKey: ["dashboard", "follow-up-due", followUpId],
      queryFn: async () => {
        const response = await api.get<{ data: ContactFollowUp }>(contactEndpoints.GET_FOLLOW_UP_BY_ID(followUpId));
        return response.data.data;
      },
      enabled: Boolean(followUpId),
      staleTime: 30_000,
    })),
  });

  const followUpDueMap = useMemo(() => {
    const map = new Map<string, ContactFollowUp>();
    followUpDueQueries.forEach((query, index) => {
      if (query.data) {
        map.set(followUpDueIds[index], query.data);
      }
    });
    return map;
  }, [followUpDueIds, followUpDueQueries]);

  const ticketStats = useMemo(() => ({
    total: Number(data?.summary?.tickets?.total ?? 0),
    open: countByKeys(ticketByStatus, ["open", "in_progress"]),
    byStatus: ticketByStatus,
    byPriority: ticketByPriority,
  }), [data, ticketByPriority, ticketByStatus]);

  const projectStats = useMemo(() => {
    const byStage: Record<string, number> = {};
    projectByStageList.forEach((project) => {
      const stageName = project?.stage_name ?? project?.current_stage ?? "Unknown";
      byStage[stageName] = Number(project?.total ?? 0);
    });
    return {
      total: Number(data?.summary?.projects?.total ?? 0),
      byStage,
    };
  }, [data, projectByStageList]);

  const salesTargetStats = useMemo(() => {
    const totalTargets = effectivePersonalSalesTargets.length;
    const totalTargetAmount = effectivePersonalSalesTargets.reduce((sum, item) => sum + Number(item.target_amount ?? 0), 0);
    const totalAchievedAmount = effectivePersonalSalesTargets.reduce((sum, item) => sum + Number(item.achieved_amount ?? 0), 0);
    const totalRemainingAmount = effectivePersonalSalesTargets.reduce((sum, item) => sum + Number(item.remaining_amount ?? 0), 0);
    return { totalTargets, totalTargetAmount, totalAchievedAmount, totalRemainingAmount };
  }, [effectivePersonalSalesTargets]);
  const activeSalesTarget = effectivePersonalSalesTargets[activeSalesTargetIndex] ?? null;

  // ── Orders stats ──────────────────────────────────────────────────────
  const ordersData = useMemo<DashboardOrdersData>(() => data?.summary?.orders ?? data?.orders ?? {}, [data]);
  const dispatchInsights = useMemo(() => ordersData.dispatchInsights ?? {}, [ordersData]);
  const testingDevicesData = useMemo<DashboardTestingDevicesData | null>(
    () => data?.testingDevices ?? data?.summary?.testingDevices ?? null,
    [data],
  );
  const commissioningOrders = useMemo<DashboardCommissioningOrder[]>(
    () => (Array.isArray(data?.summary?.commissioningOrders) ? data.summary.commissioningOrders : []),
    [data],
  );
  const commissioningUnpaidInvoiceCount = useMemo(
    () => commissioningOrders.reduce((sum, order) => sum + Number(order.unpaid_invoice_count ?? 0), 0),
    [commissioningOrders],
  );
  const hasCommissioningInvoicesCard = isAdminSalesUser && commissioningOrders.length > 0;
  // ─────────────────────────────────────────────────────────────────────

  const contactStatusCards = useMemo(
    () => [
      { label: "New", key: "new" },
      { label: "Follow Up", key: "follow_up" },
      { label: "Hot", key: "hot" },
      { label: "Cold", key: "cold" },
      { label: "Converted", key: "converted" },
      { label: "Cancelled", key: "cancelled" },
    ] as const,
    [],
  );

  const activeContactQueryFilters = useMemo<ContactListFilters>(
    () => {
      if (!contactStatusModal) return {};
      if (contactStatusModal.bucket === "organization") {
        return {
          contact_type: "organization",
          status: contactStatusModal.status,
          ...(user?.id ? { assigned_to: user.id } : {}),
          page: 1, limit: 50, sortBy: "created_at", sortOrder: "desc",
        };
      }
      return {
        contact_type: "my_contact",
        status: contactStatusModal.status,
        page: 1, limit: 50, sortBy: "created_at", sortOrder: "desc",
      };
    },
    [contactStatusModal, user?.id],
  );

  const { data: filteredMyContacts, isLoading: isLoadingFilteredMyContacts } = useGetMyContactsQuery(
    activeContactQueryFilters,
    { enabled: contactStatusModal?.bucket === "my_contacts" },
  );
  const { data: filteredOrganizationContacts, isLoading: isLoadingFilteredOrganizationContacts } = useGetAllContactsQuery(
    activeContactQueryFilters,
    { enabled: contactStatusModal?.bucket === "organization" },
  );
  const filteredContactItems = useMemo<ContactListItem[]>(
    () =>
      contactStatusModal?.bucket === "my_contacts"
        ? filteredMyContacts?.data?.contacts ?? []
        : filteredOrganizationContacts?.data?.contacts ?? [],
    [contactStatusModal?.bucket, filteredMyContacts?.data?.contacts, filteredOrganizationContacts?.data?.contacts],
  );
  const isLoadingFilteredContacts =
    contactStatusModal?.bucket === "my_contacts"
      ? isLoadingFilteredMyContacts
      : isLoadingFilteredOrganizationContacts;

  const SC = TASK_STATUS_COLORS;
  const PC = PRIORITY_COLORS;
  const TKS = TICKET_STATUS_COLORS;
  const labelC = isDark ? "#5A6480" : "#9AA0B4";
  const gridC = isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.05)";
  const ttBg = isDark ? "#1A1D2E" : "#fff";
  const ttBdr = isDark ? "#2A2D3E" : "#e5e7eb";
  const ttTxt = isDark ? "#E8ECF4" : "#1A1D2E";

  const getTaskStatusColor = (status?: string) => SC[status ?? ""] ?? "#6C8FFF";
  const getTicketStatusColor = (status?: string) => TKS[status ?? ""] ?? "#6C8FFF";
  const getPriorityColor = (priority?: string) => PC[priority ?? ""] ?? "#6C8FFF";
  const formatLabel = (value?: string, fallback = "Unknown") =>
    (value?.trim() ? value : fallback).replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
  const formatCurrency = (value?: number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(value ?? 0));
  const getCommissioningInvoiceStatusLabel = (status?: string | null) =>
    String(status ?? "").toLowerCase() === "paid" ? "paid" : "unpaid";
  const getCommissioningInvoicePercent = (invoice: NonNullable<DashboardCommissioningOrder["invoices"]>[number], orderTotal: number) => {
    const explicitPercent = Number(invoice.advance_percent ?? NaN);
    if (Number.isFinite(explicitPercent) && explicitPercent > 0) return Math.round(explicitPercent);
    const milestoneAmount = Number(invoice.advance_amount ?? invoice.paid_amount ?? 0);
    return orderTotal > 0 ? Math.round((milestoneAmount / orderTotal) * 100) : 0;
  };
  const formatActivityDate = (value?: string | null) => {
    if (!value) return "Recently updated";
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return "Recently updated";
    return parsed.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  };
  const formatTargetDateRange = (startDate?: string | null, endDate?: string | null) => {
    if (!startDate && !endDate) return "No date range";
    const formatDate = (value?: string | null) => {
      if (!value) return "—";
      const parsed = new Date(value);
      if (Number.isNaN(parsed.getTime())) return "—";
      return parsed.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    };
    return `${formatDate(startDate)} - ${formatDate(endDate)}`;
  };
  const getSalesTargetSubtitle = (target: DashboardPersonalSalesTargetItem) => {
    if (target.period_type === "week" && target.week_number != null) return `Week ${target.week_number} · ${target.report_year ?? ""}`.trim();
    if (target.period_type === "month" && target.month_name) return `${target.month_name} · ${target.report_year ?? ""}`.trim();
    if (target.period_type === "quarter" && target.quarter_number != null) return `Q${target.quarter_number} · ${target.report_year ?? ""}`.trim();
    return [formatLabel(target.period_type, "Target"), target.report_year].filter(Boolean).join(" · ");
  };
  const currentActivity = recentActivities[0];
  const activeContactStatusLabel = contactStatusModal
    ? contactStatusCards.find((item) => item.key === contactStatusModal.status)?.label ?? formatLabel(contactStatusModal.status)
    : "";
  const activeContactBucketLabel = contactStatusModal?.bucket === "my_contacts" ? "My Contacts" : "Organization";

  const closeContactStatusModal = () => setContactStatusModal(null);
  const openContactDetail = (contact: ContactListItem) => {
    const contactType = contactStatusModal?.bucket === "my_contacts" ? "my_contact" : "organization";
    navigate(`/contacts/${contact.id}?contact_type=${contactType}`);
    closeContactStatusModal();
  };

  const getSalesStatusStyles = (status?: string) => {
    const normalized = String(status ?? "").toLowerCase();
    if (normalized === "ahead") return { color: "#10B981", background: "rgba(16,185,129,0.12)" };
    if (normalized === "behind") return { color: "#F97316", background: "rgba(249,115,22,0.12)" };
    return { color: "#0EA5E9", background: "rgba(14,165,233,0.12)" };
  };

  useEffect(() => {
    if (effectivePersonalSalesTargets.length === 0) {
      setActiveSalesTargetIndex(0);
      return;
    }
    setActiveSalesTargetIndex((current) => Math.min(current, effectivePersonalSalesTargets.length - 1));
  }, [effectivePersonalSalesTargets]);

  const taskPriorityOpts: Highcharts.Options = useMemo(() => ({
    chart: { type: "bar", backgroundColor: "transparent", style: { fontFamily: "'DM Sans',sans-serif" }, margin: [4, 48, 4, 80], height: 180, animation: { duration: 600 } },
    title: { text: undefined }, credits: { enabled: false }, legend: { enabled: false },
    xAxis: { categories: Object.keys(taskStats.byPriority).map(k => k.charAt(0).toUpperCase() + k.slice(1)), lineColor: "transparent", tickColor: "transparent", labels: { style: { color: labelC, fontSize: "11px", fontWeight: "600" } } },
    yAxis: { title: { text: undefined }, gridLineColor: gridC, labels: { style: { color: labelC, fontSize: "10px" } }, allowDecimals: false },
    tooltip: { backgroundColor: ttBg, borderColor: ttBdr, style: { color: ttTxt, fontSize: "11px" }, pointFormat: "<b>{point.category}</b>: {point.y}" },
    plotOptions: { bar: { borderRadius: 6, colorByPoint: true, dataLabels: { enabled: true, style: { color: labelC, fontSize: "11px", fontWeight: "700", textOutline: "none" } } } },
    series: [{ type: "bar", name: "Tasks", data: Object.entries(taskStats.byPriority).map(([k, v]) => ({ y: v, color: PC[k] ?? "#6C8FFF" })) }],
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [taskStats.byPriority, isDark]);

  const completionPct = taskStats.total ? Math.round((taskStats.completed / taskStats.total) * 100) : 0;

  const mobileKpiCards = useMemo(() => ([
    ...(sections.tasks ? [{
      label: "Completion", value: `${completionPct}%`,
      rightPrimary: `${taskStats.completed}/${taskStats.total} done`, rightSecondary: "tasks completed",
      path: "/tasks", color: "#10B981",
    }] : []),
    ...(sections.tasks ? [{
      label: "In Progress", value: taskStats.inprog,
      rightPrimary: "active tasks", rightSecondary: `${taskStats.overdue} overdue`,
      path: "/tasks", color: "#F97316",
    }] : []),
    ...(sections.tasks ? [{
      label: "Overdue", value: taskStats.overdue,
      rightPrimary: "need attention", rightSecondary: `${taskStats.total} total tasks`,
      path: "/tasks", color: "#EF4444",
    }] : []),
    ...(sections.tickets ? [{
      label: "My Tickets", value: ticketStats.total,
      rightPrimary: `${ticketStats.open} open`, rightSecondary: "tracked updates",
      path: "/tickets", color: "#F97316",
    }] : []),
    ...(sections.projects ? [{
      label: "Projects", value: projectStats.total,
      rightPrimary: "assigned to me", rightSecondary: `${projects.length} assigned`,
      path: "/projects", color: "#A78BFA",
    }] : []),
    ...(effectivePersonalSalesTargets.length > 0 ? [{
      label: "Sales Targets", value: salesTargetStats.totalTargets,
      rightPrimary: formatCurrency(salesTargetStats.totalTargetAmount), rightSecondary: `${salesTargetStats.totalTargets} total`,
      path: "/reports", color: "#0EA5E9",
    }] : []),
  ]), [completionPct, effectivePersonalSalesTargets.length, formatCurrency, projectStats.total, projects.length, salesTargetStats.totalTargetAmount, salesTargetStats.totalTargets, sections.projects, sections.tasks, sections.tickets, taskStats.completed, taskStats.inprog, taskStats.overdue, taskStats.total, ticketStats.open, ticketStats.total]);

  const mobileRecentTasks = useMemo(() => tasks.map((task, index) => {
    const id = resolveTaskId(task);
    return {
      id: `${id ?? index}`,
      name: task.title ?? task.name ?? "Task",
      desc: `${formatLabel(task.status)} · ${formatLabel(task.priority, "No Priority")}${task.due_date ? ` · Due ${formatActivityDate(task.due_date)}` : ""}`,
      avatar: (task.title ?? task.name ?? "TS").replace(/\s/g, "").slice(0, 2).toUpperCase(),
      targetPath: id ? `/tasks/${encodeURIComponent(String(id))}` : "/tasks",
    };
  }), [tasks]);

  const mobileTicketUpdates = useMemo(() => tickets.map((ticket, index) => ({
    id: `${resolveTicketId(ticket) ?? index}`,
    title: ticket.title ?? ticket.subject ?? "Ticket",
    desc: `${formatLabel(ticket.status)}${ticket.department ? ` · ${formatLabel(ticket.department)}` : ""}`,
    dot: getTicketStatusColor(ticket.status),
    priority: ticket.priority ?? "medium",
    raw: ticket,
  })), [tickets]);

  const orderMetricCards = useMemo(
    () => [
      { label: "Total Orders", value: ordersData.total ?? 0, color: "#6C8FFF" },
      { label: "Total Amount", value: formatCurrency(ordersData.totalAmount), color: "#10B981" },
      { label: "With Expected Date", value: ordersData.withExpectedDispatchDate ?? 0, color: "#0EA5E9" },
      { label: "Dispatched", value: ordersData.withActualDispatchDate ?? 0, color: "#A78BFA" },
      { label: "Pending Dispatch", value: ordersData.pendingDispatchCount ?? 0, color: "#F97316" },
      { label: "Last 7 Days", value: ordersData.last7DaysTotal ?? 0, color: "#EF4444" },
    ],
    [formatCurrency, ordersData],
  );

  const hasTestingDevicesCard = Boolean(
    testingDevicesData &&
    (
      Number(testingDevicesData.total ?? 0) > 0 ||
      (testingDevicesData.byStatus?.length ?? 0) > 0 ||
      (testingDevicesData.byProject?.length ?? 0) > 0
    ),
  );

  const expectedWithinOneMonthOrders = useMemo(
    () => dispatchInsights.expected_within_1_month ?? [],
    [dispatchInsights],
  );

  const MobileSectionShell = ({ children }: { children: React.ReactNode }) => (
    <div style={{ display: "grid", gap: 10 }}>{children}</div>
  );

  const MobileSectionHeader = ({
    title,
    meta,
    metaStyle,
    sectionTitle,
  }: {
    title: string;
    meta: React.ReactNode;
    metaStyle: React.CSSProperties;
    sectionTitle: React.CSSProperties;
  }) => (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <p style={sectionTitle}>{title}</p>
      <span style={metaStyle}>{meta}</span>
    </div>
  );

  const MobileEmptyState = ({
    message,
    innerCard,
  }: {
    message: string;
    innerCard: React.CSSProperties;
  }) => (
    <div style={{ ...innerCard, padding: "32px 0", textAlign: "center", color: sub, fontSize: 12 }}>{message}</div>
  );

  if (loading) return <UserDashboardSkeleton />;
  if (!data) {
    return (
      <div className="flex items-center justify-center min-h-screen p-1" style={{ color: text }}>
        <span className="text-sm opacity-60">Failed to load dashboard.</span>
      </div>
    );
  }

  const ringR = 28, ringCirc = 2 * Math.PI * ringR, ringDash = (completionPct / 100) * ringCirc;
  const summaryCards = [
    ...(sections.tasks ? [
      { label: "In Progress", value: taskStats.inprog, color: "#F97316", Icon: Zap, sub2: "active tasks", path: "/tasks" },
      { label: "Overdue", value: taskStats.overdue, color: "#EF4444", Icon: AlertTriangle, sub2: "need attention", path: "/tasks" },
    ] : []),
    ...(sections.tickets ? [
      { label: "My Tickets", value: ticketStats.total, color: "#F97316", Icon: Ticket, sub2: `${ticketStats.open} open`, path: "/tickets" },
    ] : []),
    ...(sections.projects ? [
      { label: "Projects", value: projectStats.total, color: "#A78BFA", Icon: FolderOpen, sub2: "assigned to me", path: "/projects" },
    ] : []),
    ...(shouldShowSalesTargetKpi ? [{
      label: "Sales Targets", value: salesTargetStats.totalTargets, color: "#0EA5E9", Icon: Zap,
      sub2: formatCurrency(salesTargetStats.totalTargetAmount), path: "/reports",
    }] : []),
  ];
  const kpiCardCount = summaryCards.length + (sections.tasks ? 1 : 0);
  const desktopKpiCols = kpiCardCount >= 5 ? "grid-cols-6" : kpiCardCount === 4 ? "grid-cols-4" : kpiCardCount === 3 ? "grid-cols-3" : "grid-cols-2";

  // ── Shared Orders card renderer (used by both mobile & desktop) ─────────
  // `wrapperStyle` lets the caller override outer container sizing
  function renderOrdersCard(wrapperStyle?: React.CSSProperties) {
    const innerBg = isDark ? "rgba(255,255,255,0.03)" : "rgba(15,23,42,0.03)";
    const innerBorder = cardBorder;

    return (
      <div style={{ ...wrapperStyle, display: "flex", flexDirection: "column", minHeight: 0, overflow: "hidden" }}>
        <div style={{ flexShrink: 0, paddingRight: 2 }}>
          {/* Title row */}
          <div className="flex items-center justify-between mb-4">
            <span className="font-bold text-sm" style={{ color: text }}>Orders &amp; Dispatch</span>
            <span
              className="text-xs px-2 py-0.5 rounded-full font-semibold"
              style={{ background: "rgba(108,143,255,0.10)", color: "#6C8FFF" }}
            >
              {ordersData.total ?? 0} total
            </span>
          </div>

          {/* Metric mini-cards row (2 cols on mobile, 3 cols on desktop) */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(3, 1fr)",
              gap: isMobile ? 6 : 8,
              marginBottom: isMobile ? 10 : 14,
            }}
          >
            {orderMetricCards.map((m) => (
              <div
                key={m.label}
                style={{
                  background: innerBg,
                  border: `1px solid ${innerBorder}`,
                  borderRadius: 10,
                  padding: isMobile ? "7px 9px" : "10px 12px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 3,
                }}
              >
                <p style={{ margin: 0, fontSize: isMobile ? 8 : 9, fontWeight: 700, color: "#9AA0B4", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                  {m.label}
                </p>
                <p style={{ margin: 0, fontSize: isMobile ? 13 : 15, fontWeight: 700, color: m.color, lineHeight: 1.1 }}>
                  {m.value}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0, paddingRight: 2 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            <p style={{ margin: 0, fontSize: isMobile ? 11 : 12, fontWeight: 700, color: text }}>
              Expected Within 1 Month
            </p>
            <span
              style={{
                fontSize: 9,
                fontWeight: 700,
                padding: "3px 8px",
                borderRadius: 999,
                color: "#0EA5E9",
                background: "rgba(14,165,233,0.12)",
                flexShrink: 0,
                whiteSpace: "nowrap",
              }}
            >
              {expectedWithinOneMonthOrders.length}
            </span>
          </div>

          <div
            className="dashboard-scrollbar"
            style={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "hidden", paddingBottom: 2 }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {expectedWithinOneMonthOrders.length > 0 ? expectedWithinOneMonthOrders.map((order, index) => (
                <div
                  key={order.id ?? index}
                  role="button"
                  tabIndex={0}
                  onClick={() => openOrderDetail(order)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      openOrderDetail(order);
                    }
                  }}
                  style={{
                    background: innerBg,
                    border: `1px solid ${innerBorder}`,
                    borderRadius: 10,
                    padding: isMobile ? "9px 11px" : "10px 12px",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    width: "100%",
                    overflow: "hidden",
                    cursor: order.id ? "pointer" : "default",
                  }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: "#0EA5E9",
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <p style={{ margin: 0, fontSize: isMobile ? 11 : 12, fontWeight: 700, color: text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {order.po_number ?? "Order"}
                    </p>
                    <p style={{ margin: "2px 0 0", fontSize: 10, color: sub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {`Expected ${formatActivityDate(order.expected_dispatch_date)}`}
                    </p>
                  </div>
                  <span
                    style={{
                      fontSize: 9,
                      fontWeight: 700,
                      padding: "3px 8px",
                      borderRadius: 999,
                      color: "#0EA5E9",
                      background: "rgba(14,165,233,0.12)",
                      flexShrink: 0,
                      whiteSpace: "nowrap",
                    }}
                  >
                    1M
                  </span>
                </div>
              )) : (
                <div
                  style={{
                    background: innerBg,
                    border: `1px solid ${innerBorder}`,
                    borderRadius: 10,
                    padding: "14px 12px",
                    textAlign: "center",
                    color: sub,
                    fontSize: 12,
                  }}
                >
                  No orders expected within 1 month.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }
  // ────────────────────────────────────────────────────────────────────────

  function renderDesktopOrdersSection() {
    return (
      <div className="min-w-0 rounded-2xl p-5 h-[396px] overflow-hidden" style={cs}>
        {renderOrdersCard({ height: "100%" })}
      </div>
    );
  }

  function renderDesktopTestingDevicesSection() {
    if (!hasTestingDevicesCard || !testingDevicesData) return null;

    return (
      <div className="min-w-0 rounded-2xl p-4 h-[396px] overflow-hidden" style={cs}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="min-w-0 text-sm font-bold" style={{ color: text }}>Testing</span>
          <span className="shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold" style={{ color: "#0EA5E9", background: "rgba(14,165,233,0.12)" }}>
            {testingDevicesData.total ?? 0} total
          </span>
        </div>

        <div className="dashboard-scrollbar flex h-[calc(100%-2rem)] flex-col gap-2 overflow-y-auto pr-1">
          {(testingDevicesData.byStatus ?? []).map((statusGroup, index) => (
            <div
              key={`${statusGroup.status ?? "unknown"}-${index}`}
              className="rounded-xl border px-3 py-2.5"
              style={{ borderColor: cardBorder, background: isDark ? "rgba(255,255,255,0.03)" : "rgba(15,23,42,0.03)" }}
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-bold" style={{ color: text }}>
                    {formatLabel(statusGroup.status ?? "Unknown")}
                  </p>
                  <p className="mt-0.5 truncate text-[10px]" style={{ color: sub }}>
                    {statusGroup.tested_by?.[0]?.tested_by_name ?? "Unassigned tester"}
                  </p>
                </div>
                <span className="shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold" style={{ color: "#0EA5E9", background: "rgba(14,165,233,0.12)" }}>
                  {statusGroup.total ?? 0}
                </span>
              </div>

              <div className="flex flex-col gap-1">
                {(statusGroup.tested_by ?? []).slice(0, 2).flatMap((tester) => tester.devices ?? []).slice(0, 3).map((device, deviceIndex) => (
                  <div key={`${statusGroup.status ?? "status"}-${device.device ?? "device"}-${deviceIndex}`} className="flex items-center justify-between gap-2 text-[10px]">
                    <span className="min-w-0 truncate" style={{ color: sub }}>
                      {device.device ?? "Unnamed device"}
                    </span>
                    <span className="shrink-0 font-semibold" style={{ color: text }}>
                      {device.total ?? 0}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {(testingDevicesData.byProject ?? []).length > 0 ? (
            <div className="rounded-xl border px-3 py-2.5" style={{ borderColor: cardBorder, background: isDark ? "rgba(255,255,255,0.03)" : "rgba(15,23,42,0.03)" }}>
              <p className="mb-2 text-[11px] font-bold" style={{ color: text }}>Projects</p>
              <div className="flex flex-col gap-1.5">
                {(testingDevicesData.byProject ?? []).slice(0, 3).map((project, index) => (
                  <div key={project.project_id ?? `${project.project_name ?? "project"}-${index}`} className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-[10px]" style={{ color: sub }}>
                      {project.project_name ?? "Unnamed project"}
                    </span>
                    <span className="shrink-0 text-[10px] font-semibold" style={{ color: text }}>
                      {project.total ?? 0}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {(testingDevicesData.byStatus?.length ?? 0) === 0 && (testingDevicesData.byProject?.length ?? 0) === 0 ? (
            <div className="flex min-h-[180px] flex-col items-center justify-center gap-2 text-center" style={{ color: sub }}>
              <span className="text-3xl opacity-30">🧪</span>
              <span className="text-sm">No testing device details available</span>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  function renderDesktopAssignedProjectsSection() {
    if (!sections.projects) return null;
    return (
      <div className="min-w-0 rounded-2xl p-5 h-[396px] overflow-hidden" style={cs}>
        <div className="flex items-center justify-between mb-4">
          <span className="font-bold text-sm cursor-pointer" style={{ color: text }} onClick={() => navigate("/projects")}>Assigned Projects</span>
          <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ background: "rgba(167,139,250,0.12)", color: "#A78BFA" }}>{projectStats.total}</span>
        </div>
        {projects.length > 0 ? (
          <div className="dashboard-scrollbar flex h-[calc(100%-2rem)] flex-col gap-3 overflow-y-auto pr-1">
            {Object.entries(projectStats.byStage).slice(0, 5).map(([stage, count], i) => {
              const pct = projectStats.total ? Math.round((count / projectStats.total) * 100) : 0;
              return (
                <div key={stage}>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="truncate font-medium" style={{ color: sub }}>{stage}</span>
                    <span className="font-bold ml-2" style={{ color: text }}>{count}</span>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.06)" }}>
                    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: STAGE_COLORS[i % STAGE_COLORS.length] }} />
                  </div>
                </div>
              );
            })}
            <div className="mt-1 pt-3 border-t" style={{ borderColor: cardBorder }}>
              {projects.slice(0, 4).map((p, i: number) => (
                <div key={i} role="button" tabIndex={0}
                  onClick={() => openProjectDetail(p)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openProjectDetail(p); } }}
                  aria-label={`Open project ${p.name ?? p.project_name ?? "detail"}`}
                  className="flex items-center gap-2.5 py-1.5 cursor-pointer">
                  <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: STAGE_COLORS[i % STAGE_COLORS.length] }} />
                  <span className="text-[12px] font-semibold flex-1 truncate" style={{ color: text }}>{p.name ?? p.project_name ?? "Project"}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-md font-medium" style={{ color: sub, background: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)" }}>{p.stage_name ?? p.current_stage ?? "—"}</span>
                </div>
              ))}
            </div>
          </div>
        ) : <p className="text-sm text-center py-10" style={{ color: sub }}>No projects assigned</p>}
      </div>
    );
  }

  function renderDesktopRecentTasksSection() {
    if (!sections.tasks) return null;
    return (
      <div className="min-w-0 rounded-2xl p-5 h-[396px] overflow-hidden" style={cs}>
        <p className="font-bold text-sm mb-4 cursor-pointer" style={{ color: text }} onClick={() => navigate("/tasks")}>Recent Tasks</p>
        <div className="dashboard-scrollbar flex h-[calc(100%-2rem)] flex-col gap-2 overflow-y-auto pr-1">
          {tasks.map((t, i: number) => {
            const isOverdue = t.due_date && new Date(t.due_date) < new Date() && t.status !== "completed";
            return (
              <div key={i} role="button" tabIndex={0}
                onClick={() => openTaskDetail(t)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openTaskDetail(t); } }}
                aria-label={`Open task ${t.title ?? t.name ?? "detail"}`}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors cursor-pointer"
                style={{ background: isDark ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.018)", border: `1px solid ${cardBorder}` }}>
                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: getTaskStatusColor(t.status) }} />
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] font-semibold truncate" style={{ color: text }}>{t.title ?? t.name ?? "Task"}</p>
                  <p className="text-[10px] mt-0.5 capitalize" style={{ color: sub }}>{(t.status ?? "todo").replace(/_/g, " ")} · {t.priority ?? "medium"}</p>
                </div>
                {t.due_date && (
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md flex-shrink-0"
                    style={{ color: isOverdue ? "#EF4444" : "#10B981", background: isOverdue ? "rgba(239,68,68,0.1)" : "rgba(16,185,129,0.1)" }}>
                    {new Date(t.due_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                  </span>
                )}
              </div>
            );
          })}
          {tasks.length === 0 && (
            <div className="flex flex-col items-center justify-center py-10 gap-2" style={{ color: sub }}>
              <span className="text-3xl opacity-30">✅</span>
              <span className="text-sm">No tasks yet</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  function renderDesktopCommissioningOrdersSection() {
    return (
      <div className="min-w-0 rounded-2xl p-4 h-[396px] overflow-hidden" style={cs}>
        <div className="flex items-center justify-between mb-3">
          <span className="font-bold text-sm" style={{ color: text }}>Commissioning Invoices</span>
          <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ background: "rgba(108,143,255,0.10)", color: "#6C8FFF" }}>
            {commissioningUnpaidInvoiceCount} unpaid
          </span>
        </div>
        <div className="dashboard-scrollbar flex h-[calc(100%-2rem)] flex-col gap-2 overflow-y-auto pr-1">
          {commissioningOrders.map((order, i: number) => {
            const totalAmt = Number(order.total_amount ?? order.po_amount ?? 0);
            const paidAmt = Number(order.paid_amount ?? 0);
            const dueAmt = Number(order.due_amount ?? order.unpaid_amount ?? order.remaining_amount ?? 0);
            const invoiceCount = Number(order.invoice_count ?? 0);
            const unpaidInvoiceCount = Number(order.unpaid_invoice_count ?? 0);
            const baseTotal = totalAmt > 0 ? totalAmt : paidAmt + dueAmt;
            const paidPct = baseTotal > 0 ? Math.min(100, Math.max(0, (paidAmt / baseTotal) * 100)) : 0;
            const unpaidPct = baseTotal > 0 ? Math.min(100, Math.max(0, (dueAmt / baseTotal) * 100)) : 0;
            const pctColor = paidPct === 100 ? "#10B981" : paidPct > 0 ? "#0EA5E9" : "#EF4444";
            const pctBg = paidPct === 100 ? "rgba(16,185,129,0.12)" : paidPct > 0 ? "rgba(14,165,233,0.12)" : "rgba(239,68,68,0.12)";
            const orderLabel = order.po_number ?? order.so_code ?? "Order";
            const projectLabel = order.project_name ?? "Project";
            const invoices = Array.isArray(order.invoices) ? order.invoices : [];
            const targetPath = order.project_id ? `/projects/${encodeURIComponent(String(order.project_id))}?tab=invoice` : "/projects";
            return (
              <div
                key={i}
                role="button"
                tabIndex={0}
                className="rounded-xl p-3 cursor-pointer transition-colors"
                style={{ border: `1px solid ${cardBorder}`, background: isDark ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.018)" }}
                onClick={() => navigate(targetPath)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); navigate(targetPath); } }}
                onMouseEnter={(e) => { e.currentTarget.style.background = isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.035)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = isDark ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.018)"; }}
              >
                <div className="mb-1.5 flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-bold" style={{ color: text }}>{projectLabel}</p>
                    <p className="text-[10px] leading-snug" style={{ color: sub }}>
                      {[orderLabel, order.so_code && order.so_code !== orderLabel ? `SO: ${order.so_code}` : ""].filter(Boolean).join(" · ") || "Commissioning order"}
                    </p>
                  </div>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md flex-shrink-0" style={{ color: pctColor, background: pctBg }}>
                    {Math.round(paidPct)}% paid · {Math.round(unpaidPct)}% due
                  </span>
                </div>
                <div className="mb-1.5 h-1.5 overflow-hidden rounded-full" style={{ background: isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)" }}>
                  <div className="h-full rounded-full transition-all duration-700" style={{ width: `${paidPct}%`, background: pctColor }} />
                </div>
                {invoices.length > 0 && (
                  <div className="mb-1.5 space-y-1">
                    {invoices.slice(0, 3).map((invoice, invoiceIndex) => {
                      const invoiceStatus = getCommissioningInvoiceStatusLabel(invoice.status);
                      const isPaid = invoiceStatus === "paid";
                      const milestoneAmount = Number(invoice.advance_amount ?? invoice.paid_amount ?? 0);
                      const milestonePercent = getCommissioningInvoicePercent(invoice, totalAmt);
                      return (
                        <div key={invoice.id ?? invoice.pi_number ?? invoiceIndex} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1" style={{ background: isDark ? "rgba(255,255,255,0.035)" : "rgba(255,255,255,0.72)" }}>
                          <span className="min-w-0 truncate text-[10px] font-semibold" style={{ color: text }}>{invoice.pi_number ?? "Invoice"}</span>
                          <span className="shrink-0 text-[10px] font-semibold" style={{ color: isPaid ? "#10B981" : "#EF4444" }}>
                            {milestonePercent}% · {formatCurrency(milestoneAmount)} · {invoiceStatus}
                          </span>
                        </div>
                      );
                    })}
                    {invoices.length > 3 ? <p className="px-2 text-[10px]" style={{ color: sub }}>+{invoices.length - 3} more invoices</p> : null}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="rounded-lg px-2 py-1.5" style={{ background: isDark ? "rgba(14,165,233,0.08)" : "rgba(14,165,233,0.06)" }}>
                    <p className="text-[8px] uppercase tracking-widest" style={{ color: sub }}>Total</p>
                    <p className="mt-0.5 text-[11px] font-bold leading-tight" style={{ color: text }}>{formatCurrency(totalAmt)}</p>
                  </div>
                  <div className="rounded-lg px-2 py-1.5" style={{ background: isDark ? "rgba(16,185,129,0.08)" : "rgba(16,185,129,0.06)" }}>
                    <p className="text-[8px] uppercase tracking-widest" style={{ color: sub }}>Paid ({Math.round(paidPct)}%)</p>
                    <p className="mt-0.5 text-[11px] font-bold leading-tight" style={{ color: "#10B981" }}>{formatCurrency(paidAmt)}</p>
                  </div>
                  <div className="rounded-lg px-2 py-1.5" style={{ background: isDark ? "rgba(239,68,68,0.08)" : "rgba(239,68,68,0.06)" }}>
                    <p className="text-[8px] uppercase tracking-widest" style={{ color: sub }}>Unpaid ({Math.round(unpaidPct)}%)</p>
                    <p className="mt-0.5 text-[11px] font-bold leading-tight" style={{ color: "#EF4444" }}>{formatCurrency(dueAmt)}</p>
                  </div>
                  <div className="rounded-lg px-2 py-1.5" style={{ background: isDark ? "rgba(255,255,255,0.05)" : "rgba(15,23,42,0.04)" }}>
                    <p className="text-[8px] uppercase tracking-widest" style={{ color: sub }}>Invoices</p>
                    <p className="mt-0.5 text-[11px] font-bold leading-tight" style={{ color: text }}>
                      {invoiceCount}{unpaidInvoiceCount > 0 ? <span style={{ color: "#F97316" }}> ({unpaidInvoiceCount} unpaid)</span> : null}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  function renderCommissioningInvoicesMobile() {
    return (
      <MobileSectionShell>
        <div className="rounded-2xl p-4" style={cs}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-sm font-bold" style={{ color: text }}>Commissioning Invoices</span>
            <span className="shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold" style={{ background: "rgba(108,143,255,0.10)", color: "#6C8FFF" }}>
              {commissioningUnpaidInvoiceCount} unpaid
            </span>
          </div>
          <div className="dashboard-scrollbar flex max-h-[420px] flex-col gap-2 overflow-y-auto pr-1">
            {commissioningOrders.map((order, index) => {
              const projectId = String(order.project_id ?? "");
              const targetPath = projectId ? `/projects/${encodeURIComponent(projectId)}?tab=invoice` : "/projects";
              const dueAmt = Number(order.due_amount ?? order.unpaid_amount ?? order.remaining_amount ?? 0);
              const totalAmt = Number(order.total_amount ?? order.po_amount ?? 0);
              const paidAmt = Number(order.paid_amount ?? 0);
              const baseTotal = totalAmt > 0 ? totalAmt : paidAmt + dueAmt;
              const paidPct = baseTotal > 0 ? Math.min(100, Math.max(0, (paidAmt / baseTotal) * 100)) : 0;
              const unpaidPct = baseTotal > 0 ? Math.min(100, Math.max(0, (dueAmt / baseTotal) * 100)) : 0;
              const unpaidInvoiceCount = Number(order.unpaid_invoice_count ?? 0);
              const orderLabel = order.po_number ?? order.so_code ?? "Order";
              const projectLabel = order.project_name ?? "Project";
              const invoices = Array.isArray(order.invoices) ? order.invoices : [];
              return (
                <button
                  key={projectId || index}
                  type="button"
                  onClick={() => navigate(targetPath)}
                  className="rounded-xl px-3 py-3 text-left"
                  style={{ border: `1px solid ${cardBorder}`, background: isDark ? "rgba(255,255,255,0.025)" : "rgba(15,23,42,0.03)" }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-bold" style={{ color: text }}>{projectLabel}</p>
                      <p className="mt-1 truncate text-[10px]" style={{ color: sub }}>
                        {[orderLabel, order.so_code && order.so_code !== orderLabel ? `SO: ${order.so_code}` : ""].filter(Boolean).join(" · ") || "Commissioning order"}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold" style={{ color: "#EF4444", background: "rgba(239,68,68,0.12)" }}>
                      {unpaidInvoiceCount} unpaid
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                    <span style={{ color: sub }}>Paid {Math.round(paidPct)}% · Due {Math.round(unpaidPct)}%</span>
                    <span className="font-bold" style={{ color: "#EF4444" }}>{formatCurrency(dueAmt)}</span>
                  </div>
                  {invoices.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {invoices.slice(0, 3).map((invoice, invoiceIndex) => {
                        const invoiceStatus = getCommissioningInvoiceStatusLabel(invoice.status);
                        const isPaid = invoiceStatus === "paid";
                        const milestoneAmount = Number(invoice.advance_amount ?? invoice.paid_amount ?? 0);
                        const milestonePercent = getCommissioningInvoicePercent(invoice, totalAmt);
                        return (
                          <div key={invoice.id ?? invoice.pi_number ?? invoiceIndex} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1" style={{ background: isDark ? "rgba(255,255,255,0.04)" : "rgba(15,23,42,0.04)" }}>
                            <span className="min-w-0 truncate text-[10px] font-semibold" style={{ color: text }}>{invoice.pi_number ?? "Invoice"}</span>
                            <span className="shrink-0 text-[10px] font-semibold" style={{ color: isPaid ? "#10B981" : "#EF4444" }}>
                              {milestonePercent}% · {formatCurrency(milestoneAmount)} · {invoiceStatus}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </MobileSectionShell>
    );
  }

  function renderDesktopRecentTicketsSection() {
    if (!sections.tickets) return null;
    return (
      <div className="min-w-0 rounded-2xl p-5 h-[396px] overflow-hidden" style={cs}>
        <p className="font-bold text-sm mb-4 cursor-pointer" style={{ color: text }} onClick={() => navigate("/tickets")}>Recent Tickets</p>
        <div className="dashboard-scrollbar flex h-[calc(100%-2rem)] flex-col gap-2 overflow-y-auto pr-1">
          {tickets.map((t, i: number) => (
            <div key={i} role="button" tabIndex={0}
              onClick={() => openTicketDetail(t)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openTicketDetail(t); } }}
              aria-label={`Open ticket ${t.title ?? t.subject ?? "detail"}`}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors cursor-pointer"
              style={{ background: isDark ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.018)", border: `1px solid ${cardBorder}` }}>
              <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: getTicketStatusColor(t.status) }} />
              <div className="flex-1 min-w-0">
                <p className="text-[12px] font-semibold truncate" style={{ color: text }}>{t.title ?? t.subject ?? "Ticket"}</p>
                <p className="text-[10px] mt-0.5 capitalize" style={{ color: sub }}>{(t.status ?? "open").replace(/_/g, " ")}{t.department ? ` · ${t.department}` : ""}</p>
              </div>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md flex-shrink-0"
                style={{ color: getPriorityColor(t.priority) ?? sub, background: `${getPriorityColor(t.priority)}15` }}>
                {t.priority ?? "medium"}
              </span>
            </div>
          ))}
          {tickets.length === 0 && (
            <div className="flex flex-col items-center justify-center py-10 gap-2" style={{ color: sub }}>
              <span className="text-3xl opacity-30">🎫</span>
              <span className="text-sm">No tickets yet</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  function renderDesktopCurrentActivitySection() {
    return (
      <div className="min-w-0 h-[396px] overflow-hidden rounded-2xl p-4" style={cs}>
        <div className="flex items-center justify-between mb-4">
          <span className="font-bold text-sm" style={{ color: text }}>Current Activity</span>
          <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ background: "rgba(108,143,255,0.10)", color: "#6C8FFF" }}>{recentActivities.length} updates</span>
        </div>
        {currentActivity ? (
          <div className="flex h-[calc(100%-2rem)] flex-col gap-3">
            <div className="rounded-2xl p-4" role="button" tabIndex={0}
              style={{ background: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.018)", border: `1px solid ${cardBorder}` }}
              onClick={() => openActivityDetail(currentActivity)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openActivityDetail(currentActivity); } }}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate" style={{ color: text }}>{currentActivity.activity_name ?? "Activity"}</p>
                  <p className="mt-1 text-[11px] truncate" style={{ color: sub }}>{currentActivity.project_name ?? "Unassigned Project"}</p>
                  {currentActivity.description && (
                    <p className="mt-1 text-[10px] truncate" style={{ color: sub, opacity: 0.8 }}>{currentActivity.description}</p>
                  )}
                </div>
              </div>
              <div className="mt-4 flex items-center justify-end gap-3">
                <span className="text-[10px] font-medium" style={{ color: sub }}>{formatActivityDate(currentActivity.created_at)}</span>
              </div>
            </div>
            <div className="dashboard-scrollbar flex flex-1 flex-col gap-2 overflow-y-auto pr-1">
              {recentActivities.slice(1).map((activity, index) => (
                <div key={`${activity.activity_name ?? "activity"}-${activity.created_at ?? index}`}
                  role="button" tabIndex={0}
                  className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5"
                  style={{ background: isDark ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.018)", border: `1px solid ${cardBorder}` }}
                  onClick={() => openActivityDetail(activity)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openActivityDetail(activity); } }}>
                  <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: "#6C8FFF" }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-semibold truncate" style={{ color: text }}>{activity.activity_name ?? "Activity"}</p>
                    <p className="text-[10px] mt-0.5 truncate" style={{ color: sub }}>{activity.project_name || "Unassigned Project"}</p>
                    {activity.description && (
                      <p className="text-[10px] mt-0.5 truncate" style={{ color: sub, opacity: 0.8 }}>{activity.description}</p>
                    )}
                  </div>
                  <span className="text-[10px] font-medium flex-shrink-0" style={{ color: sub }}>{formatActivityDate(activity.created_at)}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="h-[calc(100%-2rem)] flex flex-col items-center justify-center gap-2" style={{ color: sub }}>
            <span className="text-3xl opacity-30">⚡</span>
            <span className="text-sm">No recent activity yet</span>
          </div>
        )}
      </div>
    );
  }

  function renderDesktopContactsSection() {
    if (!hasContactPermission) return null;
    const activeTabButton = (tab: LeadPanelTabKey) => ({//
      flex: 1,
      borderRadius: 12,
      padding: "10px 12px",
      fontSize: 12,
      fontWeight: 700,
      textAlign: "center" as const,
      transition: "all 160ms ease",
      background: effectiveActiveLeadPanelTab === tab ? "#E97124" : "transparent",
      color: effectiveActiveLeadPanelTab === tab ? "#fff" : text,
      border: "none",
      cursor: "pointer",
      boxShadow: effectiveActiveLeadPanelTab === tab ? "0 10px 24px rgba(233,113,36,0.25)" : "none",
    });
    const pillTabButton = (isActive: boolean, color: string) => {
      return {
        borderRadius: 999,
        padding: "8px 12px",
        fontSize: 11,
        fontWeight: 700,
        whiteSpace: "nowrap" as const,
        transition: "all 160ms ease",
        background: isActive ? color : (isDark ? "rgba(255,255,255,0.03)" : "rgba(15,23,42,0.04)"),
        color: isActive ? "#fff" : text,
        border: `1px solid ${isActive ? color : cardBorder}`,
        cursor: "pointer",
        boxShadow: isActive ? `0 10px 24px ${color}2f` : "none",
      };
    };

    const panelShellStyle: React.CSSProperties = {
      border: `1px solid ${cardBorder}`,
      background: isDark ? "rgba(255,255,255,0.03)" : "rgba(15,23,42,0.03)",
      borderRadius: 16,
    };

    const formatFollowUpPreviewTitle = (followUp?: ContactFollowUp | null, fallbackId?: string) =>
      String(followUp?.title ?? "").trim() ||
      String(followUp?.contact_name ?? "").trim() ||
      (fallbackId ? `Follow Up ${fallbackId.slice(0, 8)}` : "Follow Up");
    const formatFollowUpBucketPreviewTitle = (
      followUp?: { title?: string | null; description?: string | null } | null,
      fallbackId?: string,
    ) =>
      String(followUp?.title ?? "").trim() ||
      String(followUp?.description ?? "").trim() ||
      (fallbackId ? `Follow Up ${fallbackId.slice(0, 8)}` : "Follow Up");
    const formatFollowUpPreviewMeta = (followUp?: ContactFollowUp | null) =>
      [
        String(followUp?.contact_name ?? "").trim(),
        formatLabel(typeof followUp?.follow_up_type === "string" ? followUp.follow_up_type : undefined, ""),
        followUp?.next_follow_up_date ? formatActivityDate(String(followUp.next_follow_up_date)) : "",
      ]
        .filter(Boolean)
        .join(" · ");
    const formatRecentFollowUpTitle = (followUp?: DashboardRecentFollowUpItem | null) =>
      String(followUp?.title ?? "").trim() ||
      String(followUp?.contact_name ?? "").trim() ||
      String(followUp?.description ?? "").trim() ||
      (followUp?.id ? `Follow Up ${String(followUp.id).slice(0, 8)}` : "Follow Up");
    const formatRecentFollowUpMeta = (followUp?: DashboardRecentFollowUpItem | null) =>
      [
        String(followUp?.contact_name ?? "").trim(),
        String(followUp?.company_name ?? "").trim(),
        formatLabel(typeof followUp?.follow_up_type === "string" ? followUp.follow_up_type : undefined, ""),
        followUp?.created_at ? formatActivityDate(String(followUp.created_at)) : "",
      ]
        .filter(Boolean)
        .join(" · ");

    const leadItemsToDisplay = activeLeadStatusTab === "all"
      ? myLeadStats.items
      : myLeadStats.items.filter((item) => item.status === activeLeadStatusTab);
    const followUpItemsToDisplay = followUpsDueStats.items.filter((item) => item.key === activeFollowUpDueTab);

    return (
      <div className="min-w-0 rounded-2xl p-5 h-[420px] overflow-hidden" style={cs}>
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <span className="font-bold text-sm" style={{ color: text }}>Follow Up Due & Leads</span>
          </div>
          <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ background: "rgba(234,88,12,0.10)", color: "#ea580c" }}>
            {effectiveActiveLeadPanelTab === "recentFollowUps" ? `${recentFollowUps.length} recent` : effectiveActiveLeadPanelTab === "followUpsDue" ? `${followUpsDueStats.total} open` : `${myLeadStats.total} leads`}
          </span>
        </div>
        <div
          className="grid gap-1.5 rounded-2xl p-1"
          style={{
            background: isDark ? "rgba(255,255,255,0.04)" : "rgba(15,23,42,0.05)",
            gridTemplateColumns: `repeat(${showRecentFollowUps ? 3 : 2}, minmax(0, 1fr))`,
          }}
        >
          {showRecentFollowUps ? (
            <button type="button" onClick={() => setActiveLeadPanelTab("recentFollowUps")} style={activeTabButton("recentFollowUps")}>
              Recent
            </button>
          ) : null}
          <button type="button" onClick={() => setActiveLeadPanelTab("followUpsDue")} style={activeTabButton("followUpsDue")}>
            Follow Up Due
          </button>
          <button type="button" onClick={() => setActiveLeadPanelTab("leads")} style={activeTabButton("leads")}>
            Leads
          </button>
        </div>

        <div className="mt-3 flex h-[calc(100%-5.8rem)] flex-col overflow-hidden">
          {effectiveActiveLeadPanelTab === "recentFollowUps" ? (
            <div className="dashboard-scrollbar flex flex-1 flex-col gap-2.5 overflow-y-auto pr-1">
              {recentFollowUps.length > 0 ? (
                recentFollowUps.map((followUp) => (
                  <button
                    key={String(followUp.id ?? `${followUp.created_at}-${followUp.title}`)}
                    type="button"
                    onClick={() => openFollowUpContactDetail(followUp)}
                    className="rounded-xl px-3 py-3 text-left transition-colors"
                    style={{
                      ...panelShellStyle,
                      background: isDark ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.78)",
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-bold" style={{ color: text }}>
                          {formatRecentFollowUpTitle(followUp)}
                        </p>
                        <p className="mt-1 truncate text-[10px]" style={{ color: sub }}>
                          {formatRecentFollowUpMeta(followUp)}
                        </p>
                      </div>
                      <span className="rounded-full px-2 py-1 text-[9px] font-semibold" style={{ color: "#E97124", background: "rgba(233,113,36,0.10)" }}>
                        Recent
                      </span>
                    </div>
                  </button>
                ))
              ) : (
                <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-xl border px-4 text-center" style={{ borderColor: cardBorder, color: sub }}>
                  <span className="text-sm">No recent follow ups in the last 7 days.</span>
                </div>
              )}
            </div>
          ) : effectiveActiveLeadPanelTab === "followUpsDue" ? (
            <div className="flex flex-1 flex-col overflow-hidden">
              <div className="dashboard-scrollbar flex gap-2 overflow-x-auto pb-1">
                {followUpsDueStats.items.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setActiveFollowUpDueTab(item.key)}
                    style={pillTabButton(activeFollowUpDueTab === item.key, item.color)}
                  >
                    {item.label} ({item.total})
                  </button>
                ))}
              </div>

              <div className="dashboard-scrollbar mt-3 flex flex-1 flex-col gap-2.5 overflow-y-auto pr-1">
                {followUpItemsToDisplay.some((item) => item.total > 0) ? (
                  followUpItemsToDisplay.flatMap((item) =>
                    item.ids.map((followUpId, index) => {
                      const followUpDetail = followUpDueMap.get(followUpId);
                      const followUpSummary = item.records[index];
                      return (
                        <button
                          key={`${item.key}-${followUpId}`}
                          type="button"
                          onClick={() => openFollowUpContactDetail(followUpDetail)}
                          className="rounded-xl px-3 py-3 text-left transition-colors"
                          style={{
                            ...panelShellStyle,
                            background: isDark ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.78)",
                          }}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate text-[11px] font-bold" style={{ color: text }}>
                                {formatFollowUpPreviewTitle(followUpDetail, followUpId) || formatFollowUpBucketPreviewTitle(followUpSummary, followUpId)}
                              </p>
                              <p className="mt-1 truncate text-[10px]" style={{ color: sub }}>
                                {formatFollowUpPreviewMeta(followUpDetail) || (followUpSummary?.next_follow_up_date ? formatActivityDate(followUpSummary.next_follow_up_date) : `Follow Up ID ${followUpId.slice(0, 8)}`)}
                              </p>
                            </div>
                            <span className="rounded-full px-2 py-1 text-[9px] font-semibold" style={{ color: item.color, background: `${item.color}14` }}>
                              {item.label}
                            </span>
                          </div>
                        </button>
                      );
                    }),
                  )
                ) : (
                  <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-xl border px-4 text-center" style={{ borderColor: cardBorder, color: sub }}>
                    <span className="text-sm">No follow ups in this bucket right now.</span>
                  </div>
                )}
              </div>
            </div>
          ) : myLeadStats.items.length > 0 ? (
            <div className="flex flex-1 flex-col overflow-hidden">


              <div className="dashboard-scrollbar flex gap-2 overflow-x-auto pb-1">
                {myLeadStats.items.map((item) => {
                  const statusColor = LEAD_STATUS_COLORS[item.status as LeadStatusKey] ?? "#0EA5E9";
                  return (
                    <button
                      key={item.status}
                      type="button"
                      onClick={() => setActiveLeadStatusTab(item.status as LeadStatusKey)}
                      style={pillTabButton(activeLeadStatusTab === item.status, statusColor)}
                    >
                      {item.label} ({item.total})
                    </button>
                  );
                })}
              </div>

              <div className="dashboard-scrollbar mt-3 flex flex-1 flex-col gap-2.5 overflow-y-auto pr-1">
                {leadItemsToDisplay.map((item) => {
                  const statusColor = LEAD_STATUS_COLORS[item.status as LeadStatusKey] ?? "#0EA5E9";
                  const leadsToShow = (item as any).leads?.length > 0
                    ? (item as any).leads
                    : item.previewLeadIds.map((id: string) => ({ id, contact_name: null, company_name: null }));
                  return leadsToShow.length > 0 ? (
                    leadsToShow.map((lead: any) => (
                      <button
                        key={`${item.status}-${lead.id}`}
                        type="button"
                        onClick={() => openLeadDetail(lead.id)}
                        className="rounded-xl px-3 py-3 text-left transition-colors"
                        style={{ ...panelShellStyle, background: isDark ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.78)" }}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-[11px] font-bold" style={{ color: text }}>
                              {lead.contact_name?.trim() || `Lead ${lead.id.slice(0, 8)}`}
                            </p>
                            <p className="mt-1 truncate text-[10px]" style={{ color: sub }}>
                              {[lead.company_name?.trim(), item.label].filter(Boolean).join(" · ") || `Lead ID ${lead.id.slice(0, 8)}`}
                            </p>
                          </div>
                          <span className="rounded-full px-2 py-1 text-[9px] font-semibold" style={{ color: statusColor, background: `${statusColor}14` }}>
                            {item.label}
                          </span>
                        </div>
                      </button>
                    ))
                  ) : (
                    <div key={`${item.status}-empty`} className="rounded-xl px-3 py-3" style={{ ...panelShellStyle, background: isDark ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.78)" }}>
                      <p className="text-[10px]" style={{ color: sub }}>No lead preview available for {item.label}.</p>
                    </div>
                  );
                })}

                {leadItemsToDisplay.length === 0 ? (
                  <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-xl border px-4 text-center" style={{ borderColor: cardBorder, color: sub }}>
                    <span className="text-sm">No leads found for this status.</span>
                  </div>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-xl border px-4 text-center" style={{ borderColor: cardBorder, color: sub }}>
              <span className="text-sm">No my leads data available.</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  function renderDesktopTaskOverviewSection() {
    return (
      <div className="min-w-0 h-full min-h-[420px] cursor-pointer rounded-2xl p-4" style={cs} onClick={() => navigate("/tasks")}>
        <div className="mb-3">
          <span className="text-sm font-bold" style={{ color: text }}>Tasks Overview</span>
        </div>
        <div className="flex h-[calc(100%-2rem)] min-h-[320px] items-center">
          <TasksVariablePieChart
            isDark={isDark}
            data={{ byStatus: data?.pipeline?.tasks?.byStatus ?? {}, byPriority: data?.pipeline?.tasks?.byPriority ?? {} }}
          />
        </div>
      </div>
    );
  }

  function renderDesktopSalesTargetsSection(compact = false) {
    return (
      <div
        className={compact ? "min-w-0 rounded-2xl p-4 h-full max-h-max overflow-hidden" : "min-w-0 h-full max-h-max rounded-2xl p-4"}
        style={cs}
      >
        <div className="flex items-center justify-between gap-3">
          <span className="font-bold text-sm" style={{ color: text }}>Personal Sales Targets</span>
          <div className="flex items-center gap-2">
            <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ color: "#0EA5E9", background: "rgba(14,165,233,0.12)" }}>{salesTargetStats.totalTargets} total</span>
            <button
              type="button"
              disabled={effectivePersonalSalesTargets.length <= 1}
              onClick={() => setActiveSalesTargetIndex((current) => Math.max(0, current - 1))}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border"
              style={{
                borderColor: cardBorder,
                background: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
                color: text,
                opacity: effectivePersonalSalesTargets.length > 1 ? 1 : 0.45,
                cursor: effectivePersonalSalesTargets.length > 1 ? "pointer" : "not-allowed",
              }}
              aria-label="Previous sales target"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              disabled={effectivePersonalSalesTargets.length <= 1}
              onClick={() => setActiveSalesTargetIndex((current) => Math.min(effectivePersonalSalesTargets.length - 1, current + 1))}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border"
              style={{
                borderColor: cardBorder,
                background: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
                color: text,
                opacity: effectivePersonalSalesTargets.length > 1 ? 1 : 0.45,
                cursor: effectivePersonalSalesTargets.length > 1 ? "pointer" : "not-allowed",
              }}
              aria-label="Next sales target"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <div className="rounded-xl px-3 py-2.5" style={{ background: isDark ? "rgba(14,165,233,0.08)" : "rgba(14,165,233,0.06)" }}>
            <p className="text-[9px] uppercase tracking-[0.16em]" style={{ color: sub }}>Target</p>
            <p className="mt-1 break-words text-[14px] font-bold leading-tight" style={{ color: "#0EA5E9" }}>{formatCurrency(salesTargetStats.totalTargetAmount)}</p>
          </div>
          <div className="rounded-xl px-3 py-2.5" style={{ background: isDark ? "rgba(16,185,129,0.08)" : "rgba(16,185,129,0.06)" }}>
            <p className="text-[9px] uppercase tracking-[0.16em]" style={{ color: sub }}>Achieved</p>
            <p className="mt-1 break-words text-[14px] font-bold leading-tight" style={{ color: "#10B981" }}>{formatCurrency(salesTargetStats.totalAchievedAmount)}</p>
          </div>
          <div className="rounded-xl px-3 py-2.5" style={{ background: isDark ? "rgba(249,115,22,0.08)" : "rgba(249,115,22,0.06)" }}>
            <p className="text-[9px] uppercase tracking-[0.16em]" style={{ color: sub }}>Remaining</p>
            <p className="mt-1 break-words text-[14px] font-bold leading-tight" style={{ color: "#F97316" }}>{formatCurrency(salesTargetStats.totalRemainingAmount)}</p>
          </div>
        </div>

        <div className="mt-3 grid gap-2">
          {activeSalesTarget ? (
            (() => {
              const achievementPercent = Math.max(0, Math.min(100, Number(activeSalesTarget.achievement_percent ?? 0)));
              return (
                <button
                  type="button"
                  onClick={() => openSalesTargetDetail(activeSalesTarget.id)}
                  className="rounded-xl px-3 py-3 text-left transition-colors"
                  style={{
                    background: isDark ? "rgba(255,255,255,0.03)" : "rgba(15,23,42,0.03)",
                    border: `1px solid ${cardBorder}`,
                  }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-[12px] font-bold leading-snug" style={{ color: text }}>{activeSalesTarget.report_name ?? "Sales Target"}</p>
                      <p className="mt-0.5 break-words text-[10px] leading-snug" style={{ color: sub }}>{getSalesTargetSubtitle(activeSalesTarget)}</p>
                      <p className="mt-0.5 break-words text-[10px] leading-snug" style={{ color: sub }}>{formatTargetDateRange(activeSalesTarget.start_date, activeSalesTarget.end_date)}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-[10px] font-bold px-2 py-1 rounded-md capitalize" style={getSalesStatusStyles(activeSalesTarget.status)}>
                        {formatLabel(activeSalesTarget.status, "Target")}
                      </span>
                      <span className="text-[11px] font-bold" style={{ color: "#0EA5E9" }}>{Math.round(achievementPercent)}%</span>
                    </div>
                  </div>

                  <div className="mt-2 h-2 overflow-hidden rounded-full" style={{ background: isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)" }}>
                    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${achievementPercent}%`, background: "linear-gradient(90deg, #10B981 0%, #0EA5E9 100%)" }} />
                  </div>

                  <div className="mt-2 grid gap-2 sm:grid-cols-3">
                    <div className="rounded-lg px-2.5 py-2" style={{ background: isDark ? "rgba(14,165,233,0.06)" : "rgba(14,165,233,0.05)" }}>
                      <p className="text-[9px] uppercase tracking-wide" style={{ color: sub }}>Target</p>
                      <p className="mt-0.5 break-words text-[11px] font-bold leading-tight" style={{ color: text }}>{formatCurrency(activeSalesTarget.target_amount)}</p>
                    </div>
                    <div className="rounded-lg px-2.5 py-2" style={{ background: isDark ? "rgba(16,185,129,0.06)" : "rgba(16,185,129,0.05)" }}>
                      <p className="text-[9px] uppercase tracking-wide" style={{ color: sub }}>Achieved</p>
                      <p className="mt-0.5 break-words text-[11px] font-bold leading-tight" style={{ color: "#10B981" }}>{formatCurrency(activeSalesTarget.achieved_amount)}</p>
                    </div>
                    <div className="rounded-lg px-2.5 py-2" style={{ background: isDark ? "rgba(249,115,22,0.06)" : "rgba(249,115,22,0.05)" }}>
                      <p className="text-[9px] uppercase tracking-wide" style={{ color: sub }}>Remaining</p>
                      <p className="mt-0.5 break-words text-[11px] font-bold leading-tight" style={{ color: "#F97316" }}>{formatCurrency(activeSalesTarget.remaining_amount)}</p>
                    </div>
                  </div>
                </button>
              );
            })()
          ) : (
            <div className="flex min-h-[240px] flex-col items-center justify-center gap-2 rounded-xl border px-4 py-8 text-center" style={{ borderColor: cardBorder, background: isDark ? "rgba(255,255,255,0.02)" : "rgba(15,23,42,0.02)" }}>
              <span className="text-3xl opacity-30">🎯</span>
              <span className="text-sm font-medium" style={{ color: text }}>No sales targets available</span>
              <span className="text-[11px]" style={{ color: sub }}>Targets will appear here once assigned.</span>
            </div>
          )}
          {effectivePersonalSalesTargets.length > 1 ? (
            <div className="flex items-center justify-center gap-1.5 pt-1">
              {effectivePersonalSalesTargets.map((target, index) => (
                <button
                  key={target.id}
                  type="button"
                  onClick={() => setActiveSalesTargetIndex(index)}
                  className="h-2 rounded-full transition-all"
                  style={{
                    width: index === activeSalesTargetIndex ? 20 : 8,
                    background: index === activeSalesTargetIndex ? "#0EA5E9" : (isDark ? "rgba(255,255,255,0.18)" : "rgba(15,23,42,0.16)"),
                  }}
                  aria-label={`Go to sales target ${index + 1}`}
                />
              ))}
            </div>
          ) : null}
        </div>

        <div className="mt-3">
          <button
            type="button"
            onClick={() => navigate("/sales-targets")}
            className="w-full rounded-xl px-3 py-2.5 text-[11px] font-semibold transition-colors"
            style={{
              color: "#0EA5E9",
              background: isDark ? "rgba(14,165,233,0.10)" : "rgba(14,165,233,0.08)",
              border: "1px solid rgba(14,165,233,0.18)",
            }}
          >
            View all sales targets
          </button>
        </div>
      </div>
    );
  }

  function renderDesktopTaskPrioritySection() {
    return (
      <div className="min-w-0 rounded-2xl p-5 h-[396px] cursor-pointer overflow-hidden" style={cs} onClick={() => navigate(sections.tasks ? "/tasks" : "/reports")}>
        <div className="flex items-center justify-between mb-1">
          <span className="font-bold text-sm" style={{ color: text }}>{sections.tasks ? "Tasks by Priority" : "Sales Targets"}</span>
          {sections.tasks && (
            <div className="flex gap-1.5">
              {Object.entries(PC).map(([k, c]) => (
                <span key={k} className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md" style={{ color: c, background: `${c}15` }}>{k}</span>
              ))}
            </div>
          )}
        </div>
        {sections.tasks ? (
          taskStats.total > 0
            ? <div className="mt-4"><HighchartsReact highcharts={Highcharts} options={taskPriorityOpts} /></div>
            : <div className="h-[180px] flex flex-col items-center justify-center gap-2" style={{ color: sub }}><span className="text-3xl opacity-30">📊</span><span className="text-sm">No tasks yet</span></div>
        ) : (
          <div className="h-[180px] flex flex-col items-center justify-center gap-2 text-center" style={{ color: sub }}>
            <span className="text-3xl opacity-30">🎯</span>
            <span className="text-sm font-medium" style={{ color: text }}>No sales targets available</span>
            <span className="text-[11px]">Targets will appear here once assigned.</span>
          </div>
        )}
      </div>
    );
  }

  function renderDesktopPrimaryDepartmentSection() {
    if (isSalesUser) return renderDesktopSalesTargetsSection();
    if (isAfterSalesUser) return renderDesktopOrdersSection();
    return renderDesktopTaskPrioritySection();
  }

  // ─────────────────────────────────────────────
  // MOBILE VIEW
  // ─────────────────────────────────────────────
  if (isMobile) {
    const mobilePageBg = isDark ? "rgb(35, 35, 35)" : "#f4f6fb";
    const mobileCardBg = isDark ? "rgba(20,20,20,0.96)" : "#ffffff";
    const mobileAccent = "#ea580c";
    const mobileAccentSoft = isDark ? "rgba(234,88,12,0.18)" : "rgba(234,88,12,0.12)";

    // ── reusable style objects (mirrors AdminDashboard mobile) ──────────────
    const card: React.CSSProperties = {
      background: mobileCardBg,
      border: `1px solid ${cardBorder}`,
      boxShadow: cardShadow,
      borderRadius: "1rem",
      width: "100%",
      boxSizing: "border-box",
    };

    const innerCard: React.CSSProperties = {
      border: `1px solid ${cardBorder}`,
      background: isDark ? "rgba(255,255,255,0.03)" : "rgba(15,23,42,0.03)",
      borderRadius: 10,

    };

    const rowItem: React.CSSProperties = {
      display: "flex",
      alignItems: "center",
      gap: 8,
      padding: "10px 11px",
      borderRadius: 10,
      background: isDark ? "rgba(255,255,255,0.03)" : "rgba(15,23,42,0.03)",
      border: `1px solid ${cardBorder}`,
      width: "100%",
      boxSizing: "border-box" as const,
    };

    const sectionTitle: React.CSSProperties = { fontSize: 13, fontWeight: 700, margin: 0, color: text };

    // ── section renderers ────────────────────────────────────────────────────

    function renderContacts() {
      const activeTabButton = (tab: LeadPanelTabKey) => ({
        flex: 1,
        borderRadius: 12,
        padding: "10px 12px",
        fontSize: 12,
        fontWeight: 700,
        textAlign: "center" as const,
        transition: "all 160ms ease",
        background: effectiveActiveLeadPanelTab === tab ? "#E97124" : "transparent",
        color: effectiveActiveLeadPanelTab === tab ? "#fff" : text,
        border: "none",
        cursor: "pointer",
        boxShadow: effectiveActiveLeadPanelTab === tab ? "0 10px 24px rgba(233,113,36,0.25)" : "none",
      });
      const pillTabButton = (isActive: boolean, color: string) => ({
        borderRadius: 999,
        padding: "8px 12px",
        fontSize: 11,
        fontWeight: 700,
        whiteSpace: "nowrap" as const,
        transition: "all 160ms ease",
        background: isActive ? color : (isDark ? "rgba(255,255,255,0.03)" : "rgba(15,23,42,0.04)"),
        color: isActive ? "#fff" : text,
        border: `1px solid ${isActive ? color : cardBorder}`,
        cursor: "pointer",
        boxShadow: isActive ? `0 10px 24px ${color}2f` : "none",
      });
      const panelShellStyle: React.CSSProperties = {
        border: `1px solid ${cardBorder}`,
        background: isDark ? "rgba(255,255,255,0.03)" : "rgba(15,23,42,0.03)",
        borderRadius: 16,
      };
      const formatFollowUpPreviewTitle = (followUp?: ContactFollowUp | null, fallbackId?: string) =>
        String(followUp?.title ?? "").trim() ||
        String(followUp?.contact_name ?? "").trim() ||
        (fallbackId ? `Follow Up ${fallbackId.slice(0, 8)}` : "Follow Up");
      const formatFollowUpPreviewMeta = (followUp?: ContactFollowUp | null) =>
        [
          String(followUp?.contact_name ?? "").trim(),
          formatLabel(typeof followUp?.follow_up_type === "string" ? followUp.follow_up_type : undefined, ""),
          followUp?.next_follow_up_date ? formatActivityDate(String(followUp.next_follow_up_date)) : "",
        ]
          .filter(Boolean)
          .join(" · ");
      const formatRecentFollowUpTitle = (followUp?: DashboardRecentFollowUpItem | null) =>
        String(followUp?.title ?? "").trim() ||
        String(followUp?.contact_name ?? "").trim() ||
        String(followUp?.description ?? "").trim() ||
        (followUp?.id ? `Follow Up ${String(followUp.id).slice(0, 8)}` : "Follow Up");
      const formatRecentFollowUpMeta = (followUp?: DashboardRecentFollowUpItem | null) =>
        [
          String(followUp?.contact_name ?? "").trim(),
          String(followUp?.company_name ?? "").trim(),
          formatLabel(typeof followUp?.follow_up_type === "string" ? followUp.follow_up_type : undefined, ""),
          followUp?.created_at ? formatActivityDate(String(followUp.created_at)) : "",
        ]
          .filter(Boolean)
          .join(" · ");
      const leadItemsToDisplay = activeLeadStatusTab === "all"
        ? myLeadStats.items
        : myLeadStats.items.filter((item) => item.status === activeLeadStatusTab);
      const followUpItemsToDisplay = followUpsDueStats.items.filter((item) => item.key === activeFollowUpDueTab);

      return (
        <MobileSectionShell>
          <MobileSectionHeader
            title="Follow Up Due & Leads"
            meta={effectiveActiveLeadPanelTab === "recentFollowUps" ? `${recentFollowUps.length} recent` : effectiveActiveLeadPanelTab === "followUpsDue" ? `${followUpsDueStats.total} open` : `${myLeadStats.total} leads`}
            metaStyle={{ fontSize: 11, color: "#F97316", fontWeight: 700 }}
            sectionTitle={sectionTitle}
          />
          <div style={{ ...innerCard, padding: 8, display: "flex", flexDirection: "column", gap: 8, width: "100%", maxWidth: "100%", minWidth: 0, margin: "0 auto" }}>
            <div
              style={{
                display: "grid",
                gap: 6,
                borderRadius: 16,
                padding: 4,
                background: isDark ? "rgba(255,255,255,0.04)" : "rgba(15,23,42,0.05)",
                gridTemplateColumns: `repeat(${showRecentFollowUps ? 3 : 2}, minmax(0, 1fr))`,
              }}
            >
              {showRecentFollowUps ? (
                <button type="button" onClick={() => setActiveLeadPanelTab("recentFollowUps")} style={activeTabButton("recentFollowUps")}>
                  Recent
                </button>
              ) : null}
              <button type="button" onClick={() => setActiveLeadPanelTab("followUpsDue")} style={activeTabButton("followUpsDue")}>
                Follow Up Due
              </button>
              <button type="button" onClick={() => setActiveLeadPanelTab("leads")} style={activeTabButton("leads")}>
                Leads
              </button>
            </div>

            {effectiveActiveLeadPanelTab === "recentFollowUps" ? (
              <div className="dashboard-scrollbar" style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 420, overflowY: "auto", paddingRight: 2, minWidth: 0 }}>
                {recentFollowUps.length > 0 ? (
                  recentFollowUps.map((followUp) => (
                    <button
                      key={String(followUp.id ?? `${followUp.created_at}-${followUp.title}`)}
                      type="button"
                      onClick={() => openFollowUpContactDetail(followUp)}
                      style={{
                        ...panelShellStyle,
                        background: isDark ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.78)",
                        padding: "12px",
                        textAlign: "left",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {formatRecentFollowUpTitle(followUp)}
                          </p>
                          <p style={{ margin: "4px 0 0", fontSize: 10, color: sub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {formatRecentFollowUpMeta(followUp)}
                          </p>
                        </div>
                        <span style={{ borderRadius: 999, padding: "4px 8px", fontSize: 9, fontWeight: 700, color: "#E97124", background: "rgba(233,113,36,0.10)", flexShrink: 0 }}>
                          Recent
                        </span>
                      </div>
                    </button>
                  ))
                ) : (
                  <div style={{ ...panelShellStyle, padding: "28px 12px", textAlign: "center", color: sub, fontSize: 12 }}>
                    No recent follow ups in the last 7 days.
                  </div>
                )}
              </div>
            ) : effectiveActiveLeadPanelTab === "followUpsDue" ? (
              <>
                <div className="dashboard-scrollbar" style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2, minWidth: 0 }}>
                  {followUpsDueStats.items.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setActiveFollowUpDueTab(item.key)}
                      style={pillTabButton(activeFollowUpDueTab === item.key, item.color)}
                    >
                      {item.label} ({item.total})
                    </button>
                  ))}
                </div>

                <div className="dashboard-scrollbar" style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 420, overflowY: "auto", paddingRight: 2, minWidth: 0 }}>
                  {followUpItemsToDisplay.some((item) => item.total > 0) ? (
                    followUpItemsToDisplay.flatMap((item) =>
                      item.ids.map((followUpId, index) => {
                        const followUpDetail = followUpDueMap.get(followUpId);
                        const followUpSummary = item.records[index];
                        return (
                          <button
                            key={`${item.key}-${followUpId}`}
                            type="button"
                            onClick={() => openFollowUpContactDetail(followUpDetail)}
                            style={{
                              ...panelShellStyle,
                              background: isDark ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.78)",
                              padding: "12px",
                              textAlign: "left",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                  {formatFollowUpPreviewTitle(followUpDetail, followUpId)}
                                </p>
                                <p style={{ margin: "4px 0 0", fontSize: 10, color: sub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                  {formatFollowUpPreviewMeta(followUpDetail) || (followUpSummary?.next_follow_up_date ? formatActivityDate(followUpSummary.next_follow_up_date) : `Follow Up ID ${followUpId.slice(0, 8)}`)}
                                </p>
                              </div>
                              <span style={{ borderRadius: 999, padding: "4px 8px", fontSize: 9, fontWeight: 700, color: item.color, background: `${item.color}14`, flexShrink: 0 }}>
                                {item.label}
                              </span>
                            </div>
                          </button>
                        );
                      }),
                    )
                  ) : (
                    <div style={{ ...panelShellStyle, padding: "28px 12px", textAlign: "center", color: sub, fontSize: 12 }}>
                      No follow ups in this bucket right now.
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="dashboard-scrollbar" style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2, minWidth: 0 }}>
                  {myLeadStats.items.map((item) => {
                    const statusColor = LEAD_STATUS_COLORS[item.status as LeadStatusKey] ?? "#0EA5E9";
                    return (
                      <button
                        key={item.status}
                        type="button"
                        onClick={() => setActiveLeadStatusTab(item.status as LeadStatusKey)}
                        style={pillTabButton(activeLeadStatusTab === item.status, statusColor)}
                      >
                        {item.label} ({item.total})
                      </button>
                    );
                  })}
                </div>

                <div className="dashboard-scrollbar" style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 420, overflowY: "auto", paddingRight: 2, minWidth: 0 }}>
                  {leadItemsToDisplay.map((item) => {
                    const statusColor = LEAD_STATUS_COLORS[item.status as LeadStatusKey] ?? "#0EA5E9";
                    const leadsToShow = (item as any).leads?.length > 0
                      ? (item as any).leads
                      : item.previewLeadIds.map((id: string) => ({ id, contact_name: null, company_name: null }));
                    return leadsToShow.length > 0 ? (
                      leadsToShow.map((lead: any) => (
                        <button
                          key={`${item.status}-${lead.id}`}
                          type="button"
                          onClick={() => openLeadDetail(lead.id)}
                          style={{ ...panelShellStyle, background: isDark ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.78)", padding: "12px", textAlign: "left" }}
                        >
                          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {lead.contact_name?.trim() || `Lead ${lead.id.slice(0, 8)}`}
                              </p>
                              <p style={{ margin: "4px 0 0", fontSize: 10, color: sub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {[lead.company_name?.trim(), item.label].filter(Boolean).join(" · ") || `Lead ID ${lead.id.slice(0, 8)}`}
                              </p>
                            </div>
                            <span style={{ borderRadius: 999, padding: "4px 8px", fontSize: 9, fontWeight: 700, color: statusColor, background: `${statusColor}14`, flexShrink: 0 }}>
                              {item.label}
                            </span>
                          </div>
                        </button>
                      ))
                    ) : (
                      <div key={`${item.status}-empty`} style={{ ...panelShellStyle, background: isDark ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.78)", padding: "12px", color: sub, fontSize: 10 }}>
                        No lead preview available for {item.label}.
                      </div>
                    );
                  })}

                  {leadItemsToDisplay.length === 0 ? (
                    <div style={{ ...panelShellStyle, padding: "28px 12px", textAlign: "center", color: sub, fontSize: 12 }}>
                      No leads found for this status.
                    </div>
                  ) : null}
                </div>
              </>
            )}
          </div>
        </MobileSectionShell>
      );
    }

    function renderTasksPriority() {
      return (
        <MobileSectionShell>
          <MobileSectionHeader title="Tasks by Priority" meta={`${taskStats.total} total`} metaStyle={{ fontSize: 10, color: sub, fontWeight: 600 }} sectionTitle={sectionTitle} />
          <div style={{ ...innerCard, padding: 10 }}>
            {taskStats.total > 0
              ? <HighchartsReact highcharts={Highcharts} options={taskPriorityOpts} />
              : <div style={{ padding: "32px 0", textAlign: "center", color: sub, fontSize: 12 }}>No tasks yet</div>}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            {Object.entries(taskStats.byPriority).map(([k, v]) => (
              <div key={k} style={{ ...innerCard, padding: "8px 10px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: PC[k] ?? "#6C8FFF", flexShrink: 0 }} />
                  <span style={{ fontSize: 11, color: text, fontWeight: 600, textTransform: "capitalize" }}>{k}</span>
                </div>
                <span style={{ fontSize: 13, fontWeight: 700, color: PC[k] ?? "#6C8FFF" }}>{v}</span>
              </div>
            ))}
          </div>
        </MobileSectionShell>
      );
    }

    function renderTasksOverview() {
      return (
        <MobileSectionShell>
          <MobileSectionHeader title="Tasks Overview" meta={`${taskStats.total} total`} metaStyle={{ fontSize: 10, color: "#6C8FFF", fontWeight: 700 }} sectionTitle={sectionTitle} />
          <div style={{ ...innerCard, padding: 10, minHeight: 280, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <TasksVariablePieChart
              isDark={isDark}
              data={{ byStatus: data?.pipeline?.tasks?.byStatus ?? {}, byPriority: data?.pipeline?.tasks?.byPriority ?? {} }}
            />
          </div>
        </MobileSectionShell>
      );
    }

    function renderSalesTargets() {
      return (
        <MobileSectionShell>
          <MobileSectionHeader
            title="Personal Sales Targets"
            meta={`${salesTargetStats.totalTargets} total`}
            metaStyle={{ fontSize: 10, color: "#0EA5E9", fontWeight: 700 }}
            sectionTitle={sectionTitle}
          />
          <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 6 }}>
            <div style={{ ...innerCard, padding: "10px 12px" }}>
              <p style={{ margin: 0, fontSize: 9, color: sub, textTransform: "uppercase", fontWeight: 700 }}>Target</p>
              <p style={{ margin: "4px 0 0", fontSize: 15, fontWeight: 700, color: "#0EA5E9" }}>{formatCurrency(salesTargetStats.totalTargetAmount)}</p>
            </div>
            <div style={{ ...innerCard, padding: "10px 12px" }}>
              <p style={{ margin: 0, fontSize: 9, color: sub, textTransform: "uppercase", fontWeight: 700 }}>Achieved</p>
              <p style={{ margin: "4px 0 0", fontSize: 15, fontWeight: 700, color: "#10B981" }}>{formatCurrency(salesTargetStats.totalAchievedAmount)}</p>
            </div>
            <div style={{ ...innerCard, padding: "10px 12px" }}>
              <p style={{ margin: 0, fontSize: 9, color: sub, textTransform: "uppercase", fontWeight: 700 }}>Remaining</p>
              <p style={{ margin: "4px 0 0", fontSize: 15, fontWeight: 700, color: "#F97316" }}>{formatCurrency(salesTargetStats.totalRemainingAmount)}</p>
            </div>
          </div>

          {activeSalesTarget ? (
            (() => {
              const achievementPercent = Math.max(0, Math.min(100, Number(activeSalesTarget.achievement_percent ?? 0)));
              return (
                <button
                  type="button"
                  onClick={() => openSalesTargetDetail(activeSalesTarget.id)}
                  style={{ ...innerCard, padding: 12, textAlign: "left", cursor: "pointer", width: "100%" }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {activeSalesTarget.report_name ?? "Sales Target"}
                      </p>
                      <p style={{ margin: "3px 0 0", fontSize: 10, color: sub }}>
                        {getSalesTargetSubtitle(activeSalesTarget)}
                      </p>
                      <p style={{ margin: "3px 0 0", fontSize: 10, color: sub }}>
                        {formatTargetDateRange(activeSalesTarget.start_date, activeSalesTarget.end_date)}
                      </p>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4, flexShrink: 0 }}>
                      <span style={{ fontSize: 9, fontWeight: 700, padding: "3px 7px", borderRadius: 6, ...getSalesStatusStyles(activeSalesTarget.status) }}>
                        {formatLabel(activeSalesTarget.status, "Target")}
                      </span>
                      <span style={{ fontSize: 11, fontWeight: 700, color: "#0EA5E9" }}>{Math.round(achievementPercent)}%</span>
                    </div>
                  </div>

                  <div style={{ marginTop: 10, height: 6, borderRadius: 999, overflow: "hidden", background: isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)" }}>
                    <div style={{ height: "100%", width: `${achievementPercent}%`, borderRadius: 999, background: "linear-gradient(90deg, #10B981 0%, #0EA5E9 100%)" }} />
                  </div>
                </button>
              );
            })()
          ) : (
            <MobileEmptyState message="No sales targets available" innerCard={innerCard} />
          )}

          {effectivePersonalSalesTargets.length > 1 ? (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
              <button
                type="button"
                onClick={() => setActiveSalesTargetIndex((current) => Math.max(0, current - 1))}
                disabled={activeSalesTargetIndex === 0}
                style={{ ...innerCard, width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", cursor: activeSalesTargetIndex === 0 ? "not-allowed" : "pointer", opacity: activeSalesTargetIndex === 0 ? 0.45 : 1 }}
                aria-label="Previous sales target"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() => setActiveSalesTargetIndex((current) => Math.min(effectivePersonalSalesTargets.length - 1, current + 1))}
                disabled={activeSalesTargetIndex >= effectivePersonalSalesTargets.length - 1}
                style={{ ...innerCard, width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", cursor: activeSalesTargetIndex >= effectivePersonalSalesTargets.length - 1 ? "not-allowed" : "pointer", opacity: activeSalesTargetIndex >= effectivePersonalSalesTargets.length - 1 ? 0.45 : 1 }}
                aria-label="Next sales target"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          ) : null}
        </MobileSectionShell>
      );
    }

    function renderCurrentActivity() {
      return (
        <MobileSectionShell>
          <MobileSectionHeader title="Current Activity" meta={`${recentActivities.length} updates`} metaStyle={{ fontSize: 10, color: "#6C8FFF", fontWeight: 700 }} sectionTitle={sectionTitle} />
          {currentActivity ? (
            <>
              <div style={{ ...innerCard, padding: 12, cursor: "pointer" }} onClick={() => openActivityDetail(currentActivity)}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, marginBottom: 8 }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{currentActivity.activity_name ?? "Activity"}</p>
                    <p style={{ margin: "3px 0 0", fontSize: 10, color: sub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{currentActivity.project_name ?? "Unassigned Project"}</p>
                    {currentActivity.description && (
                      <p style={{ margin: "2px 0 0", fontSize: 9, color: sub, opacity: 0.8, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{currentActivity.description}</p>
                    )}
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end" }}>
                  <span style={{ fontSize: 9, color: sub }}>{formatActivityDate(currentActivity.created_at)}</span>
                </div>
              </div>
              {recentActivities.slice(1, 6).map((activity, index) => (
                <div key={`${activity.activity_name ?? "a"}-${index}`} style={{ ...rowItem, cursor: "pointer" }} onClick={() => openActivityDetail(activity)}>
                  <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#6C8FFF", flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{activity.activity_name ?? "Activity"}</p>
                    <p style={{ margin: "2px 0 0", fontSize: 10, color: sub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{activity.project_name || "Unassigned Project"}</p>
                    {activity.description && (
                      <p style={{ margin: "2px 0 0", fontSize: 9, color: sub, opacity: 0.8, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{activity.description}</p>
                    )}
                  </div>
                  <span style={{ fontSize: 9, color: sub, flexShrink: 0 }}>{formatActivityDate(activity.created_at)}</span>
                </div>
              ))}
            </>
          ) : (
            <MobileEmptyState message="No recent activity yet" innerCard={innerCard} />
          )}
        </MobileSectionShell>
      );
    }

    function renderAssignedProjects() {
      if (!sections.projects) return null;
      return (
        <MobileSectionShell>
          <MobileSectionHeader title="Assigned Projects" meta={`${projectStats.total} total`} metaStyle={{ fontSize: 10, color: "#A78BFA", fontWeight: 700 }} sectionTitle={sectionTitle} />
          {Object.entries(projectStats.byStage).length > 0 && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 2 }}>
              {Object.entries(projectStats.byStage).slice(0, 6).map(([stage, count], i) => {
                const pct = projectStats.total ? Math.round((count / projectStats.total) * 100) : 0;
                return (
                  <div key={stage} style={{ ...innerCard, padding: "8px 10px" }}>
                    <p style={{ margin: "0 0 4px", fontSize: 9, color: sub, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{stage}</p>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4, marginBottom: 5 }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: STAGE_COLORS[i % STAGE_COLORS.length] }}>{count}</span>
                      <span style={{ fontSize: 9, color: sub }}>{pct}%</span>
                    </div>
                    <div style={{ height: 3, borderRadius: 4, overflow: "hidden", background: isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.06)" }}>
                      <div style={{ height: "100%", width: `${pct}%`, background: STAGE_COLORS[i % STAGE_COLORS.length], borderRadius: 4 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {projects.slice(0, 6).map((p, i) => (
            <div key={i} style={{ ...rowItem, cursor: "pointer", width: "100%", overflow: "hidden" }} onClick={() => openProjectDetail(p)}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: STAGE_COLORS[i % STAGE_COLORS.length], flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name ?? p.project_name ?? "Project"}</p>
              </div>
              <span style={{ fontSize: 9, padding: "3px 7px", borderRadius: 6, flexShrink: 1, fontWeight: 600, color: sub, background: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)", maxWidth: 90, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {p.stage_name ?? p.current_stage ?? "—"}
              </span>
            </div>
          ))}
          {projects.length === 0 && <MobileEmptyState message="No projects assigned" innerCard={innerCard} />}
        </MobileSectionShell>
      );
    }

    function renderRecentTasks() {
      if (!sections.tasks) return null;
      return (
        <MobileSectionShell>
          <MobileSectionHeader title="Recent Tasks" meta={`${taskStats.overdue} overdue`} metaStyle={{ fontSize: 10, color: "#F97316", fontWeight: 700 }} sectionTitle={sectionTitle} />
          {mobileRecentTasks.slice(0, 8).map((task) => (
            <div key={task.id} style={{ ...rowItem, cursor: "pointer", flexDirection: "column", alignItems: "flex-start", gap: 4, width: "100%", overflow: "hidden" }} onClick={() => navigate(task.targetPath)}>
              <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", width: "100%" }}>{task.name}</p>
              <p style={{ margin: 0, fontSize: 10, color: sub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", width: "100%" }}>{task.desc}</p>
            </div>
          ))}
          {mobileRecentTasks.length === 0 && <MobileEmptyState message="No tasks yet" innerCard={innerCard} />}
        </MobileSectionShell>
      );
    }

    function renderRecentTickets() {
      if (!sections.tickets) return null;
      return (
        <MobileSectionShell>
          <MobileSectionHeader title="Recent Tickets" meta={`${ticketStats.open} open`} metaStyle={{ fontSize: 10, color: "#F97316", fontWeight: 700 }} sectionTitle={sectionTitle} />
          {mobileTicketUpdates.slice(0, 8).map((ticket) => (
            <div key={ticket.id} style={{ ...rowItem, cursor: "pointer", width: "100%", overflow: "hidden" }} onClick={() => openTicketDetail(ticket.raw)}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: ticket.dot, flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{ticket.title}</p>
                <p style={{ margin: "2px 0 0", fontSize: 10, color: sub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{ticket.desc}</p>
              </div>
              <span style={{ fontSize: 9, fontWeight: 700, padding: "3px 7px", borderRadius: 6, flexShrink: 1, maxWidth: 72, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: getPriorityColor(ticket.priority), background: `${getPriorityColor(ticket.priority)}15` }}>
                {ticket.priority}
              </span>
            </div>
          ))}
          {mobileTicketUpdates.length === 0 && <MobileEmptyState message="No tickets yet" innerCard={innerCard} />}
        </MobileSectionShell>
      );
    }

    function renderTestingDevices() {
      if (!hasTestingDevicesCard || !testingDevicesData) return null;

      return (
        <MobileSectionShell>
          <MobileSectionHeader title="Testing" meta={`${testingDevicesData.total ?? 0} total`} metaStyle={{ fontSize: 10, color: "#0EA5E9", fontWeight: 700 }} sectionTitle={sectionTitle} />

          {(testingDevicesData.byStatus ?? []).map((statusGroup, index) => (
            <div
              key={`${statusGroup.status ?? "unknown"}-${index}`}
              style={{ ...innerCard, padding: "10px 12px" }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, marginBottom: 8 }}>
                <div style={{ minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {formatLabel(statusGroup.status ?? "Unknown")}
                  </p>
                  <p style={{ margin: "2px 0 0", fontSize: 10, color: sub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {statusGroup.tested_by?.[0]?.tested_by_name ?? "Unassigned tester"}
                  </p>
                </div>
                <span style={{ fontSize: 9, fontWeight: 700, padding: "3px 7px", borderRadius: 6, color: "#0EA5E9", background: "rgba(14,165,233,0.12)", flexShrink: 0 }}>
                  {statusGroup.total ?? 0}
                </span>
              </div>

              <div style={{ display: "grid", gap: 6 }}>
                {(statusGroup.tested_by ?? []).slice(0, 2).flatMap((tester) => tester.devices ?? []).slice(0, 3).map((device, deviceIndex) => (
                  <div key={`${statusGroup.status ?? "status"}-${device.device ?? "device"}-${deviceIndex}`} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                    <span style={{ minWidth: 0, fontSize: 10, color: sub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {device.device ?? "Unnamed device"}
                    </span>
                    <span style={{ fontSize: 10, fontWeight: 700, color: text, flexShrink: 0 }}>
                      {device.total ?? 0}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
          {(testingDevicesData.byProject ?? []).length > 0 ? (
            <div style={{ ...innerCard, padding: "10px 12px" }}>
              <p style={{ margin: "0 0 8px", fontSize: 11, fontWeight: 700, color: text }}>Projects</p>
              <div style={{ display: "grid", gap: 6 }}>
                {(testingDevicesData.byProject ?? []).slice(0, 4).map((project, index) => (
                  <div key={project.project_id ?? `${project.project_name ?? "project"}-${index}`} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                    <span style={{ minWidth: 0, fontSize: 10, color: sub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {project.project_name ?? "Unnamed project"}
                    </span>
                    <span style={{ fontSize: 10, fontWeight: 700, color: text, flexShrink: 0 }}>
                      {project.total ?? 0}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {(testingDevicesData.byStatus?.length ?? 0) === 0 && (testingDevicesData.byProject?.length ?? 0) === 0 ? (
            <MobileEmptyState message="No testing device details available" innerCard={innerCard} />
          ) : null}
        </MobileSectionShell>
      );
    }

    const dashboardSectionConfigs: DashboardSectionConfig[] = [
      { id: "contacts", short: "Contacts", visible: hasContactPermission, renderMobile: renderContacts },
      { id: "tasksOverview", short: "Tasks Overview", visible: true, renderMobile: renderTasksOverview },
      { id: "tasksPriority", short: "Task Priority", visible: primaryDepartmentSection === "tasksPriority", renderMobile: renderTasksPriority },
      { id: "salesTargets", short: "Sales Targets", visible: primaryDepartmentSection === "salesTargets", renderMobile: renderSalesTargets },
      { id: "currentActivity", short: "Activity", visible: sections.activities !== false, renderMobile: renderCurrentActivity },
      { id: "assignedProjects", short: "Projects", visible: sections.projects, renderMobile: renderAssignedProjects, renderDesktop: renderDesktopAssignedProjectsSection },
      { id: "recentTasks", short: "Tasks", visible: sections.tasks, renderMobile: renderRecentTasks, renderDesktop: renderDesktopRecentTasksSection },
      { id: "recentTickets", short: "Tickets", visible: sections.tickets, renderMobile: renderRecentTickets, renderDesktop: renderDesktopRecentTicketsSection },
      { id: "orders", short: "Order Dispatch", visible: primaryDepartmentSection === "orders", renderMobile: () => renderOrdersCard({ width: 347, maxWidth: "100%", margin: "0 auto" }), renderDesktop: renderDesktopOrdersSection },
      { id: "commissioningInvoices", short: "Commissioning", visible: hasCommissioningInvoicesCard, renderMobile: renderCommissioningInvoicesMobile, renderDesktop: renderDesktopCommissioningOrdersSection },
      { id: "testingDevices", short: "Testing", visible: hasTestingDevicesCard, renderMobile: renderTestingDevices, renderDesktop: renderDesktopTestingDevicesSection },
    ];

    const mobileTabs = dashboardSectionConfigs.filter((section) => section.visible !== false);
    const activeMobileSection = mobileTabs.find((section) => section.id === activeMobileTab) ?? mobileTabs[0];
    const resolvedActiveMobileTab = activeMobileSection?.id ?? activeMobileTab;

    return (
      // ── ROOT: full-viewport column, no body overflow ──────────────────────
      <div
        style={{
          minHeight: "100dvh",
          overflow: "visible",
          background: mobilePageBg,
          color: text,
          fontFamily: "'DM Sans','Segoe UI',sans-serif",
          display: "flex",
          flexDirection: "column",
          width: "100%",
          boxSizing: "border-box",
        }}
      >
        <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        .dashboard-scrollbar::-webkit-scrollbar { display: none; }
        .dashboard-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

        {/* ── MOBILE HEADER ── */}
        <div
          style={{
            // flexShrink: 0,
            // position: "sticky",
            // top: 0,
            // zIndex: 20,
            background: mobilePageBg,
            padding: "7px 10px 4px",
            display: "grid",
            gap: 4,
          }}
        >

          {/* KPI STRIP — horizontally scrollable */}
          <div
            className="dashboard-scrollbar"
            style={{ overflowX: "auto", overflowY: "hidden", paddingBottom: 2 }}
          >
            <div style={{ display: "flex", gap: 4, minWidth: "max-content" }}>
              {mobileKpiCards.slice(0, 4).map((item) => (
                <button
                  key={item.label}
                  onClick={() => navigate(item.path)}
                  style={{
                    ...card,
                    width: 158,
                    minHeight: 70,
                    padding: "8px 10px",
                    cursor: "pointer",
                    textAlign: "left",
                    borderRadius: 12,
                    flexShrink: 0,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "stretch", justifyContent: "space-between", gap: 6 }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <p style={{ margin: "0 0 3px", fontSize: 8, fontWeight: 700, color: sub, textTransform: "uppercase", letterSpacing: 0.65 }}>{item.label}</p>
                      <p style={{ margin: 0, fontSize: 20, fontWeight: 700, color: text, lineHeight: 1 }}>{item.value}</p>
                    </div>
                    <div style={{ minWidth: 0, flex: 1, textAlign: "right", display: "flex", flexDirection: "column", justifyContent: "center", gap: 3 }}>
                      <span style={{ fontSize: 8, color: item.color, fontWeight: 700, lineHeight: 1.2 }}>{item.rightPrimary}</span>
                      <span style={{ fontSize: 8, color: sub, fontWeight: 600, lineHeight: 1.2 }}>{item.rightSecondary}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
          {/* TAB STRIP — horizontally scrollable */}
          <div
            className="dashboard-scrollbar"
            style={{ overflowX: "auto", overflowY: "hidden", paddingBottom: 2 }}
          >
            <div style={{ display: "flex", gap: 4, minWidth: "max-content" }}>
              {mobileTabs.map((tab) => {
                const active = resolvedActiveMobileTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveMobileTab(tab.id)}
                    style={{
                      border: `1px solid ${active ? mobileAccent : cardBorder}`,
                      background: active ? mobileAccentSoft : mobileCardBg,
                      color: active ? mobileAccent : text,
                      borderRadius: 10,
                      padding: "7px 11px",
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                      flexShrink: 0,
                      minHeight: 34,
                      fontSize: 10,
                      fontWeight: 700,
                      boxShadow: active ? "0 4px 14px rgba(234,88,12,0.14)" : "none",
                    }}
                  >
                    {tab.short}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── SECTION BODY ── */}
        <div style={{ flex: "0 0 auto", minHeight: "auto", maxHeight: "none", overflow: "visible", padding: "0 10px 6px" }}>
          {/* Outer card flows with page scroll */}
          <div
            style={{
              background: mobileCardBg,
              boxShadow: cardShadow,
              borderRadius: "1rem",
              height: "auto",
              overflow: "visible",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* Inner content participates in page scroll */}
            <div
              className="dashboard-scrollbar"
              style={{
                flex: "0 0 auto",
                minHeight: "auto",
                overflowY: "visible",
                overflowX: "visible",
                padding: "10px 12px",
              }}
            >
              {activeMobileSection?.renderMobile() ?? null}
            </div>
          </div>
        </div>

        {/* ── CONTACT STATUS MODAL ── */}
        {contactStatusModal && (
          <div style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.45)", padding: "16px" }}>
            <div style={{ position: "absolute", inset: 0 }} onClick={closeContactStatusModal} />
            <div style={{ position: "relative", zIndex: 10, width: "100%", maxWidth: 480, background: isDark ? "#171717" : cardBg, border: `1px solid ${cardBorder}`, borderRadius: 16, padding: 16, boxShadow: "0 8px 32px rgba(0,0,0,0.28)", color: text }}>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, borderBottom: `1px solid ${cardBorder}`, paddingBottom: 12, marginBottom: 16 }}>
                <div>
                  <p style={{ margin: 0, fontSize: 9, fontWeight: 700, color: sub, textTransform: "uppercase", letterSpacing: "0.18em" }}>{activeContactBucketLabel}</p>
                  <h2 style={{ margin: "4px 0 0", fontSize: 16, fontWeight: 700, color: text }}>{activeContactStatusLabel} Contacts</h2>
                  <p style={{ margin: "4px 0 0", fontSize: 11, color: sub }}>Tap a contact to open its detail page.</p>
                </div>
                <button type="button" onClick={closeContactStatusModal} style={{ width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", border: `1px solid ${cardBorder}`, borderRadius: "50%", background: isDark ? "rgba(255,255,255,0.04)" : "rgba(15,23,42,0.04)", color: text, cursor: "pointer", flexShrink: 0 }}>
                  <X size={16} />
                </button>
              </div>
              <div style={{ maxHeight: "55vh", overflowY: "auto" }}>
                {isLoadingFilteredContacts ? (
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 120, gap: 8, color: sub }}>
                    <Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} />
                    <span style={{ fontSize: 13 }}>Loading contacts...</span>
                  </div>
                ) : filteredContactItems.length > 0 ? (
                  <div style={{ display: "grid", gap: 10 }}>
                    {filteredContactItems.map((contact) => {
                      const contactName = contact.name?.trim() || [contact.first_name, contact.last_name].filter(Boolean).join(" ").trim() || contact.company_name?.trim() || "Contact";
                      return (
                        <button key={contact.id} type="button" onClick={() => openContactDetail(contact)} style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10, borderRadius: 10, border: `1px solid ${cardBorder}`, padding: "10px 12px", textAlign: "left", background: isDark ? "rgba(255,255,255,0.03)" : "rgba(15,23,42,0.03)", cursor: "pointer", width: "100%" }}>
                          <div style={{ minWidth: 0 }}>
                            <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{contactName}</p>
                            <p style={{ margin: "2px 0 0", fontSize: 11, color: sub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{contact.company_name?.trim() || contact.designation?.trim() || contact.emails?.[0] || "No secondary info"}</p>
                          </div>
                          <span style={{ fontSize: 9, fontWeight: 700, padding: "3px 8px", borderRadius: 999, color: "#0EA5E9", background: "rgba(14,165,233,0.12)", flexShrink: 0 }}>Open</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 120, gap: 6, color: sub }}>
                    <span style={{ fontSize: 24, opacity: 0.3 }}>👥</span>
                    <span style={{ fontSize: 12 }}>No contacts found for this status.</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ─────────────────────────────────────────────
  // DESKTOP VIEW (unchanged except bottom row)
  // ─────────────────────────────────────────────
  return (
    <div
      className="p-2"
      style={{
        // height: "100vh",
        // overflow: "hidden",
        color: text,
        fontFamily: "'DM Sans','Segoe UI',sans-serif",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <style>{`
        .dashboard-scrollbar::-webkit-scrollbar { display: none; }
        .dashboard-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      <div className="flex shrink-0 flex-col">
        {/* ── GREETING ── */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: text }}>Hey, {displayName} 👋</h1>
            <p className="text-sm mt-0.5" style={{ color: sub }}>Here's your personal workspace overview.</p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: sub }}>Today</p>
            <p className="text-sm font-semibold" style={{ color: text }}>{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</p>
          </div>
        </div>

        {/* ── KPI STRIP ── */}
        <div className={`mb-5 grid gap-3.5 ${isBelowNine ? "grid-cols-1" : isBelowThirteen ? "grid-cols-2" : desktopKpiCols}`}>
          {sections.tasks && (
            <div className="min-w-0 rounded-2xl p-4 flex items-center gap-4 cursor-pointer" style={cs} onClick={() => navigate("/tasks")}>
              <svg width="64" height="64" viewBox="0 0 80 80" style={{ flexShrink: 0 }}>
                <circle cx="40" cy="40" r={ringR} fill="none" stroke={isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.07)"} strokeWidth="7" />
                <circle cx="40" cy="40" r={ringR} fill="none" stroke="#10B981" strokeWidth="7"
                  strokeDasharray={`${ringDash} ${ringCirc - ringDash}`} strokeLinecap="round"
                  style={{ transform: "rotate(-90deg)", transformOrigin: "50% 50%", transition: "stroke-dasharray 0.6s ease" }} />
                <text x="40" y="36" textAnchor="middle" fontSize="14" fontWeight="700" fill="#10B981">{completionPct}%</text>
                <text x="40" y="50" textAnchor="middle" fontSize="8" fill={labelC}>done</text>
              </svg>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: sub }}>Completion</p>
                <p className="break-words text-[18px] font-bold leading-tight sm:text-[20px] lg:text-[22px]" style={{ color: "#10B981" }}>{taskStats.completed}/{taskStats.total}</p>
                <p className="text-[11px]" style={{ color: sub }}>tasks done</p>
              </div>
            </div>
          )}

          {summaryCards.map((s, i) => (
            <div key={i} className="min-w-0 rounded-2xl p-4 flex items-center gap-3 cursor-pointer" style={cs} onClick={() => navigate(s.path)}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${s.color}18` }}>
                <s.Icon size={18} color={s.color} strokeWidth={2} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: sub }}>{s.label}</p>
                <p className="break-words text-[18px] font-bold leading-tight sm:text-[20px] lg:text-[24px]" style={{ color: s.color }}>{s.value}</p>
                <p className="break-words text-[11px] leading-snug" style={{ color: sub }}>{s.sub2}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {isBelowThirteen && (
        <div className="mb-3.5 pr-1">
          {renderDesktopContactsSection()}
        </div>
      )}

      <div
        className="dashboard-scrollbar grid gap-3.5 pr-1"
        style={{
          minHeight: 0,
          gridTemplateColumns: isBelowNine
            ? "1fr"
            : isBelowThirteen
              ? "minmax(0,1fr) minmax(0,1fr)"
              : "minmax(260px,300px) minmax(0,1fr) minmax(260px,300px)",
        }}
      >
        <div className="min-w-0 flex flex-col gap-3.5">
          {sections.activities !== false ? renderDesktopCurrentActivitySection() : null}
          {sections.projects ? renderDesktopAssignedProjectsSection() : null}
        </div>

        <div className="min-w-0 flex flex-col gap-3.5">
          {!isBelowThirteen && (
            hasTestingDevicesCard ? (
              <div className="grid gap-3.5" style={{ gridTemplateColumns: "minmax(0,2fr) minmax(0,1.5fr)" }}>
                {renderDesktopContactsSection()}
                {renderDesktopTestingDevicesSection()}
              </div>
            ) : renderDesktopContactsSection()
          )}
          <div
            className="grid gap-3.5"
            style={isBelowThirteen ? undefined : { gridTemplateColumns: "minmax(0,1.5fr) minmax(0,2fr)" }}
          >
            {renderDesktopTaskOverviewSection()}
            {renderDesktopPrimaryDepartmentSection()}
          </div>
        </div>

        <div className="min-w-0 flex flex-col gap-3.5" style={!isBelowNine && isBelowThirteen ? { gridColumn: "1 / -1" } : undefined}>
          {sections.tasks ? renderDesktopRecentTasksSection() : null}
          {hasCommissioningInvoicesCard
            ? renderDesktopCommissioningOrdersSection()
            : sections.tickets ? renderDesktopRecentTicketsSection() : null
          }
        </div>
      </div>

      {/* ── CONTACT STATUS MODAL ── */}
      {contactStatusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4 py-6">
          <div className="absolute inset-0" aria-hidden onClick={closeContactStatusModal} />
          <div className="relative z-10 w-full max-w-2xl rounded-2xl border p-4 shadow-2xl"
            style={{ background: isDark ? "#171717" : cardBg, borderColor: cardBorder, color: text }}>
            <div className="flex items-start justify-between gap-4 border-b pb-3" style={{ borderColor: cardBorder }}>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: sub }}>{activeContactBucketLabel}</p>
                <h2 className="mt-1 text-lg font-bold">{activeContactStatusLabel} Contacts</h2>
                <p className="mt-1 text-[12px]" style={{ color: sub }}>Click a contact to open its detail page.</p>
              </div>
              <button type="button" onClick={closeContactStatusModal}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border"
                style={{ borderColor: cardBorder, background: isDark ? "rgba(255,255,255,0.04)" : "rgba(15,23,42,0.04)", color: text }}
                aria-label="Close contact status modal">
                <X size={18} />
              </button>
            </div>
            <div className="dashboard-scrollbar mt-4 max-h-[58vh] overflow-y-auto pr-1">
              {isLoadingFilteredContacts ? (
                <div className="flex min-h-[180px] items-center justify-center gap-3" style={{ color: sub }}>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm">Loading contacts...</span>
                </div>
              ) : filteredContactItems.length > 0 ? (
                <div className="grid gap-3">
                  {filteredContactItems.map((contact) => {
                    const contactName =
                      contact.name?.trim() ||
                      [contact.first_name, contact.last_name].filter(Boolean).join(" ").trim() ||
                      contact.company_name?.trim() ||
                      "Contact";
                    return (
                      <button key={contact.id} type="button" onClick={() => openContactDetail(contact)}
                        className="flex items-start justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-all hover:opacity-90"
                        style={{ borderColor: cardBorder, background: isDark ? "rgba(255,255,255,0.03)" : "rgba(15,23,42,0.03)" }}>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-bold" style={{ color: text }}>{contactName}</p>
                          <p className="mt-1 truncate text-[11px]" style={{ color: sub }}>{contact.company_name?.trim() || contact.designation?.trim() || contact.emails?.[0] || "No secondary info"}</p>
                          <p className="mt-1 truncate text-[10px]" style={{ color: sub }}>{(contact.phone_numbers ?? []).join(", ") || "No phone number"}</p>
                        </div>
                        <span className="rounded-full px-2 py-1 text-[9px] font-semibold uppercase tracking-wide" style={{ color: "#0EA5E9", background: "rgba(14,165,233,0.12)" }}>Open</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex min-h-[180px] flex-col items-center justify-center gap-2" style={{ color: sub }}>
                  <span className="text-3xl opacity-30">👥</span>
                  <span className="text-sm">No contacts found for this status.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
