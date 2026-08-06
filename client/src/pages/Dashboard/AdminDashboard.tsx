/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useEffect, useMemo, useRef } from "react";
import { useQueries } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useMediaQuery } from "usehooks-ts";
import { useAppSelector } from "@/store/hooks";
import { api } from "@/services/api";
import { contactEndpoints, dashboardEndpoints } from "@/services/endpoints";
import type { SalesTargetSummary } from "@/services/operations/report/api";
import { AdminDashboardSkeleton } from "@/components/core/Skeleton/DashboardSkeleton";
import { useTheme } from "./useTheme";
import { Sparkline } from "./charts/Sparkline";
import { MiniPie } from "./charts/MiniPie";
import { RevenueChart } from "./charts/RevenueChart";
import { TasksVariablePieChart } from "./charts/TasksVariablePieChart";
import { KPI_VISUALS, PROJECT_COLORS, ORDER_COLORS, INVOICE_COLORS } from "./constants";
import type { CSSProperties } from "react";

// ── helpers ────────────────────────────────────────────────────────────────
function formatCurrency(value: any) {
  const num = Number(value ?? 0);
  if (num >= 10_000_000) return `₹${(num / 10_000_000).toFixed(2)}Cr`;
  if (num >= 100_000) return `₹${(num / 100_000).toFixed(1)}L`;
  if (num >= 1_000) return `₹${(num / 1_000).toFixed(1)}K`;
  return `₹${num.toLocaleString("en-IN")}`;
}

function formatTargetDateRange(start: any, end: any) {
  const fmt = (d: any) =>
    d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "2-digit" }) : "—";
  return `${fmt(start)} – ${fmt(end)}`;
}

function formatLabel(val: any, fallback = "") {
  return val ? String(val).replace(/_/g, " ") : fallback;
}

function startCase(value: string) {
  return String(value ?? "").replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatDashboardDate(value: any) {
  return value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "";
}

function getCommissioningInvoiceStatusLabel(status: any) {
  return String(status ?? "").toLowerCase() === "paid" ? "paid" : "unpaid";
}

function getCommissioningInvoicePercent(invoice: any, orderTotal: number) {
  const explicitPercent = Number(invoice?.advance_percent ?? NaN);
  if (Number.isFinite(explicitPercent) && explicitPercent > 0) return Math.round(explicitPercent);
  const milestoneAmount = Number(invoice?.advance_amount ?? invoice?.paid_amount ?? 0);
  return orderTotal > 0 ? Math.round((milestoneAmount / orderTotal) * 100) : 0;
}

function getSalesTargetSubtitle(target: any) {
  if (target?.period_type === "week" && target?.week_number != null) {
    return `Week ${target.week_number} · ${target.report_year ?? ""}`.trim();
  }
  if (target?.period_type === "month" && target?.month_name) {
    return `${target.month_name} · ${target.report_year ?? ""}`.trim();
  }
  if (target?.period_type === "quarter" && target?.quarter_number != null) {
    return `Q${target.quarter_number} · ${target.report_year ?? ""}`.trim();
  }
  return [formatLabel(target?.period_type, "Target"), target?.report_year].filter(Boolean).join(" · ");
}

function getSalesStatusStyles(status: any): React.CSSProperties {
  const s = String(status ?? "").toLowerCase();
  if (s === "achieved") return { color: "#10B981", background: "rgba(16,185,129,0.12)" };
  if (s === "in_progress" || s === "active") return { color: "#0EA5E9", background: "rgba(14,165,233,0.12)" };
  if (s === "overdue") return { color: "#EF4444", background: "rgba(239,68,68,0.12)" };
  return { color: "#A78BFA", background: "rgba(167,139,250,0.12)" };
}

const STATUS_DOT: Record<string, string> = {
  open: "#EF4444",
  in_progress: "#F97316",
  on_hold: "#6C8FFF",
  resolved: "#10B981",
  closed: "#A78BFA",
};

type MobileSectionId =
  | "revenue"
  | "contacts"
  | "tasksOverview"
  | "recentActivity"
  | "recentOrders"
  | "projectsByStage"
  | "recentTasks"
  | "ticketUpdates"
  | "busiestProjects"
  | "commissioningOrders";

type LeadStatusKey = "new" | "follow_up" | "negotiation" | "technical_offer" | "hold" | "tellicalling" | "cancelled" | "converted";
type FollowUpDueTabKey = "dueToday" | "overdue" | "upcoming";
type LeadPanelTabKey = "recentFollowUps" | "followUpsDue" | "leads";

const LEAD_STATUS_ORDER: LeadStatusKey[] = ["new", "follow_up", "negotiation", "technical_offer", "hold", "tellicalling", "cancelled", "converted"];
const LEAD_STATUS_COLORS: Record<LeadStatusKey, string> = {
  new: "#2563EB",
  follow_up: "#F97316",
  negotiation: "#7C3AED",
  technical_offer: "#4F46E5",
  hold: "#EA580C",
  tellicalling: "#0891B2",
  cancelled: "#6B7280",
  converted: "#16A34A",
};

// ──────────────────────────────────────────────────────────────────────────

export function AdminDashboard() {
  const { isDark, accent, accentSoft, text, sub, cardBg, cardBorder, cardShadow, pageBg } = useTheme();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeLeadPanelTab, setActiveLeadPanelTab] = useState<LeadPanelTabKey>("recentFollowUps");
  const [activeFollowUpDueTab, setActiveFollowUpDueTab] = useState<FollowUpDueTabKey>("dueToday");
  const [activeLeadStatusTab, setActiveLeadStatusTab] = useState<LeadStatusKey>("new");
  const navigate = useNavigate();
  const currentUserRole = useAppSelector((state) => state.auth.user?.role ?? null);

  const isMobile = useMediaQuery("(max-width: 639px)");
  const isSmallTablet = useMediaQuery("(max-width: 920px)");
  const isBottomCardsCompact = useMediaQuery("(max-width: 1490px)");
  const isCompactDesktop = useMediaQuery("(max-width: 1535px)");

  useEffect(() => {
    api.get(dashboardEndpoints.GET_DASHBOARD)
      .then((r) => setData(r.data.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  const dashboardCardBg = isDark ? "#171717" : (cardBg || "#FFFFFF");

  const cardStyle: React.CSSProperties = {
    background: dashboardCardBg,
    border: `1px solid ${cardBorder}`,
    boxShadow: cardShadow,
    borderRadius: "1rem",
  };

  const resolveActivityId = (activity: any) => activity?.activity_id ?? activity?.id ?? activity?._id;
  const resolveTicketId = (ticket: any) => ticket?.id ?? ticket?.ticket_id ?? ticket?._id;

  const openTicketDetail = (ticket: any) => {
    const ticketId = resolveTicketId(ticket);
    if (ticketId) { navigate(`/tickets/${encodeURIComponent(ticketId)}`); return; }
    navigate("/tickets");
  };

  const openSalesTargetDetail = () => {
    navigate("/sales-targets/?tab=my");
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

  const trendsReports = data?.trends?.reports;
  const personalSalesTargets: any[] = useMemo(
    () => (
      Array.isArray(data?.summary?.personalSalesTargets)
        ? data.summary.personalSalesTargets
        : Array.isArray(data?.personalSalesTargets)
          ? data.personalSalesTargets
          : []
    ),
    [data],
  );
  const showPersonalSalesTargets = currentUserRole === "admin";
  const commissioningUnpaidInvoiceCount = useMemo(
    () => (data?.summary?.commissioningOrders ?? []).reduce(
      (sum: number, order: any) => sum + Number(order?.unpaid_invoice_count ?? 0),
      0,
    ),
    [data],
  );

  const effectivePersonalSalesTargets = useMemo(() => {
    const summaries = personalSalesTargets as SalesTargetSummary[];
    const hasCoveringParent = (target: SalesTargetSummary) => {
      if (target.parent_id) return true;
      const periodType = String(target.period_type ?? "").toLowerCase();
      const expectedParent =
        periodType === "quarter" ? "year"
          : periodType === "month" ? "quarter"
            : periodType === "week" ? "month"
              : null;
      if (!expectedParent) return false;
      return summaries.some((parent) => {
        if (String(parent.period_type ?? "").toLowerCase() !== expectedParent) return false;
        if (String(parent.assigned_to_user_id ?? "") !== String(target.assigned_to_user_id ?? "")) return false;
        if (String(parent.report_year ?? "") !== String(target.report_year ?? "")) return false;
        if (!parent.start_date || !parent.end_date || !target.start_date || !target.end_date) return false;
        if (target.start_date < parent.start_date || target.end_date > parent.end_date) return false;
        if (
          periodType === "month" &&
          target.quarter_number != null &&
          Number(parent.quarter_number ?? 0) !== Number(target.quarter_number)
        ) return false;
        return true;
      });
    };
    return summaries.filter((item) => !hasCoveringParent(item));
  }, [personalSalesTargets]);

  // ── Shared derived data (used by both desktop + mobile) ──────────────────
  const summary = data?.summary ?? {};
  const pipeline = data?.pipeline ?? {};
  const inv = summary?.invoices ?? {};
  const ord = summary?.orders ?? {};
  const avgTaskHrs = summary?.tasks?.averageCompletionTime
    ? Math.round(summary.tasks.averageCompletionTime / 3600)
    : 0;

  const ticketUpdates = (data?.recentTickets ?? []).slice(0, 6).map((ticket: any) => ({
    id: String(resolveTicketId(ticket) ?? ""),
    title: String(ticket?.title ?? ticket?.subject ?? "Ticket"),
    desc: [String(ticket?.status ?? "open").replace(/_/g, " "), ticket?.department ? String(ticket.department) : ""].filter(Boolean).join(" · "),
    dot: STATUS_DOT[String(ticket?.status ?? "open")] ?? "#6C8FFF",
    priority: String(ticket?.priority ?? "medium"),
    raw: ticket,
  }));

  const PCOLS = PROJECT_COLORS;
  const upcoming = (data?.busiestProjects ?? []).map((p: any, i: number) => ({
    id: p.id ?? p.project_id ?? p._id,
    title: p.project_name,
    desc: p.stage_name,
    activityCount: Number(p.activity_count ?? 0),
    color: PCOLS[i % PCOLS.length],
  }));

  const recentActivities = (data?.recentActivity ?? []).map((a: any) => {
    const createdLabel = a.created_at
      ? new Date(a.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
      : "—";
    const activityLabel = a.activity_name || a.project_name || "Activity";
    const projectLabel = a.project_name && a.project_name !== activityLabel ? a.project_name : "";
    const activityId = resolveActivityId(a) ? String(resolveActivityId(a)) : "";
    const projectId = a.project_id ? String(a.project_id) : "";
    const targetPath = projectId && activityId
      ? `/projects/${encodeURIComponent(projectId)}/activity/${encodeURIComponent(activityId)}`
      : projectId ? `/projects/${encodeURIComponent(projectId)}` : "/projects";
    return { activityId, projectId, targetPath, name: activityLabel, projectName: projectLabel, desc: createdLabel, description: a.description, avatar: activityLabel.replace(/\s/g, "").slice(0, 2).toUpperCase() || "AC", raw: a };
  });

  const recentTasks = (data?.recentTasks ?? []).map((task: any) => {
    const dueLabel = task.due_date
      ? new Date(task.due_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
      : "—";
    const taskLabel = task.title || task.name || "Task";
    const statusLabel = (task.status ?? "unknown").replace(/_/g, " ");
    const priorityLabel = task.priority ? `${task.priority} priority` : "no priority";
    const taskId = task.id ? String(task.id) : "";
    return { taskId, targetPath: taskId ? `/tasks/${encodeURIComponent(taskId)}` : "/tasks", name: taskLabel, desc: `${statusLabel} · ${priorityLabel} · Due ${dueLabel}`, avatar: taskLabel.replace(/\s/g, "").slice(0, 2).toUpperCase() || "TS" };
  });

  const recentOrders = (data?.recentOrders ?? []).map((order: any) => {
    const createdLabel = order.created_at
      ? new Date(order.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
      : "—";
    const orderLabel = order.po_number || order.so_code || order.order_number || order.name || "Order";
    const statusLabel = (order.status ?? "unknown").replace(/_/g, " ");
    const amountLabel = order.total_amount != null ? `₹${Number(order.total_amount).toLocaleString("en-IN")}` : "";
    const orderId = order.id ? String(order.id) : "";
    return { orderId, targetPath: orderId ? `/order/${encodeURIComponent(orderId)}` : "/order", name: orderLabel, desc: [statusLabel, amountLabel, createdLabel !== "—" ? createdLabel : ""].filter(Boolean).join(" · "), avatar: orderLabel.replace(/\s/g, "").slice(0, 2).toUpperCase() || "OR", raw: order };
  });

  const invByStatus = pipeline?.invoices?.byStatus ?? {};
  const ordersByProject: any[] = pipeline?.orders?.byProject ?? [];
  const scopedLeadBuckets = summary?.leads?.mylead ?? {};
  const allLeadBuckets = summary?.leads?.all ?? {};
  const sourceLeadBuckets = Object.keys(scopedLeadBuckets).length > 0 ? scopedLeadBuckets : allLeadBuckets;
  const leadStats = {
    items: [
      ...LEAD_STATUS_ORDER,
      ...Object.keys(sourceLeadBuckets).filter((key) => !LEAD_STATUS_ORDER.includes(key as LeadStatusKey)),
    ].map((status) => {
      const bucket = sourceLeadBuckets?.[status] ?? {};
      const leadsArr: Array<{ id: string; contact_name?: string | null; company_name?: string | null }> =
        Array.isArray(bucket.leads) ? bucket.leads : [];
      return {
        status,
        label: startCase(status),
        total: Number(bucket.total ?? 0),
        previewLeadIds: Array.isArray(bucket.lead_ids)
          ? bucket.lead_ids.filter((id: unknown): id is string => Boolean(id))
          : leadsArr.map((l) => l.id).filter(Boolean),
        leads: leadsArr,
      };
    }),
  };
  const myLeadStats = {
    total: leadStats.items.reduce((sum, item) => sum + item.total, 0),
    items: leadStats.items,
  };
  const followUpsDueStats = {
    visibility: summary?.followUpsDue?.visibility ?? "self",
    items: [
      {
        key: "dueToday" as const,
        label: "Due Today",
        total: Number(summary?.followUpsDue?.dueToday?.total ?? 0),
        ids: Array.isArray(summary?.followUpsDue?.dueToday?.follow_up_ids)
          ? summary.followUpsDue.dueToday.follow_up_ids
          : Array.isArray(summary?.followUpsDue?.dueToday?.follow_ups)
            ? summary.followUpsDue.dueToday.follow_ups.map((followUp: any) => String(followUp?.id ?? "")).filter(Boolean)
            : [],
        records: Array.isArray(summary?.followUpsDue?.dueToday?.follow_ups) ? summary.followUpsDue.dueToday.follow_ups : [],
        color: "#F97316",
      },
      {
        key: "overdue" as const,
        label: "Overdue",
        total: Number(summary?.followUpsDue?.overdue?.total ?? 0),
        ids: Array.isArray(summary?.followUpsDue?.overdue?.follow_up_ids)
          ? summary.followUpsDue.overdue.follow_up_ids
          : Array.isArray(summary?.followUpsDue?.overdue?.follow_ups)
            ? summary.followUpsDue.overdue.follow_ups.map((followUp: any) => String(followUp?.id ?? "")).filter(Boolean)
            : [],
        records: Array.isArray(summary?.followUpsDue?.overdue?.follow_ups) ? summary.followUpsDue.overdue.follow_ups : [],
        color: "#EF4444",
      },
      {
        key: "upcoming" as const,
        label: "Upcoming",
        total: Number(summary?.followUpsDue?.upcoming?.total ?? 0),
        ids: Array.isArray(summary?.followUpsDue?.upcoming?.follow_up_ids)
          ? summary.followUpsDue.upcoming.follow_up_ids
          : Array.isArray(summary?.followUpsDue?.upcoming?.follow_ups)
            ? summary.followUpsDue.upcoming.follow_ups.map((followUp: any) => String(followUp?.id ?? "")).filter(Boolean)
            : [],
        records: Array.isArray(summary?.followUpsDue?.upcoming?.follow_ups) ? summary.followUpsDue.upcoming.follow_ups : [],
        color: "#0EA5E9",
      },
    ],
  };
  const recentFollowUps = Array.isArray(summary?.recentFollowUps?.follow_ups) ? summary.recentFollowUps.follow_ups : [];
  const showRecentFollowUps = Boolean(data?.sections?.followUps || summary?.recentFollowUps) && recentFollowUps.length > 0;
  const effectiveActiveLeadPanelTab: LeadPanelTabKey =
    !showRecentFollowUps && activeLeadPanelTab === "recentFollowUps"
      ? "followUpsDue"
      : activeLeadPanelTab;

  const followUpDueIds = followUpsDueStats.items.flatMap((item) => item.ids);
  const followUpDueQueries = useQueries({
    queries: followUpDueIds.map((followUpId) => ({
      queryKey: ["admin-dashboard", "follow-up-due", followUpId],
      queryFn: async () => {
        const response = await api.get<any>(contactEndpoints.GET_FOLLOW_UP_BY_ID(followUpId));
        return response.data.data;
      },
      enabled: Boolean(followUpId),
      staleTime: 30_000,
    })),
  });
  const followUpDueMap = useMemo(() => {
    const map = new Map<string, any>();
    followUpDueQueries.forEach((query, index) => {
      const id = followUpDueIds[index];
      if (id && query.data) map.set(id, query.data);
    });
    return map;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [followUpDueQueries]);

  const salesTargetStats = {
    totalTargets: effectivePersonalSalesTargets.length,
    totalTargetAmount: effectivePersonalSalesTargets.reduce((s: number, t: any) => s + Number(t.target_amount ?? 0), 0),
    totalAchievedAmount: effectivePersonalSalesTargets.reduce((s: number, t: any) => s + Number(t.achieved_amount ?? 0), 0),
    totalRemainingAmount: effectivePersonalSalesTargets.reduce((s: number, t: any) => s + Number(t.remaining_amount ?? 0), 0),
  };

  if (loading) return <AdminDashboardSkeleton />;

  if (!data) return (
    <div className="flex items-center justify-center min-h-screen p-1" style={{ background: pageBg, color: text }}>
      <div className="flex flex-col items-center gap-3">
        <span className="text-sm opacity-60">Failed to load dashboard data.</span>
        <span className="text-xs opacity-40">Some backend APIs may require additional permissions. Please contact your administrator.</span>
      </div>
    </div>
  );

  // ── Render: split on isMobile ─────────────────────────────────────────────
  if (isMobile) {
    return (
      <AdminDashboardMobileView
        data={data}
        isDark={isDark}
        text={text}
        sub={sub}
        cardBorder={cardBorder}
        cardShadow={cardShadow}
        summary={summary}
        pipeline={pipeline}
        inv={inv}
        ord={ord}
        avgTaskHrs={avgTaskHrs}
        recentActivities={recentActivities}
        recentTasks={recentTasks}
        recentOrders={recentOrders}
        ticketUpdates={ticketUpdates}
        upcoming={upcoming}
        navigate={navigate}
        openTicketDetail={openTicketDetail}
        openLeadDetail={openLeadDetail}
        openFollowUpContactDetail={openFollowUpContactDetail}
        myLeadStats={myLeadStats}
        recentFollowUps={recentFollowUps}
        showRecentFollowUps={showRecentFollowUps}
        followUpsDueStats={followUpsDueStats}
        followUpDueMap={followUpDueMap}
      />
    );
  }

  // ── DESKTOP VIEW (unchanged) ──────────────────────────────────────────────
  const kpiCards = [
    { label: "Companies", value: (summary?.companies?.total ?? 0).toLocaleString(), sub: `${summary?.companies?.with_projects ?? 0} with projects`, trend: `${summary?.companies?.without_projects ?? 0} without projects`, up: (summary?.companies?.with_projects ?? 0) >= (summary?.companies?.without_projects ?? 0), path: "/companies", ...KPI_VISUALS[0] },
    { label: "Projects", value: (summary?.projects?.total ?? 0).toLocaleString(), sub: `Med ${summary?.projects?.byPriority?.medium ?? 0}`, trend: `${summary?.projects?.byPriority?.high ?? 0} high priority`, up: true, path: "/projects", ...KPI_VISUALS[2] },
    { label: "Tasks", value: (summary?.tasks?.total ?? 0).toLocaleString(), sub: `Overdue ${summary?.tasks?.overdue ?? 0} · Avg ${avgTaskHrs}h`, trend: `${summary?.tasks?.completedToday ?? 0} done today`, up: (summary?.tasks?.completedToday ?? 0) >= (summary?.tasks?.overdue ?? 0), path: "/tasks", ...KPI_VISUALS[3] },
    { label: "Tickets", value: (summary?.tickets?.total ?? 0).toLocaleString(), sub: `Overdue ${summary?.tickets?.overdue ?? 0}`, trend: `${summary?.tickets?.overdue ?? 0} overdue`, up: (summary?.tickets?.overdue ?? 0) === 0, path: "/tickets", ...KPI_VISUALS[4] },
  ];

  return (
    <div className="min-h-screen p-1" style={{ color: text, fontFamily: "'DM Sans','Segoe UI',sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');`}</style>

      {/* ── KPI ROW ── */}
      <div className={`grid gap-3.5 mb-5 ${isCompactDesktop ? "grid-cols-2" : "grid-cols-4"}`}>
        {kpiCards.map((k, i) => {
          const sparkColor = k.up ? accent : "#F97316";
          return (
            <div
              key={i}
              role="button"
              tabIndex={0}
              aria-label={`Open ${k.label}`}
              className="relative p-4 overflow-hidden border !border-neutral-200 !shadow-none dark:!border-neutral-800 rounded-2xl cursor-pointer dark:bg-neutral-900"
              style={cardStyle}
              onClick={() => navigate(k.path)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); navigate(k.path); } }}
            >
              <p className="text-[11px] font-semibold uppercase tracking-widest mb-1" style={{ color: sub }}>{k.label}</p>
              <p className="text-[24px] font-bold leading-tight" style={{ color: text }}>{k.value}</p>
              <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md"
                  style={{ color: k.up ? "#10B981" : "#F97316", background: k.up ? "rgba(16,185,129,0.12)" : "rgba(249,115,22,0.12)" }}>
                  {k.up ? "↑" : "↓"} {k.trend}
                </span>
                <span className="text-[10px] truncate max-w-[120px]" style={{ color: sub }}>{k.sub}</span>
              </div>
              <div className="absolute right-0 bottom-0 w-[96px] h-10 opacity-90">
                {(k as any).donut ? (
                  <div className="absolute right-2 bottom-2">
                    <svg width="42" height="42" viewBox="0 0 52 52">
                      {(() => {
                        const segs = (k as any).donut;
                        const r = 17, cx = 26, cy = 26, circ = 2 * Math.PI * r;
                        const total = segs.reduce((a: number, b: any) => a + b.value, 0) || 1;
                        const slices = segs.reduce((acc: { dash: number; off: number; color: string }[], seg: any) => {
                          const dash = (seg.value / total) * circ;
                          const off = acc.length > 0 ? acc[acc.length - 1].off + acc[acc.length - 1].dash : 0;
                          return [...acc, { dash, off, color: seg.color }];
                        }, []);
                        return slices.map((s: { dash: number; off: number; color: string }, si: number) => (
                          <circle key={si} cx={cx} cy={cy} r={r} fill="none" stroke={s.color} strokeWidth="7"
                            strokeDasharray={`${s.dash} ${circ - s.dash}`} strokeDashoffset={-s.off}
                            strokeLinecap="round" style={{ transform: "rotate(-90deg)", transformOrigin: "50% 50%" }} />
                        ));
                      })()}
                    </svg>
                  </div>
                ) : (k as any).spark ? <Sparkline data={(k as any).spark} color={sparkColor} fill={(k as any).sparkFill} /> : null}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── FINANCE STRIP ── */}
      <div className={`grid gap-3.5 mb-5 ${isCompactDesktop ? "grid-cols-2" : "grid-cols-4"}`}>
        <div className="flex flex-col items-start gap-3 rounded-2xl px-4 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5 !border-neutral-200 !shadow-none dark:bg-neutral-900 dark:!border-neutral-800" style={cardStyle}>
          <MiniPie segments={ordersByProject.slice(0, 6).map((p: any, i: number) => ({ value: p.total_amount ?? 0, color: ORDER_COLORS[i % ORDER_COLORS.length] }))} />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: sub }}>Total Orders</p>
            <p className="text-[22px] font-bold leading-tight" style={{ color: text }}>{ord?.total ?? 0}</p>
            <p className="text-[11px]" style={{ color: sub }}>₹{((ord?.totalAmount ?? 0) / 100_000).toFixed(1)}L value</p>
          </div>
        </div>
        <div className="flex flex-col items-start gap-3 rounded-2xl px-4 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5 !border-neutral-200 !shadow-none dark:!border-neutral-800 dark:bg-neutral-900" style={cardStyle}>
          <MiniPie segments={Object.entries(invByStatus).map(([k, v]) => ({ value: v as number, color: INVOICE_COLORS[k] ?? "#9AA0B4" }))} />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: sub }}>Total Invoices</p>
            <p className="text-[22px] font-bold leading-tight" style={{ color: text }}>{inv?.total ?? 0}</p>
            <p className="text-[11px]" style={{ color: sub }}>₹{((inv?.totalAmount ?? 0) / 100_000).toFixed(1)}L invoiced</p>
          </div>
        </div>
        <div className="flex flex-col items-start gap-3 rounded-2xl px-4 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5 !border-neutral-200 !shadow-none dark:!border-neutral-800 dark:bg-neutral-900" style={cardStyle}>
          {(() => {
            const paid = inv?.paidAmount ?? 0, due = inv?.dueAmount ?? 0, total = paid + due || 1, r = 18, cx = 26, cy = 26, circ = 2 * Math.PI * r, pd = (paid / total) * circ, dd = (due / total) * circ;
            return (
              <svg width="52" height="52" viewBox="0 0 52 52" style={{ flexShrink: 0 }}>
                <circle cx={cx} cy={cy} r={r} fill="none" stroke="#10B981" strokeWidth="8" strokeDasharray={`${pd} ${circ - pd}`} strokeDashoffset={0} strokeLinecap="butt" style={{ transform: "rotate(-90deg)", transformOrigin: "50% 50%" }} />
                <circle cx={cx} cy={cy} r={r} fill="none" stroke="#EF4444" strokeWidth="8" strokeDasharray={`${dd} ${circ - dd}`} strokeDashoffset={-pd} strokeLinecap="butt" style={{ transform: "rotate(-90deg)", transformOrigin: "50% 50%" }} />
              </svg>
            );
          })()}
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: sub }}>Paid Amount</p>
            <p className="text-[22px] font-bold leading-tight" style={{ color: "#10B981" }}>₹{((inv?.paidAmount ?? 0) / 100_000).toFixed(1)}L</p>
            <p className="text-[11px]" style={{ color: sub }}>collected</p>
          </div>
        </div>
        <div className="flex flex-col items-start gap-3 rounded-2xl px-4 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5 !border-neutral-200 !shadow-none dark:!border-neutral-800 dark:bg-neutral-900" style={cardStyle}>
          {(() => {
            const paid = inv?.paidAmount ?? 0, due = inv?.dueAmount ?? 0, total = paid + due || 1, r = 18, cx = 26, cy = 26, circ = 2 * Math.PI * r, rd = (paid / total) * circ, dd = (due / total) * circ;
            return (
              <svg width="52" height="52" viewBox="0 0 52 52" style={{ flexShrink: 0 }}>
                <circle cx={cx} cy={cy} r={r} fill="none" stroke={isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.07)"} strokeWidth="8" strokeDasharray={`${rd} ${circ - rd}`} strokeDashoffset={0} strokeLinecap="butt" style={{ transform: "rotate(-90deg)", transformOrigin: "50% 50%" }} />
                <circle cx={cx} cy={cy} r={r} fill="none" stroke="#EF4444" strokeWidth="8" strokeDasharray={`${dd} ${circ - dd}`} strokeDashoffset={-rd} strokeLinecap="butt" style={{ transform: "rotate(-90deg)", transformOrigin: "50% 50%" }} />
              </svg>
            );
          })()}
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: sub }}>Due Amount</p>
            <p className="text-[22px] font-bold leading-tight" style={{ color: "#EF4444" }}>₹{((inv?.dueAmount ?? 0) / 100_000).toFixed(1)}L</p>
            <p className="text-[11px]" style={{ color: sub }}>outstanding</p>
          </div>
        </div>
      </div>

      {/* ── MAIN 3-COL ── */}
      <div
        className="grid gap-3.5"
        style={{
          gridTemplateColumns: isSmallTablet
            ? "1fr"
            : isCompactDesktop
              ? "minmax(0,1fr) minmax(0,1fr)"
              : "minmax(260px,300px) minmax(0,1fr) minmax(260px,300px)",
        }}
      >
        {/* ── LEFT ── */}
        <div className="min-w-0 flex flex-col gap-3.5">
          {data?.sections?.activities !== false ? (
          <div className="min-w-0 h-[376px] overflow-hidden rounded-2xl p-4 !border-neutral-200 !shadow-none dark:!border-neutral-800 dark:bg-neutral-900" style={cardStyle}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold" style={{ color: text }}>Recent Activity</span>
            </div>
            <div className="hide-scrollbar flex h-[calc(100%-2rem)] flex-col gap-2 overflow-y-auto pr-1">
              {recentActivities.map((a: any, i: number) => (
                <div
                  key={i}
                  role="button"
                  tabIndex={0}
                  className="flex cursor-pointer items-center gap-3 rounded-xl p-3 transition-colors"
                  onClick={() => {
                    navigate(a.targetPath || "/projects");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      navigate(a.targetPath || "/projects");
                    }
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.035)")}
                  onMouseLeave={e => (e.currentTarget.style.background = isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)")}
                  style={{ background: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)", border: `1px solid ${cardBorder}` }}
                >
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0"
                    style={{ background: `linear-gradient(135deg, ${accent}, #A78BFA)` }}>{a.avatar}</div>
                  <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
                    <p className="block w-full overflow-hidden text-ellipsis whitespace-nowrap text-[12px] font-semibold" style={{ color: text }} title={a.name}>{a.name}</p>
                    {a.projectName ? <p className="block w-full overflow-hidden text-ellipsis whitespace-nowrap text-[11px]" style={{ color: text }} title={a.projectName}>{a.projectName}</p> : null}
                    <p className="mt-0.5 break-words text-[11px] leading-snug" style={{ color: sub }} title={a.desc}>{a.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          ) : null}

          <div className="min-w-0 h-[376px] overflow-hidden rounded-2xl p-4 !border-neutral-200 !shadow-none dark:!border-neutral-800 dark:bg-neutral-900" style={cardStyle}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold" style={{ color: text }}>Recent Tasks</span>
            </div>
            <div className="hide-scrollbar flex h-[calc(100%-2rem)] flex-col gap-2 overflow-y-auto pr-1">
              {recentTasks.map((task: any, i: number) => (
                <div
                  key={i}
                  role="button"
                  tabIndex={0}
                  className="flex cursor-pointer items-center gap-3 rounded-xl p-3 transition-colors"
                  onClick={() => navigate(task.targetPath)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); navigate(task.targetPath); } }}
                  onMouseEnter={e => (e.currentTarget.style.background = isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.035)")}
                  onMouseLeave={e => (e.currentTarget.style.background = isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)")}
                  style={{ background: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)", border: `1px solid ${cardBorder}` }}
                >
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0"
                    style={{ background: `linear-gradient(135deg, ${accent}, #A78BFA)` }}>{task.avatar}</div>
                  <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
                    <p className="block w-full overflow-hidden text-ellipsis whitespace-nowrap text-[12px] font-semibold" style={{ color: text }} title={task.name}>{task.name}</p>
                    <p className="mt-0.5 break-words text-[11px] leading-snug" style={{ color: sub }} title={task.desc}>{task.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="min-w-0 h-[410px] overflow-hidden rounded-2xl p-4 !border-neutral-200 !shadow-none dark:!border-neutral-800 dark:bg-neutral-900" style={cardStyle}>
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-[13px]" style={{ color: text }}>Ticket Updates</span>
              <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ background: accentSoft, color: accent }}>{ticketUpdates.length}</span>
            </div>
            <div className="hide-scrollbar flex h-[calc(100%-2rem)] flex-col gap-2 overflow-y-auto pr-1">
              {ticketUpdates.map((u: any, i: number) => (
                <div key={u.id || i} className="flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-colors"
                  style={{ border: `1px solid ${cardBorder}`, background: isDark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.015)" }}
                  role="button"
                  tabIndex={0}
                  onClick={() => openTicketDetail(u.raw)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openTicketDetail(u.raw); } }}
                  onMouseEnter={e => (e.currentTarget.style.background = isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.035)")}
                  onMouseLeave={e => (e.currentTarget.style.background = isDark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.015)")}>
                  <span className="flex-shrink-0 w-2 h-2 rounded-full" style={{ background: u.dot }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-semibold truncate" style={{ color: text }}>{u.title}</p>
                    <p className="break-words text-[10px] leading-snug" style={{ color: sub }}>{u.desc}</p>
                  </div>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md flex-shrink-0"
                    style={{ color: sub, background: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)" }}>
                    {u.priority}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── CENTER ── */}
        <div className="min-w-0 flex flex-col gap-3.5">
          {/* ── ROW 1: Follow Up Due & Leads + Commissioning Orders (dynamic) ── */}
          {(() => {
            const hasCommissioning = (data?.summary?.commissioningOrders ?? []).length > 0;
            return (
          <div
            className="grid gap-3.5"
            style={{
              gridTemplateColumns: isBottomCardsCompact || !hasCommissioning ? "1fr" : "minmax(0,1fr) minmax(0,1fr)",
            }}
          >
            <div className="min-w-0 h-[410px] overflow-hidden rounded-2xl p-4 !border-neutral-200 !shadow-none dark:!border-neutral-800 dark:bg-neutral-900" style={cardStyle}>
              <div className="flex items-center justify-between gap-3 mb-3">
                <span className="text-sm font-bold" style={{ color: text }}>Follow Up Due & Leads</span>
                <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ background: "rgba(233,113,36,0.10)", color: "#E97124" }}>
                  {effectiveActiveLeadPanelTab === "recentFollowUps" ? `${recentFollowUps.length} recent` : effectiveActiveLeadPanelTab === "followUpsDue" ? `${followUpsDueStats.items.reduce((sum, item) => sum + item.total, 0)} open` : `${myLeadStats.total} leads`}
                </span>
              </div>
              <div
                className="grid gap-1.5 rounded-2xl p-1"
                style={{
                  background: isDark ? "rgba(255,255,255,0.04)" : "rgba(15,23,42,0.05)",
                  gridTemplateColumns: `repeat(${showRecentFollowUps ? 3 : 2}, minmax(0, 1fr))`,
                }}
              >
                {([
                  ...(showRecentFollowUps ? (["recentFollowUps"] as LeadPanelTabKey[]) : []),
                  "followUpsDue",
                  "leads",
                ] as LeadPanelTabKey[]).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveLeadPanelTab(tab)}
                    style={{
                      borderRadius: 12,
                      padding: "10px 12px",
                      fontSize: 12,
                      fontWeight: 700,
                      textAlign: "center",
                      transition: "all 160ms ease",
                      background: effectiveActiveLeadPanelTab === tab ? "#E97124" : "transparent",
                      color: effectiveActiveLeadPanelTab === tab ? "#fff" : text,
                      border: "none",
                      cursor: "pointer",
                      boxShadow: effectiveActiveLeadPanelTab === tab ? "0 10px 24px rgba(233,113,36,0.25)" : "none",
                    }}
                  >
                    {tab === "recentFollowUps" ? "Recent" : tab === "followUpsDue" ? "Follow Up Due" : "Leads"}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex h-[calc(100%-5.8rem)] flex-col overflow-hidden">
                {effectiveActiveLeadPanelTab === "recentFollowUps" ? (
                  <div className="dashboard-scrollbar flex flex-1 flex-col gap-2.5 overflow-y-auto pr-1">
                    {recentFollowUps.length > 0 ? (
                      recentFollowUps.map((followUp: any) => (
                        <button
                          key={String(followUp?.id ?? `${followUp?.created_at}-${followUp?.title}`)}
                          type="button"
                          onClick={() => openFollowUpContactDetail(followUp)}
                          className="rounded-xl px-3 py-3 text-left transition-colors"
                          style={{ border: `1px solid ${cardBorder}`, borderRadius: 16, background: isDark ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.78)" }}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate text-[11px] font-bold" style={{ color: text }}>
                                {String(followUp?.title ?? "").trim() || String(followUp?.contact_name ?? "").trim() || String(followUp?.description ?? "").trim() || `Follow Up ${String(followUp?.id ?? "").slice(0, 8)}`}
                              </p>
                              <p className="mt-1 truncate text-[10px]" style={{ color: sub }}>
                                {[String(followUp?.contact_name ?? "").trim(), String(followUp?.company_name ?? "").trim(), formatLabel(followUp?.follow_up_type), formatDashboardDate(followUp?.created_at)].filter(Boolean).join(" · ")}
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
                  <>
                    <div className="dashboard-scrollbar flex gap-2 overflow-x-auto pb-1">
                      {followUpsDueStats.items.map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => setActiveFollowUpDueTab(item.key)}
                          style={{
                            borderRadius: 999,
                            padding: "8px 12px",
                            fontSize: 11,
                            fontWeight: 700,
                            whiteSpace: "nowrap",
                            transition: "all 160ms ease",
                            background: activeFollowUpDueTab === item.key ? item.color : (isDark ? "rgba(255,255,255,0.03)" : "rgba(15,23,42,0.04)"),
                            color: activeFollowUpDueTab === item.key ? "#fff" : text,
                            border: `1px solid ${activeFollowUpDueTab === item.key ? item.color : cardBorder}`,
                            cursor: "pointer",
                            boxShadow: activeFollowUpDueTab === item.key ? `0 10px 24px ${item.color}2f` : "none",
                          }}
                        >
                          {item.label} ({item.total})
                        </button>
                      ))}
                    </div>
                    <div className="dashboard-scrollbar mt-3 flex flex-1 flex-col gap-2.5 overflow-y-auto pr-1">
                      {followUpsDueStats.items.filter((item) => item.key === activeFollowUpDueTab).flatMap((item) =>
                        item.ids.length > 0
                          ? item.ids.map((followUpId: string) => {
                              const followUpDetail = followUpDueMap.get(followUpId) ?? item.records.find((record: any) => String(record?.id ?? "") === followUpId);
                              return (
                                <button
                                  key={`${item.key}-${followUpId}`}
                                  type="button"
                                  onClick={() => openFollowUpContactDetail(followUpDetail)}
                                  className="rounded-xl px-3 py-3 text-left transition-colors"
                                  style={{ border: `1px solid ${cardBorder}`, borderRadius: 16, background: isDark ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.78)" }}
                                >
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                      <p className="truncate text-[11px] font-bold" style={{ color: text }}>
                                        {String(followUpDetail?.title ?? "").trim() || `Follow Up ${followUpId.slice(0, 8)}`}
                                      </p>
                                      <p className="mt-1 truncate text-[10px]" style={{ color: sub }}>
                                        {[String(followUpDetail?.description ?? "").trim(), followUpDetail?.next_follow_up_date ? new Date(followUpDetail.next_follow_up_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : ""].filter(Boolean).join(" · ") || `Follow Up ID ${followUpId.slice(0, 8)}`}
                                      </p>
                                    </div>
                                    <span className="rounded-full px-2 py-1 text-[9px] font-semibold" style={{ color: item.color, background: `${item.color}14` }}>
                                      {item.label}
                                    </span>
                                  </div>
                                </button>
                              );
                            })
                          : [
                              <div key={`${item.key}-empty`} className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-xl border px-4 text-center" style={{ borderColor: cardBorder, color: sub }}>
                                <span className="text-sm">No follow ups in this bucket right now.</span>
                              </div>,
                            ],
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="dashboard-scrollbar flex gap-2 overflow-x-auto pb-1">
                      {myLeadStats.items.map((item) => {
                        const statusColor = LEAD_STATUS_COLORS[item.status as LeadStatusKey] ?? "#0EA5E9";
                        return (
                          <button
                            key={item.status}
                            type="button"
                            onClick={() => setActiveLeadStatusTab(item.status as LeadStatusKey)}
                            style={{
                              borderRadius: 999,
                              padding: "8px 12px",
                              fontSize: 11,
                              fontWeight: 700,
                              whiteSpace: "nowrap",
                              transition: "all 160ms ease",
                              background: activeLeadStatusTab === item.status ? statusColor : (isDark ? "rgba(255,255,255,0.03)" : "rgba(15,23,42,0.04)"),
                              color: activeLeadStatusTab === item.status ? "#fff" : text,
                              border: `1px solid ${activeLeadStatusTab === item.status ? statusColor : cardBorder}`,
                              cursor: "pointer",
                              boxShadow: activeLeadStatusTab === item.status ? `0 10px 24px ${statusColor}2f` : "none",
                            }}
                          >
                            {item.label} ({item.total})
                          </button>
                        );
                      })}
                    </div>
                    <div className="dashboard-scrollbar mt-3 flex flex-1 flex-col gap-2.5 overflow-y-auto pr-1">
                      {myLeadStats.items.filter((item) => item.status === activeLeadStatusTab).flatMap((item) => {
                        const statusColor = LEAD_STATUS_COLORS[item.status as LeadStatusKey] ?? "#0EA5E9";
                        const leadsToShow = (item as any).leads?.length > 0
                          ? (item as any).leads
                          : item.previewLeadIds.map((id: string) => ({ id, contact_name: null, company_name: null }));
                        return leadsToShow.length > 0
                          ? leadsToShow.map((lead: any) => (
                              <button
                                key={`${item.status}-${lead.id}`}
                                type="button"
                                onClick={() => openLeadDetail(lead.id)}
                                className="rounded-xl px-3 py-3 text-left transition-colors"
                                style={{ border: `1px solid ${cardBorder}`, borderRadius: 16, background: isDark ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.78)" }}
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
                          : [
                              <div key={`${item.status}-empty`} className="rounded-xl px-3 py-3" style={{ border: `1px solid ${cardBorder}`, borderRadius: 16, background: isDark ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.78)" }}>
                                <p className="text-[10px]" style={{ color: sub }}>No lead preview available for {item.label}.</p>
                              </div>,
                            ];
                      })}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* ── Commissioning Orders (dynamic) ── */}
            {hasCommissioning && (
            <div className="min-w-0 h-[410px] overflow-hidden rounded-2xl p-4 !border-neutral-200 !shadow-none dark:!border-neutral-800 dark:bg-neutral-900" style={cardStyle}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-bold" style={{ color: text }}>Commissioning Invoices</span>
                <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ background: accentSoft, color: accent }}>
                  {commissioningUnpaidInvoiceCount} unpaid
                </span>
              </div>
              {(data?.summary?.commissioningOrders ?? []).length > 0 ? (
                <div className="hide-scrollbar flex h-[calc(100%-2rem)] flex-col gap-2 overflow-y-auto pr-1">
                  {(data.summary.commissioningOrders as any[]).map((order: any, i: number) => {
                    const totalAmt = Number(order.total_amount ?? order.po_amount ?? 0);
                    const paidAmt = Number(order.paid_amount ?? 0);
                    const dueAmt = Number(order.due_amount ?? order.unpaid_amount ?? order.remaining_amount ?? 0);
                    const baseTotal = totalAmt > 0 ? totalAmt : paidAmt + dueAmt;
                    const paidPct = baseTotal > 0 ? Math.min(100, Math.max(0, (paidAmt / baseTotal) * 100)) : 0;
                    const unpaidPct = baseTotal > 0 ? Math.min(100, Math.max(0, (dueAmt / baseTotal) * 100)) : 0;
                    const invoiceCount = Number(order.invoice_count ?? 0);
                    const unpaidInvoiceCount = Number(order.unpaid_invoice_count ?? 0);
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
                            {invoices.slice(0, 3).map((invoice: any, invoiceIndex: number) => {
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
                            <p className="text-[8px] uppercase tracking-widest" style={{ color: sub }}>Due ({Math.round(unpaidPct)}%)</p>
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
              ) : (
                <div className="flex h-[calc(100%-2rem)] flex-col items-center justify-center gap-2 text-center" style={{ color: sub }}>
                  <span className="text-3xl opacity-30">📦</span>
                  <span className="text-sm">No commissioning orders</span>
                </div>
              )}
            </div>
            )}
          </div>
            );
          })()}

          {/* ── ROW 2: Personal Sales Targets (full width when shown) ── */}
          {showPersonalSalesTargets ? (
            <div className="min-w-0 rounded-2xl p-4 h-[410px] overflow-hidden !border-neutral-200 !shadow-none dark:!border-neutral-800 dark:bg-neutral-900" style={cardStyle}>
                <div className="flex items-center justify-between mb-3">
                  <span className="min-w-0 pr-2 text-sm font-bold" style={{ color: text }}>Personal Sales Targets</span>
                  <span className="shrink-0 text-xs px-2 py-0.5 rounded-full font-semibold" style={{ color: "#0EA5E9", background: "rgba(14,165,233,0.12)" }}>
                    {salesTargetStats.totalTargets} total
                  </span>
                </div>
                {effectivePersonalSalesTargets.length > 0 ? (
                  <div className="flex h-[calc(100%-2rem)] flex-col">
                    <div className="mb-3 grid grid-cols-1 gap-2 xl:grid-cols-3">
                      <div className="rounded-xl px-3 py-2.5" style={{ background: isDark ? "rgba(14,165,233,0.08)" : "rgba(14,165,233,0.06)" }}>
                        <p className="text-[9px] uppercase tracking-widest" style={{ color: sub }}>Targets</p>
                        <p className="mt-1 break-words text-[16px] font-bold leading-tight" style={{ color: text }}>{salesTargetStats.totalTargets}</p>
                      </div>
                      <div className="rounded-xl px-3 py-2.5" style={{ background: isDark ? "rgba(16,185,129,0.08)" : "rgba(16,185,129,0.06)" }}>
                        <p className="text-[9px] uppercase tracking-widest" style={{ color: sub }}>Achieved</p>
                        <p className="mt-1 break-words text-[16px] font-bold leading-tight" style={{ color: "#10B981" }}>{formatCurrency(salesTargetStats.totalAchievedAmount)}</p>
                      </div>
                      <div className="rounded-xl px-3 py-2.5" style={{ background: isDark ? "rgba(249,115,22,0.08)" : "rgba(249,115,22,0.06)" }}>
                        <p className="text-[9px] uppercase tracking-widest" style={{ color: sub }}>Remaining</p>
                        <p className="mt-1 break-words text-[16px] font-bold leading-tight" style={{ color: "#F97316" }}>{formatCurrency(salesTargetStats.totalRemainingAmount)}</p>
                      </div>
                    </div>
                    <div className="hide-scrollbar flex-1 space-y-3 overflow-y-auto pr-1">
                      {effectivePersonalSalesTargets.map((target: any) => {
                        const pct = Math.max(0, Math.min(100, Number(target.achievement_percent ?? 0)));
                        return (
                          <div
                            key={target.id}
                            role="button"
                            tabIndex={0}
                            className="rounded-xl p-3 cursor-pointer transition-colors"
                            style={{ border: `1px solid ${cardBorder}`, background: isDark ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.018)" }}
                            onClick={() => openSalesTargetDetail()}
                            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openSalesTargetDetail(); } }}
                            onMouseEnter={(e) => { e.currentTarget.style.background = isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.035)"; }}
                            onMouseLeave={(e) => { e.currentTarget.style.background = isDark ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.018)"; }}
                          >
                            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <p className="break-words text-[13px] font-bold leading-snug" style={{ color: text }}>{target.report_name ?? "Sales Target"}</p>
                                <p className="break-words text-[10px] leading-snug" style={{ color: sub }}>{getSalesTargetSubtitle(target)}</p>
                                <p className="break-words text-[10px] leading-snug" style={{ color: sub }}>{formatTargetDateRange(target.start_date, target.end_date)}</p>
                              </div>
                              <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md capitalize" style={getSalesStatusStyles(target.status)}>
                                  {formatLabel(target.status, "Target")}
                                </span>
                                <span className="text-[13px] font-bold" style={{ color: "#0EA5E9" }}>{Math.round(pct)}%</span>
                              </div>
                            </div>
                            <div className="mb-3 h-2 overflow-hidden rounded-full" style={{ background: isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)" }}>
                              <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: "linear-gradient(90deg, #10B981 0%, #0EA5E9 100%)" }} />
                            </div>
                            <div className="grid grid-cols-1 gap-2 lg:grid-cols-2 2xl:grid-cols-4">
                              <div className="rounded-lg px-2.5 py-2" style={{ background: isDark ? "rgba(14,165,233,0.08)" : "rgba(14,165,233,0.06)" }}>
                                <p className="text-[9px] uppercase tracking-widest" style={{ color: sub }}>Target</p>
                                <p className="mt-0.5 break-words text-[12px] font-bold leading-tight" style={{ color: text }}>{formatCurrency(target.target_amount)}</p>
                              </div>
                              <div className="rounded-lg px-2.5 py-2" style={{ background: isDark ? "rgba(16,185,129,0.08)" : "rgba(16,185,129,0.06)" }}>
                                <p className="text-[9px] uppercase tracking-widest" style={{ color: sub }}>Achieved</p>
                                <p className="mt-0.5 break-words text-[12px] font-bold leading-tight" style={{ color: "#10B981" }}>{formatCurrency(target.achieved_amount)}</p>
                              </div>
                              <div className="rounded-lg px-2.5 py-2" style={{ background: isDark ? "rgba(249,115,22,0.08)" : "rgba(249,115,22,0.06)" }}>
                                <p className="text-[9px] uppercase tracking-widest" style={{ color: sub }}>Remaining</p>
                                <p className="mt-0.5 break-words text-[12px] font-bold leading-tight" style={{ color: "#F97316" }}>{formatCurrency(target.remaining_amount)}</p>
                              </div>
                              <div className="rounded-lg px-2.5 py-2" style={{ background: isDark ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.05)" }}>
                                <p className="text-[9px] uppercase tracking-widest" style={{ color: sub }}>Assigned By</p>
                                <p className="mt-0.5 break-words text-[12px] font-bold leading-tight" style={{ color: text }}>{target.assigned_by_name ?? "System"}</p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-[280px] gap-2 text-center">
                    <span className="text-3xl opacity-30">🎯</span>
                    <span className="text-sm font-medium" style={{ color: text }}>No sales targets available</span>
                    <span className="text-[11px]" style={{ color: sub }}>Targets will appear here once assigned.</span>
                  </div>
                )}
              </div>
            ) : null}

          <div className="min-w-0 rounded-2xl p-4 min-h-[376px] !border-neutral-200 !shadow-none dark:!border-neutral-800 dark:bg-neutral-900" style={cardStyle}>
            <div className="mb-3">
              <span className="text-sm font-bold" style={{ color: text }}>Revenue Trends</span>
            </div>
            <RevenueChart isDark={isDark} reports={trendsReports} />
          </div>

          <div className="min-w-0 cursor-pointer rounded-2xl p-4 min-h-[376px] !border-neutral-200 !shadow-none dark:!border-neutral-800 dark:bg-neutral-900" style={cardStyle} onClick={() => navigate("/tasks")}>
            <div className="mb-3">
              <span className="text-sm font-bold" style={{ color: text }}>Tasks Overview</span>
            </div>
            <TasksVariablePieChart isDark={isDark} data={pipeline.tasks} />
          </div>
        </div>

        {/* ── RIGHT ── */}
        <div
          className="min-w-0 flex flex-col gap-3.5"
          style={!isSmallTablet && isCompactDesktop ? { gridColumn: "1 / -1" } : undefined}
        >
          <div className="min-w-0 h-[376px] overflow-hidden rounded-2xl p-4 !border-neutral-200 !shadow-none dark:!border-neutral-800 dark:bg-neutral-900" style={cardStyle}>
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-[13px]" style={{ color: text }}>Busiest Projects</span>
            </div>
            <div className="hide-scrollbar flex h-[calc(100%-2rem)] flex-col gap-2 overflow-y-auto pr-1">
              {upcoming.slice(0, 5).map((u: any, i: number) => (
                <div key={i} className="px-3 py-2.5 rounded-xl cursor-pointer transition-colors"
                  style={{ border: `1px solid ${cardBorder}`, background: isDark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.015)" }}
                  onClick={() => u.id ? navigate(`/projects/${encodeURIComponent(u.id)}`) : navigate("/projects")}
                  onMouseEnter={e => (e.currentTarget.style.background = isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.035)")}
                  onMouseLeave={e => (e.currentTarget.style.background = isDark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.015)")}>
                  <div className="mb-0.5 flex min-w-0 flex-wrap items-start justify-between gap-2">
                    <span className="block min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-[12px] font-semibold" style={{ color: text }} title={u.title}>{u.title}</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md flex-shrink-0"
                      style={{ color: u.activityCount === 0 ? "#10B981" : u.color, background: u.activityCount === 0 ? "rgba(16,185,129,0.12)" : `${u.color}18` }}>
                      {u.activityCount === 0 ? "No Activity" : `${u.activityCount} ${u.activityCount === 1 ? "activity" : "activities"}`}
                    </span>
                  </div>
                  <p className="break-words text-[10px] leading-snug" style={{ color: sub }} title={u.desc}>{u.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="min-w-0 h-[376px] overflow-hidden rounded-2xl p-4 !border-neutral-200 !shadow-none dark:!border-neutral-800 dark:bg-neutral-900" style={cardStyle}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold" style={{ color: text }}>Recent Orders</span>
            </div>
            <div className="hide-scrollbar flex h-[calc(100%-2rem)] flex-col gap-2 overflow-y-auto pr-1">
              {recentOrders.map((order: any, i: number) => (
                <div
                  key={i}
                  role="button"
                  tabIndex={0}
                  className="flex cursor-pointer items-center gap-3 rounded-xl p-3 transition-colors"
                  onClick={() => navigate(order.targetPath)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); navigate(order.targetPath); } }}
                  onMouseEnter={e => (e.currentTarget.style.background = isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.035)")}
                  onMouseLeave={e => (e.currentTarget.style.background = isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)")}
                  style={{ background: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)", border: `1px solid ${cardBorder}` }}
                >
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0"
                    style={{ background: `linear-gradient(135deg, ${accent}, #A78BFA)` }}>{order.avatar}</div>
                  <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
                    <p className="block w-full overflow-hidden text-ellipsis whitespace-nowrap text-[12px] font-semibold" style={{ color: text }} title={order.name}>{order.name}</p>
                    <p className="mt-0.5 break-words text-[11px] leading-snug" style={{ color: sub }} title={order.desc}>{order.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="min-w-0 h-[410px] overflow-hidden rounded-2xl p-4 !border-neutral-200 !shadow-none dark:!border-neutral-800 dark:bg-neutral-900" style={cardStyle}>
            <p className="mb-3 text-sm font-bold" style={{ color: text }}>Projects by Stage</p>
            <div className="hide-scrollbar flex h-[calc(100%-2rem)] flex-col gap-1.5 overflow-y-auto pr-1">
              {(data?.summary?.projects?.byStage ?? []).filter((s: any) => s.total > 0).slice(0, 8).map((s: any, i: number) => {
                const pct = Math.round((s.total / (data.summary.projects.total || 1)) * 100);
                return (
                  <div key={i} className="cursor-pointer" onClick={() => navigate("/projects")}>
                    <div className="flex justify-between text-[11px] mb-0.5">
                      <span className="truncate" style={{ color: sub }}>{s.stage_name}</span>
                      <span className="ml-2 font-semibold" style={{ color: text }}>{s.total}</span>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.06)" }}>
                      <div className="h-full transition-all rounded-full" style={{ width: `${pct}%`, background: PCOLS[i % PCOLS.length] }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// MOBILE VIEW — same design as mock, wired to real API data
// ══════════════════════════════════════════════════════════════════════════════

interface MobileViewProps {
  data: any;
  isDark: boolean;
  text: string;
  sub: string;
  cardBorder: string;
  cardShadow: string;
  summary: any;
  pipeline: any;
  inv: any;
  ord: any;
  avgTaskHrs: number;
  recentActivities: any[];
  recentTasks: any[];
  recentOrders: any[];
  ticketUpdates: any[];
  upcoming: any[];
  navigate: ReturnType<typeof useNavigate>;
  openTicketDetail: (ticket: any) => void;
  openLeadDetail: (leadId?: string | null) => void;
  openFollowUpContactDetail: (followUp?: any) => void;
  myLeadStats: {
    total: number;
    items: Array<{ status: string; label: string; total: number; previewLeadIds: string[]; leads?: Array<{ id: string; contact_name?: string | null; company_name?: string | null }> }>;
  };
  recentFollowUps: any[];
  showRecentFollowUps: boolean;
  followUpsDueStats: {
    visibility: string;
    items: Array<{ key: FollowUpDueTabKey; label: string; total: number; ids: string[]; records: any[]; color: string }>;
  };
  followUpDueMap: Map<string, any>;
  kpiCardsOverride?: Array<{
    label: string;
    value: number | string;
    rightPrimary: string;
    rightSecondary: string;
    path: string;
    color: string;
  }>;
  financeCardsOverride?: Array<{
    label: string;
    value: string;
    subLabel: string;
    color: string;
    segments: { value: number; color: string }[];
  }>;
}

export function AdminDashboardMobileView({
  data,
  isDark,
  text,
  sub,
  cardBorder,
  cardShadow,
  summary,
  pipeline,
  inv,
  ord,
  avgTaskHrs,
  recentActivities,
  recentTasks,
  recentOrders,
  ticketUpdates,
  upcoming,
  navigate,
  openTicketDetail,
  openLeadDetail,
  openFollowUpContactDetail,
  myLeadStats,
  recentFollowUps,
  showRecentFollowUps,
  followUpsDueStats,
  followUpDueMap,
  kpiCardsOverride,
  financeCardsOverride,
}: MobileViewProps) {
  const [activeSection, setActiveSection] = useState<MobileSectionId>("revenue");
  const [activeLeadPanelTab, setActiveLeadPanelTab] = useState<LeadPanelTabKey>("recentFollowUps");
  const [activeFollowUpDueTab, setActiveFollowUpDueTab] = useState<FollowUpDueTabKey>("dueToday");
  const [activeLeadStatusTab, setActiveLeadStatusTab] = useState<LeadStatusKey>("new");
  const navigationScrollRef = useRef<HTMLDivElement | null>(null);
  const sectionTabRefs = useRef<Partial<Record<MobileSectionId, HTMLButtonElement | null>>>({});
  const effectiveActiveLeadPanelTab: LeadPanelTabKey =
    !showRecentFollowUps && activeLeadPanelTab === "recentFollowUps"
      ? "followUpsDue"
      : activeLeadPanelTab;

  const mobilePageBg = isDark ? "rgb(35, 35, 35)" : "#f4f6fb"
  const mobileCardBg = (isDark ? "rgba(20,20,20,0.96)" : "#ffffff");
  const mobileAccent = "#ea580c";
  const mobileAccentDeep = "#c2410c";
  const mobileAccentSoft = isDark ? "rgba(234,88,12,0.18)" : "rgba(234,88,12,0.12)";
  const darkNeutral = isDark ? "#fdba74" : "#18181b";

  const trendsReports = data?.trends?.reports;
  const monthwiseRevenue: any[] = trendsReports?.monthwiseRevenue ?? [];
  const currentMonthShort = new Date().toLocaleDateString("en-IN", { month: "short" }).slice(0, 3).toLowerCase();
  const bestMonth = monthwiseRevenue.reduce(
    (best: any, item: any) => (item.revenue > best.revenue ? item : best),
    { month_name: "-", revenue: 0 },
  );
  const currentMonth = monthwiseRevenue.find(
    (item) => String(item.month_name ?? "").slice(0, 3).toLowerCase() === currentMonthShort,
  ) ?? monthwiseRevenue[monthwiseRevenue.length - 1] ?? { target_amount: 0, achievement_percent: 0 };

  const invByStatus = pipeline?.invoices?.byStatus ?? {};

  const card: CSSProperties = { background: mobileCardBg, border: `1px solid ${cardBorder}`, boxShadow: cardShadow, borderRadius: "1rem", width: "100%", boxSizing: "border-box" };
  const card1: CSSProperties = { background: mobileCardBg, boxShadow: cardShadow, borderRadius: "1rem", width: "100%", boxSizing: "border-box" };
  const sectionCard: CSSProperties = { ...card1, padding: 10, width: "100%", maxWidth: "100%", overflowX: "hidden", margin: "0 auto" };
  const sectionTitle: CSSProperties = { fontSize: 13, fontWeight: 700, margin: 0, color: text };
  const rowItem: CSSProperties = { display: "flex", alignItems: "center", gap: 10, padding: "10px 11px", borderRadius: 12, background: isDark ? "rgba(255,255,255,0.03)" : "rgba(15,23,42,0.03)", border: `1px solid ${cardBorder}`, width: "100%", minWidth: 0, boxSizing: "border-box" };
  const miniMetricCard: CSSProperties = { padding: 8, borderRadius: 12, background: isDark ? "rgba(255,255,255,0.035)" : "rgba(15,23,42,0.03)", border: `1px solid ${cardBorder}` };
  const fullSectionCard: CSSProperties = { ...sectionCard, height: "100%", display: "flex", flexDirection: "column", padding: 2, minHeight: 0, overflowX: "hidden" };
  const scrollBody: CSSProperties = { flex: 1, minHeight: 0, overflowY: "auto", overflowX: "hidden", padding: 2 };

  useEffect(() => {
    const nav = navigationScrollRef.current;
    const tab = sectionTabRefs.current[activeSection];
    if (!nav || !tab) return;
    const navRect = nav.getBoundingClientRect();
    const tabRect = tab.getBoundingClientRect();
    if (tabRect.left < navRect.left || tabRect.right > navRect.right) {
      tab.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }
  }, [activeSection]);

  const kpiCards = kpiCardsOverride ?? [
    { label: "Companies", value: summary?.companies?.total ?? 0, rightPrimary: `${summary?.companies?.with_projects ?? 0} with projects`, rightSecondary: `${summary?.companies?.without_projects ?? 0} without projects`, path: "/companies", color: darkNeutral },
    { label: "Projects", value: summary?.projects?.total ?? 0, rightPrimary: `${summary?.projects?.byPriority?.high ?? 0} high priority`, rightSecondary: `${summary?.projects?.byPriority?.medium ?? 0} medium priority`, path: "/projects", color: mobileAccent },
    { label: "Tasks", value: summary?.tasks?.total ?? 0, rightPrimary: `${summary?.tasks?.overdue ?? 0} overdue`, rightSecondary: `${avgTaskHrs}h avg completion`, path: "/tasks", color: mobileAccentDeep },
    { label: "Tickets", value: summary?.tickets?.total ?? 0, rightPrimary: `${summary?.tickets?.overdue ?? 0} overdue`, rightSecondary: `${pipeline?.tickets?.byStatus?.open ?? 0} open`, path: "/tickets", color: "#9a3412" },
  ];

  const financeCards = financeCardsOverride ?? [
    { label: "Total Orders", value: (ord?.total ?? 0).toString(), subLabel: `${formatCurrency(ord?.totalAmount ?? 0)} value`, color: mobileAccent, segments: [{ value: ord?.totalAmount ?? 0, color: ORDER_COLORS[0] }] },
    { label: "Total Invoices", value: (inv?.total ?? 0).toString(), subLabel: `${formatCurrency(inv?.totalAmount ?? 0)} invoiced`, color: darkNeutral, segments: Object.entries(invByStatus).map(([k, v], i) => ({ value: Number(v), color: INVOICE_COLORS[k] ?? PROJECT_COLORS[i % PROJECT_COLORS.length] })) },
    { label: "Paid Amount", value: formatCurrency(inv?.paidAmount ?? 0), subLabel: "collected", color: "#10B981", segments: [{ value: inv?.paidAmount ?? 0, color: "#10B981" }, { value: inv?.dueAmount ?? 0, color: "rgba(16,185,129,0.18)" }] },
    { label: "Due Amount", value: formatCurrency(inv?.dueAmount ?? 0), subLabel: "outstanding", color: "#EF4444", segments: [{ value: inv?.paidAmount ?? 0, color: isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)" }, { value: inv?.dueAmount ?? 0, color: "#EF4444" }] },
  ];

  const sections: Array<{ id: MobileSectionId; label: string; short: string }> = [
    { id: "revenue", label: "Revenue Charts", short: "Revenue" },
    { id: "contacts", label: "Contacts Overview", short: "Contacts" },
    { id: "tasksOverview", label: "Tasks Overview", short: "Tasks" },
    ...(data?.sections?.activities !== false ? [{ id: "recentActivity" as MobileSectionId, label: "Recent Activity", short: "Activity" }] : []),
    { id: "recentOrders", label: "Recent Orders", short: "Orders" },
    { id: "projectsByStage", label: "Projects by Stage", short: "Stages" },
    { id: "recentTasks", label: "Recent Tasks", short: "Task List" },
    { id: "ticketUpdates", label: "Ticket Updates", short: "Tickets" },
    { id: "busiestProjects", label: "Busiest Projects", short: "Projects" },
    { id: "commissioningOrders", label: "Commissioning Orders", short: "Commissioning" },
  ];

  function renderRevenueSection() {
    return (
      <div style={{ display: "grid", gap: 2 }}>
        <div style={{ ...sectionCard, padding: "7px 2px" }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
            <div style={{ minWidth: 0, flex: 1, paddingTop: 2 }}>
              <p style={{ margin: "0 0 4px", fontSize: 9, color: sub, textTransform: "uppercase", fontWeight: 700, letterSpacing: 0.8 }}>Revenue Trends</p>
              <p style={{ margin: 0, fontSize: 17, lineHeight: 1, fontWeight: 700, color: text }}>{formatCurrency(bestMonth.revenue)}</p>
              <div style={{ display: "inline-block", marginTop: 3, padding: "4px 7px", borderRadius: 999, background: mobileAccentSoft, color: mobileAccent, fontSize: 9, fontWeight: 700 }}>
                {Math.round(currentMonth.achievement_percent ?? 0)}% achieved
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, width: 166, flexShrink: 0, marginRight: 1 }}>
              <div style={{ ...miniMetricCard, padding: "6px 7px", width: 80 }}>
                <p style={{ margin: "0 0 2px", fontSize: 9, color: sub, textTransform: "uppercase", fontWeight: 700, letterSpacing: 0.6 }}>Best Month</p>
                <p style={{ margin: 0, fontSize: 12, color: text, fontWeight: 700 }}>{bestMonth.month_name ?? "—"}</p>
              </div>
              <div style={{ ...miniMetricCard, padding: "6px 7px", width: 80 }}>
                <p style={{ margin: "0 0 2px", fontSize: 9, color: sub, textTransform: "uppercase", fontWeight: 700, letterSpacing: 0.6 }}>Current Target</p>
                <p style={{ margin: 0, fontSize: 12, color: text, fontWeight: 700 }}>{formatCurrency(currentMonth.target_amount ?? 0)}</p>
              </div>
            </div>
          </div>
        </div>
        {monthwiseRevenue.length > 0 ? (
          <div style={{ ...sectionCard, padding: 8, boxShadow: isDark ? "0 12px 24px rgba(0,0,0,0.28)" : "0 12px 26px rgba(15,23,42,0.08)" }}>
            <RevenueChart isDark={isDark} reports={trendsReports} />
          </div>
        ) : (
          <div style={{ ...sectionCard, padding: "28px 14px", textAlign: "center", color: sub, fontSize: 12 }}>
            Revenue data is not available for this dashboard.
          </div>
        )}
        <div style={{ ...sectionCard, padding: 6, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
          <div style={{ ...miniMetricCard, padding: "7px 8px", background: isDark ? "rgba(16,185,129,0.08)" : "rgba(16,185,129,0.07)" }}>
            <p style={{ margin: "0 0 3px", fontSize: 10, color: sub, textTransform: "uppercase", fontWeight: 700 }}>Paid Amount</p>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#10B981" }}>{formatCurrency(inv?.paidAmount ?? 0)}</p>
          </div>
          <div style={{ ...miniMetricCard, padding: "7px 8px", background: isDark ? "rgba(239,68,68,0.08)" : "rgba(239,68,68,0.07)" }}>
            <p style={{ margin: "0 0 3px", fontSize: 10, color: sub, textTransform: "uppercase", fontWeight: 700 }}>Due Amount</p>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#EF4444" }}>{formatCurrency(inv?.dueAmount ?? 0)}</p>
          </div>
        </div>
      </div>
    );
  }

  function renderContactsSection() {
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
    return (
      <div style={{ ...sectionCard, display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
          <p style={sectionTitle}>Follow Up Due & Leads</p>
          <span style={{ fontSize: 11, color: "#E97124", fontWeight: 700 }}>
            {effectiveActiveLeadPanelTab === "recentFollowUps" ? `${recentFollowUps.length} recent` : effectiveActiveLeadPanelTab === "followUpsDue" ? `${followUpsDueStats.items.reduce((sum, item) => sum + item.total, 0)} open` : `${myLeadStats.total} leads`}
          </span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${showRecentFollowUps ? 3 : 2}, minmax(0, 1fr))`, gap: 6, borderRadius: 16, padding: 4, background: isDark ? "rgba(255,255,255,0.04)" : "rgba(15,23,42,0.05)" }}>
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
          <div className="dashboard-scrollbar" style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 420, overflowY: "auto", paddingRight: 2 }}>
            {recentFollowUps.length > 0 ? (
              recentFollowUps.map((followUp: any) => (
                <button key={String(followUp?.id ?? `${followUp?.created_at}-${followUp?.title}`)} type="button" onClick={() => openFollowUpContactDetail(followUp)} style={{ ...rowItem, alignItems: "flex-start", textAlign: "left" }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {String(followUp?.title ?? "").trim() || String(followUp?.contact_name ?? "").trim() || String(followUp?.description ?? "").trim() || `Follow Up ${String(followUp?.id ?? "").slice(0, 8)}`}
                    </p>
                    <p style={{ margin: "3px 0 0", fontSize: 11, color: sub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {[String(followUp?.contact_name ?? "").trim(), String(followUp?.company_name ?? "").trim(), formatLabel(followUp?.follow_up_type), formatDashboardDate(followUp?.created_at)].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 700, padding: "3px 8px", borderRadius: 999, color: "#E97124", background: "rgba(233,113,36,0.10)", flexShrink: 0 }}>
                    Recent
                  </span>
                </button>
              ))
            ) : (
              <div style={{ ...rowItem, justifyContent: "center", color: sub, fontSize: 11 }}>No recent follow ups in the last 7 days.</div>
            )}
          </div>
        ) : effectiveActiveLeadPanelTab === "followUpsDue" ? (
          <>
            <div className="dashboard-scrollbar" style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2 }}>
              {followUpsDueStats.items.map((item) => (
                <button key={item.key} type="button" onClick={() => setActiveFollowUpDueTab(item.key)} style={pillTabButton(activeFollowUpDueTab === item.key, item.color)}>
                  {item.label} ({item.total})
                </button>
              ))}
            </div>
            <div className="dashboard-scrollbar" style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 420, overflowY: "auto", paddingRight: 2 }}>
              {followUpsDueStats.items.filter((item) => item.key === activeFollowUpDueTab).flatMap((item) =>
                item.ids.length > 0
                  ? item.ids.map((followUpId) => {
                      const followUpDetail = followUpDueMap.get(followUpId) ?? item.records.find((record: any) => String(record?.id ?? "") === followUpId);
                      return (
                        <button key={`${item.key}-${followUpId}`} type="button" onClick={() => openFollowUpContactDetail(followUpDetail)} style={{ ...rowItem, alignItems: "flex-start", textAlign: "left" }}>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {String(followUpDetail?.title ?? "").trim() || `Follow Up ${followUpId.slice(0, 8)}`}
                            </p>
                            <p style={{ margin: "3px 0 0", fontSize: 11, color: sub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {[String(followUpDetail?.description ?? "").trim(), followUpDetail?.next_follow_up_date ? new Date(followUpDetail.next_follow_up_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : ""].filter(Boolean).join(" · ") || `Follow Up ID ${followUpId.slice(0, 8)}`}
                            </p>
                          </div>
                          <span style={{ fontSize: 10, fontWeight: 700, padding: "3px 8px", borderRadius: 999, color: item.color, background: `${item.color}18`, flexShrink: 0 }}>
                            {item.label}
                          </span>
                        </button>
                      );
                    })
                  : [<div key={`${item.key}-empty`} style={{ ...rowItem, justifyContent: "center", color: sub, fontSize: 11 }}>No follow ups in this bucket right now.</div>],
              )}
            </div>
          </>
        ) : (
          <>
            <div className="dashboard-scrollbar" style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2 }}>
              {myLeadStats.items.map((item) => {
                const statusColor = LEAD_STATUS_COLORS[item.status as LeadStatusKey] ?? "#0EA5E9";
                return (
                  <button key={item.status} type="button" onClick={() => setActiveLeadStatusTab(item.status as LeadStatusKey)} style={pillTabButton(activeLeadStatusTab === item.status, statusColor)}>
                    {item.label} ({item.total})
                  </button>
                );
              })}
            </div>
            <div className="dashboard-scrollbar" style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 420, overflowY: "auto", paddingRight: 2 }}>
              {myLeadStats.items.filter((item) => item.status === activeLeadStatusTab).flatMap((item) => {
                const statusColor = LEAD_STATUS_COLORS[item.status as LeadStatusKey] ?? "#0EA5E9";
                const leadsToShow = item.leads && item.leads.length > 0
                  ? item.leads
                  : item.previewLeadIds.map((id) => ({ id, contact_name: null, company_name: null }));
                return leadsToShow.length > 0
                  ? leadsToShow.map((lead) => (
                      <button key={`${item.status}-${lead.id}`} type="button" onClick={() => openLeadDetail(lead.id)} style={{ ...rowItem, alignItems: "flex-start", textAlign: "left" }}>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {lead.contact_name?.trim() || `Lead ${lead.id.slice(0, 8)}`}
                          </p>
                          <p style={{ margin: "3px 0 0", fontSize: 11, color: sub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {[lead.company_name?.trim(), item.label].filter(Boolean).join(" · ") || `Lead ID ${lead.id.slice(0, 8)}`}
                          </p>
                        </div>
                        <span style={{ fontSize: 10, fontWeight: 700, padding: "3px 8px", borderRadius: 999, color: statusColor, background: `${statusColor}18`, flexShrink: 0 }}>
                          {item.label}
                        </span>
                      </button>
                    ))
                  : [<div key={`${item.status}-empty`} style={{ ...rowItem, justifyContent: "center", color: sub, fontSize: 11 }}>No lead preview available for {item.label}.</div>];
              })}
            </div>
          </>
        )}
      </div>
    );
  }

  function renderTasksOverviewSection() {
    return (
      <div style={{ display: "grid", gap: 12 }}>
        <div style={{ ...sectionCard, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <div style={{ ...miniMetricCard, padding: "8px 9px", minHeight: 60, display: "flex", flexDirection: "column", justifyContent: "center" }}>
            <p style={{ margin: "0 0 1px", fontSize: 8, color: sub, textTransform: "uppercase", fontWeight: 700, letterSpacing: 0.55 }}>Total Tasks</p>
            <p style={{ margin: "0 0 1px", fontSize: 11, color: text, fontWeight: 700, lineHeight: 1.15 }}>{summary?.tasks?.total ?? 0}</p>
            <p style={{ margin: 0, fontSize: 7.5, color: sub, lineHeight: 1.15 }}>{avgTaskHrs}h average completion</p>
          </div>
          <div style={{ ...miniMetricCard, padding: "8px 9px", minHeight: 60, display: "flex", flexDirection: "column", justifyContent: "center" }}>
            <p style={{ margin: "0 0 1px", fontSize: 8, color: sub, textTransform: "uppercase", fontWeight: 700, letterSpacing: 0.55 }}>At Risk</p>
            <p style={{ margin: "0 0 1px", fontSize: 11, color: "#F97316", fontWeight: 700, lineHeight: 1.15 }}>{summary?.tasks?.overdue ?? 0}</p>
            <p style={{ margin: 0, fontSize: 7.5, color: sub, lineHeight: 1.15 }}>Overdue tasks</p>
          </div>
        </div>
        <div style={sectionCard}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
            <p style={sectionTitle}>Tasks Overview</p>
            <span style={{ fontSize: 11, color: sub }}>By status</span>
          </div>
          <TasksVariablePieChart isDark={isDark} data={pipeline?.tasks} />
        </div>
      </div>
    );
  }

  function renderRecentActivitySection() {
    return (
      <div style={fullSectionCard}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 4px 4px", borderBottom: `1px solid ${cardBorder}`, marginBottom: "4px" }}>
          <p style={sectionTitle}>Recent Activity</p>
          <span style={{ fontSize: 10, color: sub, fontWeight: 600 }}>{recentActivities.length} updates</span>
        </div>
        <div className="dashboard-scrollbar" style={scrollBody}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {recentActivities.map((a: any, i: number) => (
              <div
                key={i}
                style={{ ...rowItem, cursor: "pointer" }}
                onClick={() => navigate(a.targetPath)}
              >
                <div style={{ width: 34, height: 34, borderRadius: "50%", background: `linear-gradient(135deg, ${mobileAccent}, ${mobileAccentDeep})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700, color: "#fff", flexShrink: 0 }}>
                  {a.avatar}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.name}</p>
                  <p style={{ margin: "3px 0 0", fontSize: 11, color: sub }}>{a.projectName ? `${a.projectName} · ` : ""}{a.desc}</p>
                  {a.description && <p style={{ margin: "3px 0 0", fontSize: 10, color: sub, opacity: 0.8, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.description}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  function renderRecentOrdersSection() {
    return (
      <div style={fullSectionCard}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 4px 4px", borderBottom: `1px solid ${cardBorder}`, marginBottom: "4px" }}>
          <p style={sectionTitle}>Recent Orders</p>
          <span style={{ fontSize: 10, color: sub, fontWeight: 600 }}>{ord?.pendingDispatchCount ?? 0} pending dispatch</span>
        </div>
        <div className="dashboard-scrollbar" style={scrollBody}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {recentOrders.length > 0 ? recentOrders.map((order: any, i: number) => (
              <div key={i} style={{ ...rowItem, cursor: "pointer" }} onClick={() => navigate(order.targetPath)}>
                <div style={{ width: 34, height: 34, borderRadius: "50%", background: `linear-gradient(135deg, ${mobileAccent}, ${mobileAccentDeep})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700, color: "#fff", flexShrink: 0 }}>
                  {order.avatar}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: text }}>{order.name}</p>
                  <p style={{ margin: "3px 0 0", fontSize: 11, color: sub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{order.desc}</p>
                </div>
              </div>
            )) : (
              <div style={{ ...rowItem, justifyContent: "center", color: sub, fontSize: 11 }}>
                No recent orders available.
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  function renderCommissioningOrdersSection() {
    const commissioningOrders = data?.summary?.commissioningOrders ?? [];
    const unpaidInvoiceCount = commissioningOrders.reduce((sum: number, order: any) => sum + Number(order?.unpaid_invoice_count ?? 0), 0);
    return (
      <div style={fullSectionCard}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 4px 4px", borderBottom: `1px solid ${cardBorder}`, marginBottom: "4px" }}>
          <p style={sectionTitle}>Commissioning Orders</p>
          <span style={{ fontSize: 10, color: sub, fontWeight: 600 }}>{unpaidInvoiceCount} unpaid</span>
        </div>
        <div className="dashboard-scrollbar" style={scrollBody}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {commissioningOrders.length > 0 ? commissioningOrders.map((order: any, i: number) => (
              <div
                key={i}
                style={{ ...rowItem, cursor: "pointer" }}
                onClick={() => {
                  const projectId = String(order.project_id ?? "");
                  navigate(projectId ? `/projects/${encodeURIComponent(projectId)}?tab=invoice` : "/projects");
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  {(() => {
                    const totalAmt = Number(order.total_amount ?? 0);
                    const paidAmt = Number(order.paid_amount ?? 0);
                    const dueAmt = Number(order.due_amount ?? 0);
                    const baseTotal = totalAmt > 0 ? totalAmt : paidAmt + dueAmt;
                    const paidPct = baseTotal > 0 ? Math.min(100, Math.max(0, (paidAmt / baseTotal) * 100)) : 0;
                    const unpaidPct = baseTotal > 0 ? Math.min(100, Math.max(0, (dueAmt / baseTotal) * 100)) : 0;
                    const orderLabel = order.po_number ?? order.so_code ?? "Order";
                    const projectLabel = order.project_name ?? "Project";
                    const invoices = Array.isArray(order.invoices) ? order.invoices : [];
                    return (
                      <>
                  <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: text }}>{projectLabel}</p>
                  <p style={{ margin: "3px 0 0", fontSize: 11, color: sub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {[orderLabel, order.so_code && order.so_code !== orderLabel ? `SO: ${order.so_code}` : ""].filter(Boolean).join(" · ") || "Commissioning order"}
                  </p>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 4 }}>
                    <span style={{ fontSize: 10, color: sub }}>₹{formatCurrency(order.total_amount)} total</span>
                    <span style={{ fontSize: 10, color: Number(order.due_amount ?? 0) > 0 ? "#EF4444" : "#10B981" }}>
                      {Math.round(paidPct)}% paid · {Math.round(unpaidPct)}% due
                    </span>
                  </div>
                  <div style={{ height: 4, borderRadius: 2, background: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)", marginTop: 4, overflow: "hidden" }}>
                    <div style={{ width: `${paidPct}%`, height: "100%", background: Number(order.due_amount ?? 0) > 0 ? "#EF4444" : "#10B981" }} />
                  </div>
                  {invoices.length > 0 ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 6 }}>
                      {invoices.slice(0, 3).map((invoice: any, invoiceIndex: number) => {
                        const invoiceStatus = getCommissioningInvoiceStatusLabel(invoice.status);
                        const isPaid = invoiceStatus === "paid";
                        const milestoneAmount = Number(invoice.advance_amount ?? invoice.paid_amount ?? 0);
                        const milestonePercent = getCommissioningInvoicePercent(invoice, totalAmt);
                        return (
                          <div key={invoice.id ?? invoice.pi_number ?? invoiceIndex} style={{ display: "flex", justifyContent: "space-between", gap: 8, borderRadius: 8, padding: "4px 6px", background: isDark ? "rgba(255,255,255,0.04)" : "rgba(15,23,42,0.04)" }}>
                            <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 10, fontWeight: 600, color: text }}>{invoice.pi_number ?? "Invoice"}</span>
                            <span style={{ flexShrink: 0, fontSize: 10, fontWeight: 600, color: isPaid ? "#10B981" : "#EF4444" }}>{milestonePercent}% · {formatCurrency(milestoneAmount)} · {invoiceStatus}</span>
                          </div>
                        );
                      })}
                    </div>
                  ) : null}
                      </>
                    );
                  })()}
                </div>
              </div>
            )) : (
              <div style={{ ...rowItem, justifyContent: "center", color: sub, fontSize: 11 }}>
                No commissioning orders available.
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  function renderProjectsByStageSection() {
    return (
      <div style={fullSectionCard}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 4px 4px", borderBottom: `1px solid ${cardBorder}`, marginBottom: "4px" }}>
          <p style={sectionTitle}>Projects by Stage</p>
          <span style={{ fontSize: 10, color: sub, fontWeight: 600 }}>{summary?.projects?.total ?? 0} total</span>
        </div>
        <div className="dashboard-scrollbar" style={{ ...scrollBody, padding: "2px 8px" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {(summary?.projects?.byStage ?? []).filter((s: any) => s.total > 0).map((stage: any, index: number) => {
              const pct = Math.round((stage.total / (summary.projects.total || 1)) * 100);
              return (
                <div key={stage.stage_name} onClick={() => navigate("/projects")} style={{ cursor: "pointer" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 6 }}>
                    <span style={{ fontSize: 11, color: sub, flex: 1 }}>{stage.stage_name}</span>
                    <span style={{ fontSize: 11, color: text, fontWeight: 700 }}>{stage.total}</span>
                  </div>
                  <div style={{ height: 8, borderRadius: 999, background: isDark ? "rgba(255,255,255,0.07)" : "rgba(15,23,42,0.06)", overflow: "hidden" }}>
                    <div style={{ width: `${pct}%`, height: "100%", borderRadius: 999, background: PROJECT_COLORS[index % PROJECT_COLORS.length] }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  function renderRecentTasksSection() {
    return (
      <div style={sectionCard}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 4px 4px", borderBottom: `1px solid ${cardBorder}`, marginBottom: "4px" }}>
          <p style={sectionTitle}>Recent Tasks</p>
          <span style={{ fontSize: 11, color: "#F97316", fontWeight: 700 }}>{summary?.tasks?.overdue ?? 0} overdue</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {recentTasks.map((task: any, i: number) => (
            <div key={i} style={{ ...rowItem, cursor: "pointer" }} onClick={() => navigate(task.targetPath)}>
              <div style={{ width: 34, height: 34, borderRadius: "50%", background: `linear-gradient(135deg, ${mobileAccent}, ${mobileAccentDeep})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700, color: "#fff", flexShrink: 0 }}>
                {task.avatar}
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{task.name}</p>
                <p style={{ margin: "3px 0 0", fontSize: 11, color: sub }}>{task.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  function renderTicketUpdatesSection() {
    return (
      <div style={fullSectionCard}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 4px 4px", borderBottom: `1px solid ${cardBorder}`, marginBottom: "4px" }}>
          <p style={sectionTitle}>Ticket Updates</p>
          <span style={{ fontSize: 10, color: mobileAccent, fontWeight: 700 }}>{ticketUpdates.length} tracked</span>
        </div>
        <div className="dashboard-scrollbar" style={scrollBody}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {ticketUpdates.map((u: any, i: number) => (
              <div key={u.id || i} style={{ ...rowItem, cursor: "pointer" }} onClick={() => openTicketDetail(u.raw)}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: u.dot ?? mobileAccent, flexShrink: 0 }} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{u.title}</p>
                  <p style={{ margin: "3px 0 0", fontSize: 11, color: sub }}>{u.desc}</p>
                </div>
                <span style={{ fontSize: 10, fontWeight: 700, padding: "3px 8px", borderRadius: 999, color: sub, background: isDark ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.06)", flexShrink: 0 }}>
                  {startCase(u.priority)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  function renderBusiestProjectsSection() {
    return (
      <div style={fullSectionCard}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 4px 4px", borderBottom: `1px solid ${cardBorder}`, marginBottom: "4px" }}>
          <p style={sectionTitle}>Busiest Projects</p>
          <span style={{ fontSize: 10, color: sub, fontWeight: 600 }}>{upcoming.length} tracked</span>
        </div>
        <div className="dashboard-scrollbar" style={scrollBody}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {upcoming.map((project: any, index: number) => (
              <div
                key={project.id ?? index}
                style={{ ...rowItem, flexDirection: "column", alignItems: "stretch", gap: 6, cursor: "pointer" }}
                onClick={() => project.id ? navigate(`/projects/${encodeURIComponent(project.id)}`) : navigate("/projects")}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: text, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {project.title}
                  </p>
                  <span style={{ fontSize: 10, fontWeight: 700, padding: "3px 8px", borderRadius: 999, color: project.activityCount === 0 ? "#10B981" : project.color, background: project.activityCount === 0 ? "rgba(16,185,129,0.12)" : `${project.color}18`, flexShrink: 0 }}>
                    {project.activityCount === 0 ? "No Activity" : `${project.activityCount} ${project.activityCount === 1 ? "activity" : "activities"}`}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: 11, color: sub }}>{project.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  function renderActiveSection() {
    switch (activeSection) {
      case "revenue": return renderRevenueSection();
      case "contacts": return renderContactsSection();
      case "tasksOverview": return renderTasksOverviewSection();
      case "recentActivity": return renderRecentActivitySection();
      case "recentOrders": return renderRecentOrdersSection();
      case "projectsByStage": return renderProjectsByStageSection();
      case "recentTasks": return renderRecentTasksSection();
      case "ticketUpdates": return renderTicketUpdatesSection();
      case "busiestProjects": return renderBusiestProjectsSection();
      case "commissioningOrders": return renderCommissioningOrdersSection();
      default: return null;
    }
  }

  return (
    <div style={{ minHeight: "100dvh", background: mobilePageBg, color: text, fontFamily: "'DM Sans','Segoe UI',sans-serif", width: "100%", boxSizing: "border-box", overflow: "visible", display: "flex", flexDirection: "column" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        .dashboard-scrollbar::-webkit-scrollbar { display: none; }
        .dashboard-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      {/* ── MOBILE HEADER ── */}
      <div style={{ background: mobilePageBg, padding: "7px 10px 4px", display: "grid", gap: 3, flex: "0 0 auto", flexShrink: 0 }}>
        <div style={{ width: "100%", maxWidth: 760, margin: "0 auto", display: "grid", gap: 3 }}>

          {/* KPI cards scroll */}
          <div className="dashboard-scrollbar" style={{ overflowX: "auto", overflowY: "hidden", paddingBottom: 2 }}>
            <div style={{ display: "flex", gap: 4, minWidth: "max-content" }}>
              {kpiCards.map((item) => (
                <button
                  key={item.label}
                  onClick={() => navigate(item.path)}
                  style={{ ...card, width: 158, minHeight: 76, padding: "8px 10px", cursor: "pointer", textAlign: "left", borderRadius: 12 }}
                >
                  <div style={{ display: "flex", alignItems: "stretch", justifyContent: "space-between", gap: 8 }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <p style={{ margin: "0 0 4px", fontSize: 8, fontWeight: 700, color: sub, textTransform: "uppercase", letterSpacing: 0.65 }}>{item.label}</p>
                      <p style={{ margin: 0, fontSize: 20, fontWeight: 700, color: text, lineHeight: 1 }}>{item.value}</p>
                    </div>
                    <div style={{ minWidth: 0, flex: 1.05, textAlign: "right", display: "flex", flexDirection: "column", justifyContent: "center", gap: 4 }}>
                      <span style={{ fontSize: 8.5, color: item.color, fontWeight: 700, lineHeight: 1.15 }}>{item.rightPrimary}</span>
                      <span style={{ fontSize: 8.5, color: sub, fontWeight: 600, lineHeight: 1.15 }}>{item.rightSecondary}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Finance cards scroll */}
          <div className="dashboard-scrollbar" style={{ overflowX: "auto", overflowY: "hidden", paddingBottom: 2 }}>
            <div style={{ display: "flex", gap: 4, minWidth: "max-content" }}>
              {financeCards.map((item) => (
                <div key={item.label} style={{ ...card, width: 158, minHeight: 60, padding: "8px 9px", display: "flex", alignItems: "center", gap: 14, borderRadius: 12 }}>
                  <div style={{ transform: "scale(0.72)", transformOrigin: "left center", width: 24, display: "flex", justifyContent: "center", flexShrink: 0, paddingLeft: "6px" }}>
                    <MiniPie segments={item.segments} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: "0 0 1px", fontSize: 8, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.55, color: sub }}>{item.label}</p>
                    <p style={{ margin: "0 0 1px", fontSize: 11, fontWeight: 700, color: item.color, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.value}</p>
                    <p style={{ margin: 0, fontSize: 7.5, color: sub, lineHeight: 1.15 }}>{item.subLabel}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section tabs scroll */}
          <div ref={navigationScrollRef} className="dashboard-scrollbar" style={{ overflowX: "auto", overflowY: "hidden", paddingBottom: 2 }}>
            <div style={{ display: "flex", gap: 4, minWidth: "max-content" }}>
              {sections.map((section) => {
                const active = activeSection === section.id;
                return (
                  <button
                    key={section.id}
                    ref={(node) => { sectionTabRefs.current[section.id] = node; }}
                    onClick={() => setActiveSection(section.id)}
                    style={{
                      border: `1px solid ${active ? mobileAccent : cardBorder}`,
                      background: active ? mobileAccentSoft : mobileCardBg,
                      color: active ? mobileAccent : text,
                      borderRadius: 12,
                      padding: "7px 11px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                      flexShrink: 0,
                      minHeight: 34,
                      boxShadow: active ? `0 4px 14px rgba(234,88,12,0.14)` : "none",
                      fontSize: 10,
                      fontWeight: 700,
                    }}
                  >
                    {section.short}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ── SECTION BODY ── */}
      <div style={{ flex: "0 0 auto", minHeight: "auto", maxHeight: "none", overflow: "visible", padding: "0 10px 6px" }}>
        <div style={{ ...card1, height: "auto", padding: 0, overflow: "visible", display: "flex", flexDirection: "column" }}>
          <div className="dashboard-scrollbar" style={{ flex: "0 0 auto", minHeight: "auto", overflowY: "visible", overflowX: "visible", padding: 10 }}>
            {renderActiveSection()}
          </div>
        </div>
      </div>
    </div>
  );
}
