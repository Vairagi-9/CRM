import { useEffect, useMemo, useState } from "react";
import { downloadFullReportExcel, downloadProjectReportExcel } from "@/utils/reportExcelExport";
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";
import {
  CalendarDays,
  Download,
  PencilLine,
  Plus,
  Search,
  Target,
  Trash2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Button from "@/components/common/Button";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import Input from "@/components/common/Input";
import Select from "@/components/common/Select";
import SidePanel from "@/components/common/SidePanel";
import Skeleton from "@/components/common/Skeleton";
import appToast from "@/components/common/toast";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  setReportsDeletingTargetId,
  setReportsProjectPage,
  setReportsProjectPageSize,
  setReportsProjectSearch,
  setReportsProjectSortBy,
  setReportsProjectSortOrder,
  setReportsProjectStatus,
  setReportsSelectedMonthNumber,
  setReportsSelectedProjectId,
  setReportsSelectedTargetId,
} from "@/store/reportSlice";
import {
  getReportExport,
  getReportProjectExport,
  useDeleteReportTargetMutation,
  useGetReportAchievementQuery,
  useGetReportMonthDetailQuery,
  useGetReportMonthsQuery,
  useGetReportProjectDetailQuery,
  useGetReportProjectExportQuery,
  useGetReportProjectSummaryQuery,
  useGetReportQuartersQuery,
  useGetReportTargetByIdQuery,
  useGetReportTargetsQuery,
  type ReportProjectSummaryRow,
  type ReportQuarter,
} from "@/services/operations/report/api";
import { getErrorMessage } from "@/services/api";

type ReportQuarterWithMetrics = ReportQuarter & {
  achieved_amount?: number;
  remaining_amount?: number;
  achievement_percent?: number;
  status?: "ahead" | "behind" | "achieved" | "in_progress";
};

const formatCurrency = (value: number | string) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(typeof value === "string" ? Number(value) : value);

const formatCompactCurrency = (value: number | string) => {
  const amount = typeof value === "string" ? Number(value) : value;
  return new Intl.NumberFormat("en-IN", {
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(amount);
};

const formatPercentage = (value: number | string) => `${Number(value).toFixed(1)}%`;

const normalizeStatusLabel = (value?: string | null) =>
  String(value ?? "on_track")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

const getStatusTone = (status?: string) => {
  if (status === "ahead" || status === "completed") {
    return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20";
  }
  if (status === "behind" || status === "not_started") {
    return "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/20";
  }
  if (status === "in_progress") {
    return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20";
  }
  return "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:border-blue-500/20";
};

const getProgressTone = (percentage: number) => {
  if (percentage >= 100) return "bg-emerald-500";
  if (percentage >= 75) return "bg-brand-500";
  if (percentage >= 40) return "bg-amber-500";
  return "bg-rose-500";
};

const getQuarterChipLabel = (quarter: ReportQuarterWithMetrics) => {
  const now = new Date();
  const currentDate = now.toISOString().slice(0, 10);

  if (quarter.start_date && quarter.end_date) {
    if (currentDate >= quarter.start_date && currentDate <= quarter.end_date) {
      return "Current";
    }
    if (currentDate < quarter.start_date) {
      return "Upcoming";
    }
  }

  return normalizeStatusLabel(quarter.status);
};

const getQuarterChipTone = (quarter: ReportQuarterWithMetrics) => {
  const now = new Date();
  const currentDate = now.toISOString().slice(0, 10);

  if (quarter.start_date && quarter.end_date) {
    if (currentDate >= quarter.start_date && currentDate <= quarter.end_date) {
      return "bg-brand-50 text-brand-700 border-brand-200 dark:bg-brand-500/10 dark:text-brand-300 dark:border-brand-500/20";
    }
    if (currentDate < quarter.start_date) {
      return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20";
    }
  }

  return getStatusTone(quarter.status);
};



const hasReportReadAccess = (
  currentUserRole: string | null | undefined,
  permissions: string[] | null | undefined,
) =>
  currentUserRole === "super_admin" ||
  permissions?.includes("*") ||
  permissions?.includes("report:read");

const canManageReportTargets = (currentUserRole: string | null | undefined) =>
  currentUserRole === "super_admin" || currentUserRole === "admin";

function ReportProjectDetailPanel({
  targetId,
  projectId,
  open,
  onClose,
}: {
  targetId?: string;
  projectId?: string | null;
  open: boolean;
  onClose: () => void;
}) {
  const { data, isLoading } = useGetReportProjectDetailQuery(targetId, projectId ?? undefined);
  const projectRemainingPercent = Number(data?.data.project.remaining_percent ?? 0);

  const chartOptions = useMemo<Highcharts.Options>(() => {
    const revenue = data?.data.monthly_revenue ?? [];
    return {
      chart: {
        type: "areaspline",
        backgroundColor: "transparent",
        height: 260,
        style: { fontFamily: "inherit" },
      },
      title: { text: undefined },
      credits: { enabled: false },
      accessibility: { enabled: false },
      legend: { enabled: false },
      xAxis: {
        categories: revenue.map((entry) => entry.month_label),
        lineColor: "rgba(148,163,184,0.18)",
        tickColor: "rgba(148,163,184,0.18)",
      },
      yAxis: {
        title: { text: undefined },
        gridLineColor: "rgba(148,163,184,0.12)",
        labels: {
          formatter() {
            return formatCompactCurrency(Number(this.value));
          },
        },
      },
      tooltip: {
        shared: true,
        backgroundColor: "#111827",
        borderWidth: 0,
        style: { color: "#f8fafc" },
      },
      series: [
        {
          type: "areaspline",
          data: revenue.map((entry) => Number(entry.invoice_total)),
          color: "#f97316",
          fillOpacity: 0.18,
        },
      ],
    };
  }, [data]);

  return (
    <SidePanel open={open} onClose={onClose} title="Project Detail">
      {isLoading ? (
        <div className="space-y-4">
          {/* <Skeleton className="h-20 rounded-2xl" /> */}
          {/* <Skeleton className="h-64 rounded-2xl" /> */}
        </div>
      ) : !data?.data ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 p-6 text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
          Select a project row to inspect its order value, advance received, and monthly revenue trend.
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-neutral-400">Project</p>
            <h3 className="mt-2 text-xl font-semibold text-neutral-900 dark:text-white">
              {data.data.project.project_name}
            </h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-neutral-50 p-4 dark:bg-neutral-900">
                <p className="text-xs text-neutral-500 dark:text-neutral-400">Order Value</p>
                <p className="mt-2 text-lg font-semibold text-neutral-900 dark:text-white">
                  {formatCurrency(data.data.project.order_total)}
                </p>
              </div>
              <div className="rounded-2xl bg-neutral-50 p-4 dark:bg-neutral-900">
                <p className="text-xs text-neutral-500 dark:text-neutral-400">Advance Billed</p>
                <p className="mt-2 text-lg font-semibold text-neutral-900 dark:text-white">
                  {formatCurrency(data.data.project.invoice_total)}
                </p>
              </div>
              <div className="rounded-2xl bg-neutral-50 p-4 dark:bg-neutral-900">
                <p className="text-xs text-neutral-500 dark:text-neutral-400">Collection Pending</p>
                <p className="mt-2 text-lg font-semibold text-neutral-900 dark:text-white">
                  {formatCurrency(data.data.project.remaining_amount)} ({formatPercentage(projectRemainingPercent)})
                </p>
                <span className={`mt-3 inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${getStatusTone(data.data.project.status)}`}>
                  {normalizeStatusLabel(data.data.project.status)}
                </span>
              </div>
              <div className="rounded-2xl bg-neutral-50 p-4 dark:bg-neutral-900">
                <p className="text-xs text-neutral-500 dark:text-neutral-400">Billing Progress</p>
                <p className="mt-2 text-lg font-semibold text-neutral-900 dark:text-white">
                  {formatPercentage(data.data.project.achievement_percent)}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-neutral-400">Monthly Revenue</p>
            <div className="mt-4">
              <HighchartsReact highcharts={Highcharts} options={chartOptions} />
            </div>
          </div>
        </div>
      )}
    </SidePanel>
  );
}

function ReportMonthDetailPanel({
  targetId,
  monthNumber,
  open,
  onClose,
}: {
  targetId?: string;
  monthNumber?: number | null;
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const { data, isLoading } = useGetReportMonthDetailQuery(targetId, monthNumber);
  const month = data?.data;
  const orderInvoices = month?.order_invoices ?? [];

  return (
    <SidePanel open={open} onClose={onClose} title="Month Detail">
      {isLoading ? (
        <div className="space-y-4">
          {/* <Skeleton className="h-24 rounded-2xl" /> */}
          {/* <Skeleton className="h-40 rounded-2xl" /> */}
        </div>
      ) : !month ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 p-6 text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
          Select a month row to inspect its target, achievement, and remaining amount.
        </div>
      ) : (
        <div className="rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-neutral-400">Month</p>
              <h3 className="mt-2 text-2xl font-semibold text-neutral-900 dark:text-white">
                {month.month_name}
              </h3>
              <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                {month.start_date} to {month.end_date}
              </p>
            </div>
            <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${getStatusTone(month.status)}`}>
              {normalizeStatusLabel(month.status)}
            </span>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-neutral-50 p-4 dark:bg-neutral-900">
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Orders Came</p>
              <p className="mt-2 text-lg font-semibold text-neutral-900 dark:text-white">
                {Number(month.order_count ?? 0)}
              </p>
            </div>
            <div className="rounded-2xl bg-neutral-50 p-4 dark:bg-neutral-900">
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Invoices Made</p>
              <p className="mt-2 text-lg font-semibold text-neutral-900 dark:text-white">
                {Number(month.invoice_count ?? 0)}
              </p>
            </div>
            <div className="rounded-2xl bg-neutral-50 p-4 dark:bg-neutral-900">
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Target</p>
              <p className="mt-2 text-lg font-semibold text-neutral-900 dark:text-white">
                {formatCurrency(month.target_amount)}
              </p>
            </div>
            <div className="rounded-2xl bg-neutral-50 p-4 dark:bg-neutral-900">
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Achieved</p>
              <p className="mt-2 text-lg font-semibold text-neutral-900 dark:text-white">
                {formatCurrency(month.achieved_amount ?? 0)}
              </p>
            </div>
            <div className="rounded-2xl bg-neutral-50 p-4 dark:bg-neutral-900">
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Collection Pending</p>
              <p className="mt-2 text-lg font-semibold text-neutral-900 dark:text-white">
                {formatCurrency(month.remaining_amount ?? 0)}
              </p>
            </div>
            <div className="rounded-2xl bg-neutral-50 p-4 dark:bg-neutral-900">
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Variance</p>
              <p className={`mt-2 text-lg font-semibold ${(month.variance_amount ?? 0) > 0 ? "text-green-600 dark:text-green-400" : (month.variance_amount ?? 0) < 0 ? "text-rose-600 dark:text-rose-400" : "text-neutral-900 dark:text-white"}`}>
                {formatCurrency(month.variance_amount ?? 0)}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-neutral-400">
              Order-wise Invoices
            </p>
            {orderInvoices.length === 0 ? (
              <div className="mt-3 rounded-2xl border border-dashed border-neutral-300 p-4 text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
                No orders or invoices found for this month.
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                {orderInvoices.map((order, orderIndex) => (
                  <div
                    key={order.order_id ?? order.project_id ?? `${order.po_number ?? "order"}-${orderIndex}`}
                    role={order.order_id ? "button" : undefined}
                    tabIndex={order.order_id ? 0 : undefined}
                    onClick={() => {
                      if (order.order_id) navigate(`/order/${order.order_id}`);
                    }}
                    onKeyDown={(event) => {
                      if (!order.order_id) return;
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        navigate(`/order/${order.order_id}`);
                      }
                    }}
                    className={`rounded-2xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-900 ${
                      order.order_id ? "cursor-pointer transition-colors hover:bg-brand-50/50 dark:hover:bg-brand-500/10" : ""
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                          {order.po_number ?? order.project_name ?? "Order"}
                        </p>
                        {order.project_name ? (
                          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                            {order.project_name}
                          </p>
                        ) : null}
                      </div>
                      <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-neutral-600 dark:bg-neutral-950 dark:text-neutral-300">
                        {order.invoices.length} invoice{order.invoices.length === 1 ? "" : "s"}
                      </span>
                    </div>

                    {order.invoices.length === 0 ? (
                      <p className="mt-3 rounded-xl bg-white px-3 py-2 text-sm text-neutral-500 dark:bg-neutral-950 dark:text-neutral-400">
                        No invoices made for this order in this month.
                      </p>
                    ) : (
                      <div className="mt-3 space-y-2">
                        {order.invoices.map((invoice, invoiceIndex) => (
                          <div
                            key={invoice.invoice_id ?? `${invoice.pi_number ?? "invoice"}-${invoiceIndex}`}
                            role={invoice.invoice_id ? "button" : undefined}
                            tabIndex={invoice.invoice_id ? 0 : undefined}
                            onClick={(event) => {
                              event.stopPropagation();
                              if (invoice.invoice_id) navigate(`/invoices/${invoice.invoice_id}/pdf`);
                            }}
                            onKeyDown={(event) => {
                              if (!invoice.invoice_id) return;
                              if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                event.stopPropagation();
                                navigate(`/invoices/${invoice.invoice_id}/pdf`);
                              }
                            }}
                            className={`flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white px-3 py-2 dark:bg-neutral-950 ${
                              invoice.invoice_id ? "cursor-pointer transition-colors hover:bg-brand-50 dark:hover:bg-brand-500/10" : ""
                            }`}
                          >
                            <div>
                              <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                                {invoice.pi_number ?? "Invoice"}
                              </p>
                              <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                                Remaining {formatPercentage(invoice.remaining_percent ?? 0)}
                              </p>
                            </div>
                            <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${getStatusTone(invoice.status ?? undefined)}`}>
                              {normalizeStatusLabel(invoice.status)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </SidePanel>
  );
}

const EmptyState = ({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) => (
  <div className="rounded-[28px] border border-dashed border-neutral-300 bg-white p-10 text-center shadow-sm dark:border-neutral-700 dark:bg-neutral-950">
    <p className="text-lg font-semibold text-neutral-900 dark:text-white">{title}</p>
    <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">{description}</p>
    {action ? <div className="mt-5">{action}</div> : null}
  </div>
);

export default function ReportsPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const currentUserRole = useAppSelector((state) => state.auth.user?.role ?? null);
  const permissions = useAppSelector((state) => state.auth.permissions);
  const {
    selectedTargetId,
    selectedMonthNumber,
    deletingTargetId,
    projectPage,
    projectPageSize,
    projectSearch,
    projectStatus,
    projectSortBy,
    projectSortOrder,
    selectedProjectId,
  } = useAppSelector((state) => state.reports);
  const [projectSearchInput, setProjectSearchInput] = useState(projectSearch);
  const [isDownloadingFullReport, setIsDownloadingFullReport] = useState(false);
  const [isDownloadingProjectReport, setIsDownloadingProjectReport] = useState(false);
  const canReadReports = hasReportReadAccess(currentUserRole, permissions);
  const canManageReports = canManageReportTargets(currentUserRole);

  const { data: targetsData, isLoading: targetsLoading } = useGetReportTargetsQuery();
  const targets = useMemo(() => targetsData?.data ?? [], [targetsData?.data]);

  useEffect(() => {
    if (!selectedTargetId && targets.length > 0) {
      const preferred = targets.find((target) => target.is_active) ?? targets[0];
      dispatch(setReportsSelectedTargetId(preferred.id));
    }
  }, [dispatch, selectedTargetId, targets]);

  useEffect(() => {
    setProjectSearchInput(projectSearch);
  }, [projectSearch]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      if (projectSearchInput !== projectSearch) {
        dispatch(setReportsProjectSearch(projectSearchInput));
        dispatch(setReportsProjectPage(1));
      }
    }, 400);

    return () => window.clearTimeout(timeoutId);
  }, [dispatch, projectSearch, projectSearchInput]);

  const reportTargetId = canReadReports ? (selectedTargetId || undefined) : undefined;

  const { data: targetDetailData, isLoading: targetDetailLoading } = useGetReportTargetByIdQuery(reportTargetId);
  const { data: monthsData, isLoading: monthsLoading } = useGetReportMonthsQuery(reportTargetId);
  const { data: quartersData, isLoading: quartersLoading } = useGetReportQuartersQuery(reportTargetId);
  const { data: achievementData, isLoading: achievementLoading } = useGetReportAchievementQuery(reportTargetId);
  const { data: projectsData, isLoading: projectsLoading } = useGetReportProjectSummaryQuery(reportTargetId, {
    page: projectPage,
    limit: projectPageSize,
    search: projectSearch.trim() || undefined,
    status: projectStatus || undefined,
    sortBy: projectSortBy,
    sortOrder: projectSortOrder,
  });
  const { data: allProjectsData } = useGetReportProjectExportQuery(reportTargetId, {
    search: projectSearch.trim() || undefined,
    status: projectStatus || undefined,
    sortBy: projectSortBy,
    sortOrder: projectSortOrder,
  });
  const deleteTargetMutation = useDeleteReportTargetMutation();

  const selectedTarget = targetDetailData?.data ?? null;
  const yearSummary = achievementData?.data.year ?? null;
  const months = useMemo(
    () => achievementData?.data.months ?? monthsData?.data ?? [],
    [achievementData?.data.months, monthsData?.data],
  );
  const quarters = achievementData?.data.quarters ?? quartersData?.data ?? [];
  const projectRows = projectsData?.data.projects ?? [];
  const allProjectRows = allProjectsData?.data.projects ?? projectRows;
  const projectPagination = projectsData?.meta?.pagination;
  const hasTargets = targets.length > 0;
  const pageLoading = targetsLoading || (selectedTargetId && (targetDetailLoading || achievementLoading));

  const targetOptions = useMemo(
    () =>
      targets.map((target) => ({
        value: target.id,
        label: `${target.report_year} (${target.is_active ? "FY" : "Inactive"})`,
      })),
    [targets],
  );

  const monthChartOptions = useMemo<Highcharts.Options>(() => ({
    chart: {
      type: "column",
      backgroundColor: "transparent",
      height: 320,
      style: { fontFamily: "inherit" },
    },
    title: { text: undefined },
    credits: { enabled: false },
    accessibility: { enabled: false },
    xAxis: {
      categories: months.map((month) => month.month_name ?? `M${month.month_number}`),
      lineColor: "rgba(148,163,184,0.18)",
      tickColor: "rgba(148,163,184,0.18)",
    },
    yAxis: {
      title: { text: undefined },
      gridLineColor: "rgba(148,163,184,0.12)",
      labels: {
        formatter() {
          return formatCompactCurrency(Number(this.value));
        },
      },
    },
    legend: {
      itemStyle: { color: "#64748b", fontWeight: "500" },
    },
    tooltip: {
      shared: true,
      backgroundColor: "#111827",
      borderWidth: 0,
      style: { color: "#f8fafc" },
    },
    plotOptions: {
      column: {
        borderRadius: 6,
        pointPadding: 0.12,
      },
    },
    series: [
      {
        type: "column",
        name: "Target",
        color: "#cbd5e1",
        data: months.map((month) => Number(month.target_amount ?? 0)),
      },
      {
        type: "column",
        name: "Achieved",
        color: "#2563eb",
        data: months.map((month) => Number(month.achieved_amount ?? 0)),
      },
    ],
  }), [months]);

  const handleDeleteTarget = async () => {
    if (!selectedTargetId || !canManageReports) return;

    try {
      await deleteTargetMutation.mutateAsync(selectedTargetId);
      dispatch(setReportsDeletingTargetId(null));
      dispatch(setReportsSelectedTargetId(""));
      dispatch(setReportsSelectedMonthNumber(null));
      dispatch(setReportsSelectedProjectId(null));
      dispatch(setReportsProjectPage(1));
    } catch {
      // handled in mutation
    }
  };

  const handleDownloadFullReport = async () => {
    if (!selectedTargetId) return;

    setIsDownloadingFullReport(true);

    try {
      const response = await getReportExport(selectedTargetId, {
        search: projectSearch.trim() || undefined,
        status: projectStatus || undefined,
        sortBy: projectSortBy,
        sortOrder: projectSortOrder,
      });

      await downloadFullReportExcel({
        target: response.data.target,
        achievement: response.data.achievement,
        projects: response.data.projects,
        filters: {
          search: projectSearch || "All",
          status: projectStatus || "All",
          sortBy: projectSortBy,
          sortOrder: projectSortOrder,
        },
      });
      appToast.success("Full report downloaded.");
    } catch (error) {
      appToast.error(getErrorMessage(error));
    } finally {
      setIsDownloadingFullReport(false);
    }
  };

  const handleDownloadProjectReport = async () => {
    if (!selectedTargetId) return;

    setIsDownloadingProjectReport(true);

    try {
      const response = await getReportProjectExport(selectedTargetId, {
        search: projectSearch.trim() || undefined,
        status: projectStatus || undefined,
        sortBy: projectSortBy,
        sortOrder: projectSortOrder,
      });

      await downloadProjectReportExcel({
        target: response.data.target,
        projects: response.data.projects,
        filters: {
          search: projectSearch || "All",
          status: projectStatus || "All",
          sortBy: projectSortBy,
          sortOrder: projectSortOrder,
        },
      });
      appToast.success("Project revenue report downloaded.");
    } catch (error) {
      appToast.error(getErrorMessage(error));
    } finally {
      setIsDownloadingProjectReport(false);
    }
  };

  if (!canReadReports) {
    return (
      <div className="min-h-full space-y-6 pb-4 md:pb-6">
        <EmptyState
          title="Report access is restricted"
          description="Only super admin or users with report:read permission can access this module."
        />
      </div>
    );
  }

  return (
    <div className="min-h-full space-y-6 pb-4 md:pb-6">
      <section className="rounded-[28px] border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-950 md:p-6">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
            <div className="max-w-3xl space-y-2">
              <h1 className="text-2xl font-semibold text-neutral-900 dark:text-white md:text-3xl">
                Financial Report & Target Achievement
              </h1>
              <p className="text-sm text-neutral-500 dark:text-neutral-400 md:text-base">
                Track target vs achievement from orders and invoices with a quarter-wise, month-wise, and project-wise reporting flow based on actual advance received.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:min-w-[420px]">
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50/80 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900/70">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
                  Report Target
                </p>
                <p className="mt-1 text-lg font-semibold text-neutral-900 dark:text-white">
                  {selectedTarget?.report_name ?? "No target selected"}
                </p>
              </div>
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50/80 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900/70">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
                  Active Financial Year
                </p>
                <p className="mt-1 text-lg font-semibold text-neutral-900 dark:text-white">
                  {selectedTarget?.report_year ?? "No target selected"}
                </p>
              </div>
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50/80 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900/70 sm:col-span-2 xl:col-span-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
                  Target Status
                </p>
                <p className="mt-1 text-lg font-semibold text-neutral-900 dark:text-white">
                  {selectedTarget ? (selectedTarget.is_active ? "Active" : "Inactive") : "Not configured"}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[24px] border border-neutral-200 bg-neutral-50/80 p-4 dark:border-neutral-800 dark:bg-neutral-900/70">
            <div className="grid gap-4 xl:grid-cols-[minmax(260px,320px)_minmax(0,1fr)] xl:items-end">
              <div>
                <Select
                  label="Financial Year"
                  className="h-11 rounded-xl"
                  value={selectedTargetId}
                  options={targetOptions.length ? targetOptions : [{ label: "No targets available", value: "" }]}
                  onChange={(event) => {
                    dispatch(setReportsSelectedTargetId(event.target.value));
                    dispatch(setReportsSelectedMonthNumber(null));
                    dispatch(setReportsSelectedProjectId(null));
                    dispatch(setReportsProjectPage(1));
                  }}
                />
              </div>
              <div className="flex flex-wrap items-center gap-2 xl:justify-end">
                <Button
                  type="button"
                  variant="primary"
                  className="btn-primary h-11 rounded-xl px-4 text-white"
                  onClick={() => navigate("/reports/targets/new")}
                  disabled={!canManageReports}
                >
                  <Plus className="h-4 w-4" />
                  New Target
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  className="h-11 rounded-xl px-4"
                  onClick={() => selectedTargetId && navigate(`/reports/targets/${selectedTargetId}/edit`)}
                  disabled={!selectedTargetId || !canManageReports}
                >
                  <PencilLine className="h-4 w-4" />
                  Update Target
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  className="btn-primary h-11 rounded-xl px-4 text-white"
                  onClick={handleDownloadFullReport}
                  disabled={!selectedTarget || !yearSummary || isDownloadingFullReport}
                >
                  <Download className="h-4 w-4" />
                  {isDownloadingFullReport ? "Preparing Report..." : "Download Report"}
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  className="h-11 rounded-xl px-4"
                  onClick={() => dispatch(setReportsDeletingTargetId(selectedTargetId || null))}
                  disabled={!selectedTarget || !canManageReports}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {!hasTargets && !targetsLoading ? (
        <>
          <section className="overflow-hidden rounded-[28px] border border-brand-100 bg-gradient-to-r from-brand-50/60 via-white to-sky-50/70 p-5 shadow-sm dark:border-brand-500/10 dark:from-brand-500/5 dark:via-neutral-950 dark:to-sky-500/5 md:p-6">
            <div className="grid gap-5 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
              <div className="flex gap-4 rounded-[24px] border border-white/70 bg-white/85 p-5 backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/70">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
                  <Target className="h-6 w-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-neutral-400">
                    Yearly Target
                  </p>
                  <h2 className="mt-2 text-3xl font-semibold text-neutral-900 dark:text-white">
                    Create Your First FY Target
                  </h2>
                  <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
                    Start by setting the annual target. Then configure quarter and month allocations exactly the way your backend expects.
                  </p>
                  <div className="mt-4 inline-flex rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 dark:border-brand-500/20 dark:bg-brand-500/10 dark:text-brand-300">
                    Year target updates flow into quarter and month planning
                  </div>
                </div>
              </div>

              <div className="rounded-[24px] border border-white/70 bg-white/85 p-5 backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/70">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-neutral-400">Setup Flow</p>
                <div className="mt-4 grid gap-3 md:grid-cols-3">
                  {[
                    { step: "1", title: "Create FY target" },
                    { step: "2", title: "Set quarter & months" },
                    { step: "3", title: "Review reporting" },
                  ].map((item) => (
                    <div
                      key={item.step}
                      className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-900"
                    >
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-brand-500 text-sm font-semibold text-white">
                        {item.step}
                      </span>
                      <p className="mt-3 text-sm font-semibold text-neutral-900 dark:text-white">{item.title}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-5">
                  <Button
                    type="button"
                    variant="primary"
                    className="btn-primary h-11 rounded-xl px-5 text-white"
                    onClick={() => navigate("/reports/targets/new")}
                    disabled={!canManageReports}
                  >
                    <Plus className="h-4 w-4" />
                    Create First Target
                  </Button>
                </div>
              </div>
            </div>
          </section>

        </>
      ) : pageLoading ? (
        <div className="space-y-6">
          <Skeleton className="h-36 rounded-[28px]" />
          <div className="grid gap-4 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-56 rounded-[28px]" />
            ))}
          </div>
          <Skeleton className="h-[420px] rounded-[28px]" />
          <Skeleton className="h-[320px] rounded-[28px]" />
        </div>
      ) : selectedTarget && yearSummary ? (
        <>
          <section className="overflow-hidden rounded-[28px] border border-brand-100 bg-gradient-to-r from-brand-50/60 via-white to-sky-50/80 p-5 shadow-sm dark:border-brand-500/10 dark:from-brand-500/5 dark:via-neutral-950 dark:to-sky-500/5 md:p-6">
            <div className="grid gap-5 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
              <div className="flex gap-4 rounded-[24px] border border-white/70 bg-white/80 p-5 backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/70">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
                  <Target className="h-6 w-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-neutral-400">
                    Yearly Target
                  </p>
                  <div className="mt-2 flex flex-wrap items-end gap-3">
                    <h2 className="text-3xl font-semibold text-neutral-900 dark:text-white">
                      {formatCurrency(yearSummary.target_amount)}
                    </h2>
                    <span className="text-sm font-medium text-neutral-500 dark:text-neutral-400">
                      {selectedTarget.report_year}
                    </span>
                  </div>
                  <div className="mt-4 inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
                    Update target values and they will reflect across quarter and month allocations
                  </div>
                </div>
              </div>

              <div className="rounded-[24px] border border-white/70 bg-white/80 p-5 backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/70">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-neutral-400">FY Progress</p>
                    <div className="mt-2 flex flex-wrap items-end gap-2">
                      <h2 className="text-3xl font-semibold text-neutral-900 dark:text-white">
                        {formatCurrency(yearSummary.achieved_amount)}
                      </h2>
                      <span className="pb-1 text-sm text-neutral-500 dark:text-neutral-400">
                        / {formatCurrency(yearSummary.target_amount)}
                      </span>
                    </div>
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-sm font-semibold ${getStatusTone(yearSummary.status)}`}>
                    {formatPercentage(yearSummary.achievement_percent)} Achieved
                  </span>
                </div>

                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                    <span>Progress</span>
                    <span>{normalizeStatusLabel(yearSummary.status)}</span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                    <div
                      className={`h-full rounded-full ${getProgressTone(Number(yearSummary.achievement_percent))}`}
                      style={{ width: `${Math.min(100, Math.max(0, Number(yearSummary.achievement_percent)))}%` }}
                    />
                  </div>
                </div>

                <div className="mt-5 grid gap-3 md:grid-cols-3">
                  <div className="rounded-2xl bg-neutral-50 p-3 dark:bg-neutral-900">
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">Collection Pending</p>
                    <p className="mt-2 text-lg font-semibold text-neutral-900 dark:text-white">
                      {formatCurrency(yearSummary.remaining_amount ?? 0)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-neutral-50 p-3 dark:bg-neutral-900">
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">Variance</p>
                    <p className={`mt-2 text-lg font-semibold ${Number(yearSummary.variance_amount) > 0 ? "text-green-600 dark:text-green-400" : Number(yearSummary.variance_amount) < 0 ? "text-rose-600 dark:text-rose-400" : "text-neutral-900 dark:text-white"}`}>
                      {formatCurrency(yearSummary.variance_amount)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-neutral-50 p-3 dark:bg-neutral-900">
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">Status</p>
                    <p className="mt-2 text-lg font-semibold text-neutral-900 dark:text-white">
                      {normalizeStatusLabel(yearSummary.status)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="grid gap-4 xl:grid-cols-4">
            {quartersLoading
              ? Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-56 rounded-[28px]" />)
              : quarters.map((quarter) => {
                  const percentage = Number(quarter.achievement_percent ?? 0);
                  return (
                    <article
                      key={quarter.id}
                      className="rounded-[28px] border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-950"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-lg font-semibold text-neutral-900 dark:text-white">
                            Q{quarter.quarter_number}
                          </h3>
                          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                            {quarter.start_date} to {quarter.end_date}
                          </p>
                        </div>
                        <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${getQuarterChipTone(quarter)}`}>
                          {getQuarterChipLabel(quarter)}
                        </span>
                      </div>

                      <div className="mt-5 grid gap-3">
                        <div className="flex items-center justify-between gap-3 rounded-2xl bg-neutral-50 p-3 dark:bg-neutral-900">
                          <span className="text-sm text-neutral-500 dark:text-neutral-400">Target</span>
                          <span className="text-base font-semibold text-neutral-900 dark:text-white">
                            {formatCurrency(quarter.target_amount)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-3 rounded-2xl bg-neutral-50 p-3 dark:bg-neutral-900">
                          <span className="text-sm text-neutral-500 dark:text-neutral-400">Achieved</span>
                          <span className="text-base font-semibold text-neutral-900 dark:text-white">
                            {formatCurrency(quarter.achieved_amount ?? 0)}
                          </span>
                        </div>
                      </div>

                      <div className="mt-5">
                        <div className="mb-2 flex items-center justify-between text-xs">
                          <span className="font-semibold text-neutral-700 dark:text-neutral-200">
                            Progress
                          </span>
                          <span className="font-semibold text-neutral-700 dark:text-neutral-200">
                            {formatPercentage(percentage)}
                          </span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                          <div
                            className={`h-full rounded-full ${getProgressTone(percentage)}`}
                            style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
                          />
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-3">
                        <span className="text-sm text-neutral-500 dark:text-neutral-400">
                          Collection Pending {formatCurrency(quarter.remaining_amount ?? 0)}
                        </span>
                        <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusTone(quarter.status)}`}>
                          {normalizeStatusLabel(quarter.status)}
                        </span>
                      </div>
                    </article>
                  );
                })}
          </section>

          <section className="rounded-[28px] border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 px-5 py-4 dark:border-neutral-800 md:px-6">
              <div>
                <h2 className="text-xl font-semibold text-neutral-900 dark:text-white">
                  Monthly Breakdown ({selectedTarget.report_year})
                </h2>
                <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                  Detailed month-wise target vs advance received tracking.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-2 text-sm shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
                <CalendarDays className="h-4 w-4 text-brand-500" />
                <span className="text-neutral-600 dark:text-neutral-300">Live monthly revenue</span>
              </div>
            </div>

            <div className="border-b border-neutral-200 px-4 py-4 dark:border-neutral-800 md:px-6">
              <HighchartsReact highcharts={Highcharts} options={monthChartOptions} />
            </div>

            {monthsLoading ? (
              <div className="space-y-3 p-5 md:p-6">
                {Array.from({ length: 6 }).map((_, index) => (
                  <Skeleton key={index} className="h-14 rounded-2xl" />
                ))}
              </div>
            ) : months.length === 0 ? (
              <div className="p-5 md:p-6">
                <EmptyState
                  title="No monthly report data available"
                  description="Configure the target allocation first. Month-wise achievement will load from the report APIs."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="border-b border-neutral-200 bg-neutral-50/80 dark:border-neutral-800 dark:bg-neutral-900/70">
                    <tr className="text-left text-xs font-semibold uppercase tracking-[0.16em] text-neutral-500 dark:text-neutral-400">
                      <th className="px-5 py-4 md:px-6">Month</th>
                      <th className="px-5 py-4 md:px-6">Target</th>
                      <th className="px-5 py-4 md:px-6">Received</th>
                      <th className="px-5 py-4 md:px-6">vs Target</th>
                      <th className="px-5 py-4 md:px-6">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {months.map((month) => {
                      const percentage = Number(month.achievement_percent ?? 0);
                      return (
                        <tr
                          key={month.id}
                          role="button"
                          tabIndex={0}
                          className={`border-b border-neutral-200 transition-colors hover:bg-brand-50/40 dark:border-neutral-800 dark:hover:bg-brand-500/5 ${selectedMonthNumber === month.month_number ? "bg-brand-50/70 dark:bg-brand-500/10" : ""}`}
                          onClick={() => dispatch(setReportsSelectedMonthNumber(month.month_number ?? null))}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              dispatch(setReportsSelectedMonthNumber(month.month_number ?? null));
                            }
                          }}
                        >
                          <td className="px-5 py-4 md:px-6">
                            <div className="font-semibold text-neutral-900 dark:text-white">
                              {month.month_name}
                            </div>
                            <div className="text-xs text-neutral-500 dark:text-neutral-400">
                              Month {month.month_number}
                            </div>
                          </td>
                          <td className="px-5 py-4 font-semibold text-neutral-900 dark:text-white md:px-6">
                            {formatCurrency(month.target_amount)}
                          </td>
                          <td className="px-5 py-4 font-semibold text-neutral-900 dark:text-white md:px-6">
                            {formatCurrency(month.achieved_amount ?? 0)}
                          </td>
                          <td className="px-5 py-4 md:px-6">
                            <div className="flex min-w-[180px] items-center gap-3">
                              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                                <div
                                  className={`h-full rounded-full ${getProgressTone(percentage)}`}
                                  style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
                                />
                              </div>
                              <span className="font-semibold text-neutral-700 dark:text-neutral-200">
                                {formatPercentage(percentage)}
                              </span>
                            </div>
                          </td>
                          <td className="px-5 py-4 md:px-6">
                            <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${getStatusTone(month.status)}`}>
                              {normalizeStatusLabel(month.status)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="bg-neutral-50/80 text-sm font-semibold dark:bg-neutral-900/70">
                      <td className="px-5 py-4 text-neutral-900 dark:text-white md:px-6">Total / Avg</td>
                      <td className="px-5 py-4 text-neutral-900 dark:text-white md:px-6">
                        {formatCurrency(yearSummary.target_amount)}
                      </td>
                      <td className="px-5 py-4 text-neutral-900 dark:text-white md:px-6">
                        {formatCurrency(yearSummary.achieved_amount)}
                      </td>
                      <td className="px-5 py-4 text-neutral-900 dark:text-white md:px-6">
                        {formatPercentage(yearSummary.achievement_percent)}
                      </td>
                      <td className="px-5 py-4 md:px-6">
                        <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${getStatusTone(yearSummary.status)}`}>
                          {normalizeStatusLabel(yearSummary.status)}
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="rounded-[28px] border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 px-5 py-4 dark:border-neutral-800 md:px-6">
              <div>
                <h2 className="text-xl font-semibold text-neutral-900 dark:text-white">
                  Project-wise Revenue & Billing Status
                </h2>
                <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                  Review how each project contributes through received advance and how much remains against the total order value.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="min-w-[260px]">
                  <Input
                    value={projectSearchInput}
                    onChange={(event) => {
                      setProjectSearchInput(event.target.value);
                    }}
                    placeholder="Search projects..."
                    startIcon={<Search className="h-4 w-4" />}
                    className="h-10 rounded-xl"
                  />
                </div>
                <div className="min-w-[180px]">
                  <Select
                    value={projectStatus}
                    options={[
                      { label: "All Statuses", value: "" },
                      { label: "Not Started", value: "not_started" },
                      { label: "In Progress", value: "in_progress" },
                      { label: "Completed", value: "completed" },
                    ]}
                    onChange={(event) => {
                      dispatch(setReportsProjectStatus(event.target.value));
                      dispatch(setReportsProjectPage(1));
                    }}
                  />
                </div>
                <div className="min-w-[180px]">
                  <Select
                    value={projectSortBy}
                    options={[
                      { label: "Sort: Achievement", value: "achievement_percent" },
                      { label: "Sort: Project Name", value: "project_name" },
                      { label: "Sort: Order Amount", value: "order_total" },
                      { label: "Sort: Received Amount", value: "invoice_total" },
                      { label: "Sort: Collection Pending", value: "remaining_amount" },
                      { label: "Sort: Status", value: "status" },
                    ]}
                    onChange={(event) => {
                      dispatch(setReportsProjectSortBy(event.target.value));
                      dispatch(setReportsProjectPage(1));
                    }}
                  />
                </div>
                <div className="min-w-[150px]">
                  <Select
                    value={projectSortOrder}
                    options={[
                      { label: "Descending", value: "desc" },
                      { label: "Ascending", value: "asc" },
                    ]}
                    onChange={(event) => {
                      dispatch(setReportsProjectSortOrder(event.target.value as "asc" | "desc"));
                      dispatch(setReportsProjectPage(1));
                    }}
                  />
                </div>
                <div className="min-w-[130px]">
                  <Select
                    value={String(projectPageSize)}
                    options={[
                      { label: "10 / page", value: "10" },
                      { label: "25 / page", value: "25" },
                      { label: "50 / page", value: "50" },
                      { label: "100 / page", value: "100" },
                    ]}
                    onChange={(event) => {
                      dispatch(setReportsProjectPageSize(Number(event.target.value)));
                      dispatch(setReportsProjectPage(1));
                    }}
                  />
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  className="h-10 rounded-xl px-4"
                  onClick={handleDownloadProjectReport}
                  disabled={!selectedTarget || isDownloadingProjectReport}
                >
                  <Download className="h-4 w-4" />
                  {isDownloadingProjectReport ? "Preparing Export..." : "Export"}
                </Button>
              </div>
            </div>

            {projectsLoading ? (
              <div className="space-y-3 p-5 md:p-6">
                {Array.from({ length: 4 }).map((_, index) => (
                  <Skeleton key={index} className="h-20 rounded-2xl" />
                ))}
              </div>
            ) : projectRows.length === 0 ? (
              <div className="p-5 md:p-6">
                <EmptyState
                  title="No project realization data found"
                  description="Projects appear here once orders and invoices are linked to the selected target year."
                />
              </div>
            ) : (
              <div className="max-h-[720px] overflow-auto">
                <table className="min-w-full text-sm">
                  <thead className="sticky top-0 z-10 border-b border-neutral-200 bg-neutral-50/95 backdrop-blur dark:border-neutral-800 dark:bg-neutral-900/95">
                    <tr className="text-left text-xs font-semibold uppercase tracking-[0.16em] text-neutral-500 dark:text-neutral-400">
                      <th className="px-5 py-4 md:px-6">Project Name</th>
                      <th className="px-5 py-4 md:px-6">Order Amount</th>
                      <th className="px-5 py-4 md:px-6">Advance Billed</th>
                      <th className="px-5 py-4 md:px-6">Billing Progress</th>
                      <th className="px-5 py-4 md:px-6">Collection Pending</th>
                      <th className="px-5 py-4 md:px-6">Contribution to FY</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projectRows.map((project: ReportProjectSummaryRow) => {
                      const achievementPercent = Number(project.achievement_percent ?? 0);
                      const remainingPercent = Number(project.remaining_percent ?? 0);
                      const contributionPercent =
                        yearSummary.achieved_amount > 0
                          ? (Number(project.invoice_total ?? 0) / Number(yearSummary.achieved_amount)) * 100
                          : 0;

                      return (
                        <tr
                          key={project.project_id}
                          role="button"
                          tabIndex={0}
                          className="border-b border-neutral-200 transition-colors hover:bg-brand-50/40 dark:border-neutral-800 dark:hover:bg-brand-500/5"
                          onClick={() => dispatch(setReportsSelectedProjectId(project.project_id))}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              dispatch(setReportsSelectedProjectId(project.project_id));
                            }
                          }}
                        >
                          <td className="px-5 py-4 md:px-6">
                            <div className="font-semibold text-brand-700 dark:text-brand-300">
                              {project.project_name}
                            </div>
                          </td>
                          <td className="px-5 py-4 md:px-6">
                            <div className="font-semibold text-neutral-900 dark:text-white">
                              {formatCurrency(project.order_total)}
                            </div>
                          </td>
                          <td className="px-5 py-4 md:px-6">
                            <div className="font-semibold text-neutral-900 dark:text-white">
                              {formatCurrency(project.invoice_total)}
                            </div>
                          </td>
                          <td className="px-5 py-4 md:px-6">
                            <div className="min-w-[220px]">
                              <div className="mb-2 flex items-center justify-between text-xs">
                                <span className="font-semibold text-neutral-700 dark:text-neutral-200">
                                  {formatPercentage(achievementPercent)}
                                </span>
                                <span className={`rounded-full border px-2.5 py-1 font-semibold ${getStatusTone(project.status)}`}>
                                  {normalizeStatusLabel(project.status)}
                                </span>
                              </div>
                              <div className="h-2.5 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                                <div
                                  className={`h-full rounded-full ${getProgressTone(achievementPercent)}`}
                                  style={{ width: `${Math.min(100, Math.max(0, achievementPercent))}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4 md:px-6">
                            <div className="font-semibold text-neutral-900 dark:text-white">
                              {formatCurrency(project.remaining_amount)}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-semibold text-neutral-500 dark:text-neutral-400">
                                ({formatPercentage(remainingPercent)})
                              </span>
                              <span className={`rounded-full border px-2 py-0.5 font-semibold ${getStatusTone(project.status)}`}>
                                {normalizeStatusLabel(project.status)}
                              </span>
                            </div>
                          </td>
                          <td className="px-5 py-4 md:px-6">
                            <div className="flex items-center gap-3">
                              <div className="relative h-11 w-11 rounded-full bg-neutral-100 dark:bg-neutral-900">
                                <div
                                  className="absolute inset-0 rounded-full border-[6px] border-brand-200 dark:border-brand-500/20"
                                  style={{
                                    clipPath: `inset(0 ${Math.max(0, 100 - Math.min(100, contributionPercent))}% 0 0)`,
                                    borderColor: "#2563eb",
                                  }}
                                />
                              </div>
                              <div>
                                <div className="font-semibold text-neutral-900 dark:text-white">
                                  {formatPercentage(contributionPercent)}
                                </div>
                                <div className="text-xs text-neutral-500 dark:text-neutral-400">
                                  of achieved FY revenue
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {projectPagination && projectPagination.totalPages > 1 ? (
              <div className="flex items-center justify-between gap-3 border-t border-neutral-200 px-5 py-4 text-sm dark:border-neutral-800 md:px-6">
                <p className="text-neutral-500 dark:text-neutral-400">
                  Page {projectPagination.page} of {projectPagination.totalPages} • {projectPagination.total} projects
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    className="h-9 rounded-xl px-3"
                    disabled={!projectPagination.hasPrev}
                    onClick={() => dispatch(setReportsProjectPage(projectPage - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    className="h-9 rounded-xl px-3"
                    disabled={!projectPagination.hasNext}
                    onClick={() => dispatch(setReportsProjectPage(projectPage + 1))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            ) : null}
          </section>

          <section className="grid gap-4 xl:grid-cols-4">
            <div className="rounded-[24px] border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-400">Total Order Value</p>
              <p className="mt-3 text-2xl font-semibold text-neutral-900 dark:text-white">
                {formatCurrency(allProjectRows.reduce((sum, row) => sum + Number(row.order_total ?? 0), 0))}
              </p>
            </div>
            <div className="rounded-[24px] border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-400">Total Invoiced (FY)</p>
              <p className="mt-3 text-2xl font-semibold text-neutral-900 dark:text-white">
                {formatCurrency(yearSummary.achieved_amount)}
              </p>
            </div>
            <div className="rounded-[24px] border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-400">Avg. Billing Progress</p>
              <p className="mt-3 text-2xl font-semibold text-neutral-900 dark:text-white">
                {formatPercentage(
                  allProjectRows.length
                    ? allProjectRows.reduce((sum, row) => sum + Number(row.achievement_percent ?? 0), 0) / allProjectRows.length
                    : 0,
                )}
              </p>
            </div>
            <div className="rounded-[24px] border border-amber-200 bg-amber-50/80 p-5 shadow-sm dark:border-amber-500/20 dark:bg-amber-500/10">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700 dark:text-amber-300">
                Total Collection Pending
              </p>
              <p className="mt-3 text-2xl font-semibold text-amber-900 dark:text-amber-100">
                {formatCurrency(allProjectRows.reduce((sum, row) => sum + Number(row.remaining_amount ?? 0), 0))}
              </p>
            </div>
          </section>

          <section className="rounded-[20px] border border-brand-100 bg-brand-50/60 px-4 py-3 text-sm text-brand-700 shadow-sm dark:border-brand-500/10 dark:bg-brand-500/5 dark:text-brand-300">
            Financial year targets are set once, quarter and month allocations are saved through the target editor, and achievement is calculated automatically from invoice advance amounts.
          </section>
        </>
      ) : null}

      <ReportProjectDetailPanel
        targetId={selectedTargetId}
        projectId={selectedProjectId}
        open={Boolean(selectedProjectId)}
        onClose={() => dispatch(setReportsSelectedProjectId(null))}
      />

      <ReportMonthDetailPanel
        targetId={selectedTargetId}
        monthNumber={selectedMonthNumber}
        open={Boolean(selectedMonthNumber)}
        onClose={() => dispatch(setReportsSelectedMonthNumber(null))}
      />

      <ConfirmationDialog
        open={Boolean(deletingTargetId)}
        onClose={() => dispatch(setReportsDeletingTargetId(null))}
        onConfirm={() => void handleDeleteTarget()}
        title="Delete report target?"
        message="This will remove the selected annual target and its linked quarter and month configuration."
        confirmText="Delete"
        cancelText="Cancel"
        type="danger"
        isLoading={deleteTargetMutation.isPending}
      />
    </div>
  );
}
