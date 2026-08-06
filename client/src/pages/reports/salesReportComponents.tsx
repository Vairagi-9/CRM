/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useMemo } from "react";
import { Receipt } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import AsyncSelect, { type Option } from "@/components/common/AsyncSelect";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import Skeleton from "@/components/common/Skeleton";
import SidePanel from "@/components/common/SidePanel";
import { useGetUsersQuery } from "@/services/operations/userAPI";
import { useNavigate } from "react-router-dom";
import { useAppSelector } from "@/store/hooks";
import {
  useCreateSalesTargetMutation,
  useGetSalesTargetAchievementQuery,
  useGetSalesTargetInvoicesQuery,
  useGetSalesTargetOrdersQuery,
  useUpdateSalesTargetMutation,
  type SalesTargetSummary,
  type UpdateSalesTargetInput,
} from "@/services/operations/report/api";
import ReportSidePanel from "./ReportSidePanel";
import {
  buildReportYear,
  FINANCIAL_MONTH_OPTIONS,
  FINANCIAL_QUARTER_OPTIONS,
  formatCurrency,
  formatFinancialYear,
  formatPercentage,
  getCurrentFinancialYearStart,
  getDetailedPeriodLabel,
  getFinancialMonthLabel,
  getFinancialMonthRange,
  getFinancialMonthWeekOptions,
  getFinancialQuarterNumberFromMonth,
  getFinancialQuarterRange,
  getInclusiveDayCount,
  getIsoWeekNumber,
  getPeriodLabel,
  getProgressTone,
  normalizeStatus,
  toDateInput,
} from "./adminReportHelpers";

const getInvoiceStatusTone = (status?: string | null) => {
  if (status === "paid") return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20";
  if (status === "partially_paid") return "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/20";
  return "bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-500/10 dark:text-slate-300 dark:border-slate-500/20";
};

const normalizeInvoiceStatus = (value?: string | null) => {
  if (value === "paid") return "Paid";
  if (value === "partially_paid") return "Unpaid";
  return "Draft";
};

function MetricCard({
  label,
  value,
  tone = "neutral",
  subValue,
  subLabel,
}: {
  label: string;
  value: string;
  tone?: "neutral" | "success" | "warning";
  subValue?: number | string;
  subLabel?: string;
}) {
  const valueClass =
    tone === "success"
      ? "text-emerald-600 dark:text-emerald-400"
      : tone === "warning"
        ? "text-amber-800 dark:text-amber-200"
        : "text-neutral-900 dark:text-white";

  const shellClass =
    tone === "warning"
      ? "border-amber-200 bg-amber-50/80 dark:border-amber-500/20 dark:bg-amber-500/10"
      : "border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950";

  return (
    <div className={`min-w-0 rounded-[24px] border p-5 shadow-sm ${shellClass}`}>
      <p className="break-words text-xs font-semibold uppercase leading-relaxed tracking-[0.18em] text-neutral-400">
        {label}
      </p>
      <div className="mt-3 flex min-w-0 flex-col items-start gap-3 min-[420px]:flex-row min-[420px]:items-end min-[420px]:justify-between">
        <p className={`min-w-0 break-words text-xl font-semibold sm:text-2xl ${valueClass}`}>
          {value}
        </p>
        {subValue !== undefined && subLabel ? (
          <div className="max-w-full rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
            {subValue} {subLabel}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function SalesTargetAchievementPanel({
  targetId,
  open,
  onClose,
}: {
  targetId?: string | null;
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const { data, isLoading } = useGetSalesTargetAchievementQuery(
    targetId ?? undefined,
  );
  const { data: invoicesData, isLoading: invoicesLoading } =
    useGetSalesTargetInvoicesQuery(targetId ?? undefined);
  const { data: ordersData, isLoading: ordersLoading } =
    useGetSalesTargetOrdersQuery(targetId ?? undefined);
  const rawAchievement = data?.data;
  const achievement = rawAchievement
    ? rawAchievement.summary
      ? {
          report_name: rawAchievement.target?.report_name ?? "",
          start_date: rawAchievement.target?.start_date ?? null,
          end_date: rawAchievement.target?.end_date ?? null,
          target_amount:
            rawAchievement.target?.target_amount ??
            rawAchievement.summary.achieved_amount,
          achieved_amount: rawAchievement.summary.achieved_amount,
          remaining_amount: rawAchievement.summary.remaining_amount,
          achievement_percent: rawAchievement.summary.achievement_percent,
          status: rawAchievement.summary.status,
        }
      : rawAchievement
    : null;
  const invoicesRaw = invoicesData?.data;
  const invoicesArr =
    invoicesRaw &&
    !Array.isArray(invoicesRaw) &&
    "invoices" in (invoicesRaw as object)
      ? (invoicesRaw as { invoices: typeof invoicesRaw }).invoices
      : invoicesRaw;
  const invoices = Array.isArray(invoicesArr) ? invoicesArr : [];
  const ordersRaw = ordersData?.data;
  const ordersArr =
    ordersRaw &&
    !Array.isArray(ordersRaw) &&
    "orders" in (ordersRaw as object)
      ? (ordersRaw as { orders: typeof ordersRaw }).orders
      : ordersRaw;
  const orders = Array.isArray(ordersArr) ? ordersArr : [];

  return (
    <SidePanel open={open} onClose={onClose} title="Target Achievement">
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      ) : !achievement ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 p-6 text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
          No achievement data available for this target.
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-neutral-400">
              {achievement.report_name}
            </p>
            <div className="mt-3 flex flex-wrap items-end gap-2">
              <h3 className="text-2xl font-semibold text-neutral-900 dark:text-white">
                {formatCurrency(achievement.achieved_amount)}
              </h3>
              <span className="pb-0.5 text-sm text-neutral-500 dark:text-neutral-400">
                / {formatCurrency(achievement.target_amount)}
              </span>
            </div>

            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                <span>Progress</span>
                <span>{formatPercentage(achievement.achievement_percent)}</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                <div
                  className={`h-full rounded-full ${getProgressTone(Number(achievement.achievement_percent))}`}
                  style={{
                    width: `${Math.min(100, Math.max(0, Number(achievement.achievement_percent)))}%`,
                  }}
                />
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-neutral-50 p-3 dark:bg-neutral-900">
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Remaining
                </p>
                <p className="mt-1 text-base font-semibold text-neutral-900 dark:text-white">
                  {formatCurrency(achievement.remaining_amount)}
                </p>
              </div>
              <div className="rounded-2xl bg-neutral-50 p-3 dark:bg-neutral-900">
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Status
                </p>
                <p className="mt-1 text-base font-semibold text-neutral-900 dark:text-white">
                  {normalizeStatus(achievement.status)}
                </p>
              </div>
              <div className="rounded-2xl bg-neutral-50 p-3 dark:bg-neutral-900 sm:col-span-2">
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Period
                </p>
                <p className="mt-1 text-sm font-semibold text-neutral-900 dark:text-white">
                  {achievement.start_date} → {achievement.end_date}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
            <div className="flex items-center gap-2">
              <Receipt className="h-4 w-4 text-neutral-400" />
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-neutral-400">
                Contributing Orders
              </p>
            </div>
            {ordersLoading ? (
              <div className="mt-3 space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 rounded-xl" />
                ))}
              </div>
            ) : orders.length === 0 ? (
              <p className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">
                No orders linked to this target yet.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="flex cursor-pointer items-center justify-between rounded-xl bg-neutral-50 px-3 py-2 transition-colors hover:bg-neutral-100 dark:bg-neutral-900 dark:hover:bg-neutral-800"
                    onClick={() => navigate(`/order/${order.id}`)}
                  >
                    <div>
                      <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                        {(order as any).po_number ?? order.id.slice(0, 8)}
                      </p>
                      {(order as any).project_name ? (
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">
                          {(order as any).project_name}
                        </p>
                      ) : null}
                    </div>
                    <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                      {formatCurrency((order as any).total_order_amount ?? 0)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
            <div className="flex items-center gap-2">
              <Receipt className="h-4 w-4 text-neutral-400" />
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-neutral-400">
                Contributing Invoices
              </p>
            </div>
            {invoicesLoading ? (
              <div className="mt-3 space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 rounded-xl" />
                ))}
              </div>
            ) : invoices.length === 0 ? (
              <p className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">
                No invoices linked to this target yet.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {invoices.map((invoice) => (
                  <div
                    key={invoice.id}
                    className="flex cursor-pointer items-center justify-between rounded-xl bg-neutral-50 px-3 py-2 transition-colors hover:bg-neutral-100 dark:bg-neutral-900 dark:hover:bg-neutral-800"
                    onClick={() => navigate(`/invoices/${invoice.id}/pdf`)}
                  >
                    <div>
                      <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                        {(invoice as any).pi_number ??
                          invoice.invoice_number ??
                          invoice.id.slice(0, 8)}
                      </p>
                      <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                        Remaining {formatPercentage((invoice as any).remaining_percent ?? 0)}
                      </p>
                    </div>
                    <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${getInvoiceStatusTone((invoice as any).status)}`}>
                      {normalizeInvoiceStatus((invoice as any).status)}
                    </span>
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

export function SummaryCards({
  summaries,
}: {
  summaries: SalesTargetSummary[];
}) {
  const hasCoveringParent = (target: SalesTargetSummary) => {
    if (target.parent_id) return true;
    const periodType = String(target.period_type ?? "").toLowerCase();
    const expectedParent =
      periodType === "quarter"
        ? "year"
        : periodType === "month"
          ? "quarter"
          : periodType === "week"
            ? "month"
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
      ) {
        return false;
      }
      return true;
    });
  };

  const effectiveSummaries = summaries.filter((item) => !hasCoveringParent(item));
  const totalTarget = effectiveSummaries.reduce((s, r) => s + Number(r.target_amount), 0);
  const totalAchieved = effectiveSummaries.reduce(
    (s, r) => s + Number(r.achieved_amount),
    0,
  );
  const totalBilled = effectiveSummaries.reduce(
    (s, r) => s + Number(r.billed_amount ?? 0),
    0,
  );
  const totalRemaining = effectiveSummaries.reduce(
    (s, r) => s + Number(r.remaining_amount),
    0,
  );
  const avgPercent = effectiveSummaries.length
    ? effectiveSummaries.reduce((s, r) => s + Number(r.achievement_percent), 0) /
      effectiveSummaries.length
    : 0;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
      <MetricCard label="Total Target" value={formatCurrency(totalTarget)} />
      <MetricCard
        label="Total Achieved"
        value={formatCurrency(totalAchieved)}
        tone="success"
        subValue={effectiveSummaries.reduce((s, r) => s + Number(r.order_count ?? 0), 0)}
        subLabel="orders"
      />
      <MetricCard
        label="Total Remaining"
        value={formatCurrency(totalRemaining)}
        tone="warning"
      />
      <MetricCard
        label="Avg. Achievement"
        value={formatPercentage(avgPercent)}
      />
      <MetricCard
        label="Total Billed"
        value={formatCurrency(totalBilled)}
        tone="success"
        subValue={effectiveSummaries.reduce((s, r) => s + Number(r.invoice_count ?? 0), 0)}
        subLabel="invoices"
      />
      <div className="min-w-0 rounded-2xl border border-neutral-200 bg-white/80 p-4 dark:border-neutral-800 dark:bg-neutral-950/80">
        <p className="break-words text-xs font-semibold uppercase leading-relaxed tracking-[0.18em] text-neutral-400">
          Visible Targets
        </p>
        <p className="mt-2 min-w-0 break-words text-xl font-semibold text-neutral-900 dark:text-white sm:text-2xl">
          {summaries.length}
        </p>
      </div>
    </div>
  );
}

export function ReportTableSkeleton({
  columns = 10,
  rows = 8,
  cardSurface,
}: {
  columns?: number;
  rows?: number;
  cardSurface: string;
}) {
  return (
    <div
      className={`${cardSurface} overflow-hidden border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950`}
    >
      <div
        className="grid gap-3 border-b border-neutral-200 px-4 py-4 dark:border-neutral-800"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: columns }).map((_, index) => (
          <Skeleton key={`header-${index}`} className="h-4 rounded-md" />
        ))}
      </div>
      <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div
            key={`row-${rowIndex}`}
            className="grid gap-3 px-4 py-4"
            style={{
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: columns }).map((__, cellIndex) => (
              <Skeleton
                key={`cell-${rowIndex}-${cellIndex}`}
                className="h-5 rounded-md"
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export type CreateSalesTargetFormValues = {
  report_name: string;
  financial_year: string;
  period_type: "week" | "month" | "quarter";
  quarter_number: string;
  month_number: string;
  week_number: string;
  report_year: string;
  start_date: string;
  end_date: string;
  target_amount: number;
  is_active: boolean;
  assigned_to_user_ids: Option[];
};

export function CreateSalesTargetModal({
  open,
  onClose,
  forTeam,
}: {
  open: boolean;
  onClose: () => void;
  forTeam: boolean;
}) {
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? null);
  const { data: usersData } = useGetUsersQuery({ limit: 100 }, { enabled: forTeam });
  const users = (usersData?.data ?? []).filter((u) => u.managerId === currentUserId);
  const createMutation = useCreateSalesTargetMutation();
  const currentFinancialYearStart = getCurrentFinancialYearStart();
  const currentFinancialYear = formatFinancialYear(currentFinancialYearStart);
  const currentMonthNumber = String(new Date().getUTCMonth() + 1);
  const defaultQuarterNumber = String(
    Math.floor(((Number(currentMonthNumber) + 8) % 12) / 3) + 1,
  );
  const userOptions = useMemo<Option[]>(
    () =>
      users.map((user) => ({
        value: user.id,
        label: user.fullName || user.email,
      })),
    [users],
  );
  const weekOptions = useMemo(
    () =>
      getFinancialMonthWeekOptions(currentFinancialYear, currentMonthNumber),
    [currentFinancialYear, currentMonthNumber],
  );
  const yearOptions = useMemo(
    () =>
      Array.from({ length: 5 }, (_, index) =>
        formatFinancialYear(currentFinancialYearStart - 1 + index),
      ),
    [currentFinancialYearStart],
  );
  const defaultWeekOption = weekOptions[0];
  const filterOptions = useCallback((options: Option[], inputValue: string) => {
    const term = inputValue.trim().toLowerCase();
    if (!term) return options;
    return options.filter(
      (option) =>
        option.label.toLowerCase().includes(term) ||
        option.value.toLowerCase().includes(term),
    );
  }, []);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CreateSalesTargetFormValues>({
    defaultValues: {
      report_name: "",
      financial_year: currentFinancialYear,
      period_type: "week",
      quarter_number: defaultQuarterNumber,
      month_number: currentMonthNumber,
      week_number: defaultWeekOption?.value ?? "",
      report_year: "",
      target_amount: 0,
      is_active: true,
      start_date: defaultWeekOption?.startDate ?? "",
      end_date: defaultWeekOption?.endDate ?? "",
      assigned_to_user_ids: [],
    },
  });

  const financialYear = watch("financial_year");
  const periodType = watch("period_type");
  const quarterNumber = watch("quarter_number");
  const monthNumber = watch("month_number");
  const selectedWeekNumber = watch("week_number");
  const startDate = watch("start_date");
  const endDate = watch("end_date");
  const selectedUsers = watch("assigned_to_user_ids");
  const selectedCount = selectedUsers?.length ?? 0;
  const dayCount =
    startDate && endDate ? getInclusiveDayCount(startDate, endDate) : 0;
  const monthWeekOptions = useMemo(
    () => getFinancialMonthWeekOptions(financialYear, monthNumber),
    [financialYear, monthNumber],
  );
  const financialYearSelectOptions = useMemo<Option[]>(
    () => yearOptions.map((year) => ({ value: year, label: year })),
    [yearOptions],
  );
  const periodTypeSelectOptions = useMemo<Option[]>(
    () => [
      { value: "week", label: "Weekly" },
      { value: "month", label: "Monthly" },
      { value: "quarter", label: "Quarterly" },
    ],
    [],
  );
  const monthSelectOptions = useMemo<Option[]>(
    () =>
      FINANCIAL_MONTH_OPTIONS.map((o) => ({
        value: String(o.value),
        label: o.label,
      })),
    [],
  );
  const quarterSelectOptions = useMemo<Option[]>(
    () =>
      FINANCIAL_QUARTER_OPTIONS.map((o) => ({
        value: String(o.value),
        label: o.label,
      })),
    [],
  );
  const weekSelectOptions = useMemo<Option[]>(
    () => monthWeekOptions.map((w) => ({ value: w.value, label: w.label })),
    [monthWeekOptions],
  );

  const loadFinancialYearOptions = useCallback(
    async (inputValue: string) =>
      filterOptions(financialYearSelectOptions, inputValue),
    [filterOptions, financialYearSelectOptions],
  );
  const loadPeriodTypeOptions = useCallback(
    async (inputValue: string) =>
      filterOptions(periodTypeSelectOptions, inputValue),
    [filterOptions, periodTypeSelectOptions],
  );
  const loadMonthOptions = useCallback(
    async (inputValue: string) => filterOptions(monthSelectOptions, inputValue),
    [filterOptions, monthSelectOptions],
  );
  const loadQuarterOptions = useCallback(
    async (inputValue: string) =>
      filterOptions(quarterSelectOptions, inputValue),
    [filterOptions, quarterSelectOptions],
  );
  const loadWeekOptions = useCallback(
    async (inputValue: string) => filterOptions(weekSelectOptions, inputValue),
    [filterOptions, weekSelectOptions],
  );

  useEffect(() => {
    if (!startDate || !endDate) return;
    setValue("report_year", buildReportYear(startDate, endDate), {
      shouldDirty: true,
    });
  }, [endDate, setValue, startDate]);

  useEffect(() => {
    if (periodType !== "week") return;
    const firstWeek = monthWeekOptions[0];
    if (
      !selectedWeekNumber ||
      !monthWeekOptions.some((option) => option.value === selectedWeekNumber)
    ) {
      setValue("week_number", firstWeek?.value ?? "", {
        shouldDirty: false,
        shouldValidate: true,
      });
      setValue("start_date", firstWeek?.startDate ?? "", {
        shouldDirty: false,
        shouldValidate: true,
      });
      setValue("end_date", firstWeek?.endDate ?? "", {
        shouldDirty: false,
        shouldValidate: true,
      });
    }
  }, [monthWeekOptions, periodType, selectedWeekNumber, setValue]);

  useEffect(() => {
    if (periodType === "week" && selectedWeekNumber) {
      const selectedWeek = monthWeekOptions.find(
        (option) => option.value === selectedWeekNumber,
      );
      if (!selectedWeek) return;

      setValue("start_date", selectedWeek.startDate, {
        shouldValidate: true,
        shouldDirty: true,
      });
      setValue("end_date", selectedWeek.endDate, {
        shouldValidate: true,
        shouldDirty: true,
      });
      setValue("report_year", financialYear, { shouldDirty: true });
      return;
    }

    if (periodType === "month" && monthNumber) {
      const monthRange = getFinancialMonthRange(financialYear, monthNumber);
      if (!monthRange) return;

      setValue("start_date", toDateInput(monthRange.start), {
        shouldValidate: true,
        shouldDirty: true,
      });
      setValue("end_date", toDateInput(monthRange.end), {
        shouldValidate: true,
        shouldDirty: true,
      });
      setValue("report_year", financialYear, { shouldDirty: true });
      return;
    }

    if (periodType === "quarter" && quarterNumber) {
      const quarterRange = getFinancialQuarterRange(
        financialYear,
        quarterNumber,
      );
      if (!quarterRange) return;

      setValue("start_date", toDateInput(quarterRange.start), {
        shouldValidate: true,
        shouldDirty: true,
      });
      setValue("end_date", toDateInput(quarterRange.end), {
        shouldValidate: true,
        shouldDirty: true,
      });
      setValue("report_year", financialYear, { shouldDirty: true });
    }
  }, [
    financialYear,
    monthNumber,
    monthWeekOptions,
    periodType,
    quarterNumber,
    selectedWeekNumber,
    setValue,
  ]);

  const loadUserOptions = useCallback(
    async (inputValue: string) => {
      const term = inputValue.trim().toLowerCase();
      const filtered = !term
        ? userOptions
        : userOptions.filter((option) =>
            option.label.toLowerCase().includes(term),
          );

      const merged = [...(selectedUsers ?? []), ...filtered];
      const seen = new Set<string>();

      return merged.filter((option) => {
        if (seen.has(option.value)) return false;
        seen.add(option.value);
        return true;
      });
    },
    [selectedUsers, userOptions],
  );

  const handleClose = () => {
    reset({
      report_name: "",
      financial_year: currentFinancialYear,
      period_type: "week",
      quarter_number: defaultQuarterNumber,
      month_number: currentMonthNumber,
      week_number: defaultWeekOption?.value ?? "",
      report_year: "",
      target_amount: 0,
      is_active: true,
      start_date: defaultWeekOption?.startDate ?? "",
      end_date: defaultWeekOption?.endDate ?? "",
      assigned_to_user_ids: [],
    });
    onClose();
  };

  const onSubmit = async (values: CreateSalesTargetFormValues) => {
    const reportYear =
      values.financial_year ||
      buildReportYear(values.start_date, values.end_date);
    if (!reportYear) return;

    const computedWeekNumber =
      Number(values.week_number) || getIsoWeekNumber(values.start_date);
    const assigneeIds = forTeam
      ? values.assigned_to_user_ids.map((user) => user.value)
      : undefined;
    if (forTeam && (!assigneeIds || assigneeIds.length === 0)) return;

    const payloadBase = {
      report_name: values.report_name,
      report_year: reportYear,
      start_date: values.start_date,
      end_date: values.end_date,
      target_amount: Number(values.target_amount),
      is_active: values.is_active,
    };

    if (values.period_type === "month") {
      await createMutation.mutateAsync({
        ...payloadBase,
        period_type: "month",
        quarter_number: getFinancialQuarterNumberFromMonth(values.month_number),
        month_number: Number(values.month_number),
        month_name: getFinancialMonthLabel(values.month_number),
        ...(forTeam ? { assigned_to_user_ids: assigneeIds } : {}),
      });
      handleClose();
      return;
    }

    if (values.period_type === "quarter") {
      await createMutation.mutateAsync({
        ...payloadBase,
        period_type: "quarter",
        quarter_number: Number(values.quarter_number),
        ...(forTeam ? { assigned_to_user_ids: assigneeIds } : {}),
      });
      handleClose();
      return;
    }

    if (getInclusiveDayCount(values.start_date, values.end_date) !== 7) return;

    await createMutation.mutateAsync({
      ...payloadBase,
      period_type: "week",
      week_number: computedWeekNumber,
      ...(forTeam ? { assigned_to_user_ids: assigneeIds } : {}),
    });
    handleClose();
  };

  return (
    <ReportSidePanel
      open={open}
      onClose={handleClose}
      title={forTeam ? "Create Team Target" : "Create My Target"}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <Input
          label="Target Title" star
          placeholder="e.g. Weekly Sales Target - April Week 1"
          {...register("report_name", {
            required: "Title is required",
            minLength: { value: 3, message: "Min 3 characters" },
          })}
          errors={errors.report_name}
        />
        <Input
          label="Target Amount (₹)" star
          type="number"
          min="0"
          step="1"
          placeholder="0"
          {...register("target_amount", {
            required: "Amount is required",
            min: { value: 1, message: "Must be > 0" },
          })}
          errors={errors.target_amount}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Financial Year
            </label>
            <Controller
              name="financial_year"
              control={control}
              rules={{ required: "Financial year is required" }}
              render={({ field }) => (
                <AsyncSelect
                  placeholder="Search financial year..."
                  loadOptions={loadFinancialYearOptions}
                  value={
                    field.value
                      ? financialYearSelectOptions.find(
                          (o) => o.value === field.value,
                        ) ?? { value: field.value, label: field.value }
                      : null
                  }
                  onChange={(selected) => {
                    const selectedOption =
                      selected && !Array.isArray(selected)
                        ? (selected as Option)
                        : null;
                    field.onChange(selectedOption?.value ?? "");
                  }}
                  errors={
                    errors.financial_year
                      ? { message: errors.financial_year.message }
                      : undefined
                  }
                />
              )}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Period Type
            </label>
            <Controller
              name="period_type"
              control={control}
              rules={{ required: "Period type is required" }}
              render={({ field }) => (
                <AsyncSelect
                  placeholder="Search period type..."
                  loadOptions={loadPeriodTypeOptions}
                  value={
                    field.value
                      ? periodTypeSelectOptions.find(
                          (o) => o.value === field.value,
                        ) ?? { value: field.value, label: field.value }
                      : null
                  }
                  onChange={(selected) => {
                    const selectedOption =
                      selected && !Array.isArray(selected)
                        ? (selected as Option)
                        : null;
                    field.onChange(
                      (selectedOption?.value ?? "week") as CreateSalesTargetFormValues["period_type"],
                    );
                  }}
                  isClearable={false}
                  errors={
                    errors.period_type
                      ? { message: errors.period_type.message }
                      : undefined
                  }
                />
              )}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
              {periodType === "quarter" ? "Quarter" : "Month"}
            </label>
            {periodType === "quarter" ? (
              <Controller
                name="quarter_number"
                control={control}
                rules={{ required: "Quarter is required" }}
                render={({ field }) => (
                  <AsyncSelect
                    placeholder="Search quarter..."
                    loadOptions={loadQuarterOptions}
                    value={
                      field.value
                        ? quarterSelectOptions.find(
                            (o) => o.value === field.value,
                          ) ?? { value: field.value, label: field.value }
                        : null
                    }
                    onChange={(selected) => {
                      const selectedOption =
                        selected && !Array.isArray(selected)
                          ? (selected as Option)
                          : null;
                      field.onChange(selectedOption?.value ?? "");
                    }}
                    errors={
                      errors.quarter_number
                        ? { message: errors.quarter_number.message }
                        : undefined
                    }
                  />
                )}
              />
            ) : (
              <Controller
                name="month_number"
                control={control}
                rules={{ required: "Month is required" }}
                render={({ field }) => (
                  <AsyncSelect
                    placeholder="Search month..."
                    loadOptions={loadMonthOptions}
                    value={
                      field.value
                        ? monthSelectOptions.find((o) => o.value === field.value) ??
                          { value: field.value, label: field.value }
                        : null
                    }
                    onChange={(selected) => {
                      const selectedOption =
                        selected && !Array.isArray(selected)
                          ? (selected as Option)
                          : null;
                      field.onChange(selectedOption?.value ?? "");
                    }}
                    errors={
                      errors.month_number
                        ? { message: errors.month_number.message }
                        : undefined
                    }
                  />
                )}
              />
            )}
          </div>
          {periodType === "week" ? (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700 dark:text-neutral-300">
                Select Week
              </label>
              <Controller
                name="week_number"
                control={control}
                rules={{ required: "Week is required" }}
                render={({ field }) => (
                  <AsyncSelect
                    placeholder="Search week..."
                    loadOptions={loadWeekOptions}
                    value={
                      field.value
                        ? weekSelectOptions.find((o) => o.value === field.value) ??
                          { value: field.value, label: field.value }
                        : null
                    }
                    onChange={(selected) => {
                      const selectedOption =
                        selected && !Array.isArray(selected)
                          ? (selected as Option)
                          : null;
                      field.onChange(selectedOption?.value ?? "");
                    }}
                    errors={
                      errors.week_number
                        ? { message: errors.week_number.message }
                        : undefined
                    }
                  />
                )}
              />
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                If a week crosses month end, the label shows only the selected
                month portion.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
              {periodType === "month"
                ? "Dates will automatically cover the full selected month."
                : "Dates will automatically cover the full selected quarter."}
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={
              periodType === "week"
                ? "Week Start Date"
                : periodType === "month"
                  ? "Month Start Date"
                  : "Quarter Start Date"
            }
            type="date"
            {...register("start_date", { required: "Start date is required" })}
            errors={errors.start_date}
          />
          <Input
            label={
              periodType === "week"
                ? "Week End Date"
                : periodType === "month"
                  ? "Month End Date"
                  : "Quarter End Date"
            }
            type="date"
            {...register("end_date", {
              required: "End date is required",
              validate: (v) => {
                if (!startDate) return true;
                if (v < startDate) return "End must be after start";
                if (periodType === "week") {
                  return (
                    getInclusiveDayCount(startDate, v) === 7 ||
                    "Weekly target must cover exactly 7 days"
                  );
                }
                return true;
              },
            })}
            errors={errors.end_date}
          />
        </div>

        {startDate && endDate ? (
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
                Report Year
              </p>
              <p className="mt-2 text-sm font-semibold text-neutral-900 dark:text-white">
                {financialYear || buildReportYear(startDate, endDate)}
              </p>
            </div>
            <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
                {periodType === "week" ? "Selected Week" : "Selected Period"}
              </p>
              <p className="mt-2 text-sm font-semibold text-neutral-900 dark:text-white">
                {periodType === "week"
                  ? (monthWeekOptions.find(
                      (option) => option.value === selectedWeekNumber,
                    )?.fullWeekLabel ?? "—")
                  : periodType === "month"
                    ? getFinancialMonthLabel(monthNumber) || "—"
                    : `Quarter ${quarterNumber || "—"}`}
              </p>
            </div>
            <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
                Duration
              </p>
              <p
                className={`mt-2 text-sm font-semibold ${periodType === "week" ? (dayCount === 7 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400") : "text-brand-600 dark:text-brand-300"}`}
              >
                {dayCount} day{dayCount === 1 ? "" : "s"}
              </p>
            </div>
          </div>
        ) : null}

        {forTeam && (
          <Controller
            name="assigned_to_user_ids"
            control={control}
            rules={{
              validate: (value) =>
                value?.length > 0 || "Please select at least one team member",
            }}
            render={({ field }) => (
              <div className="space-y-3">
                <div className="rounded-2xl border border-neutral-200 bg-neutral-50/80 p-4 dark:border-neutral-800 dark:bg-neutral-900/80">
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                        Assign Team Members
                      </p>
                      <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                        Search by name or email and select one or many users for
                        this target.
                      </p>
                    </div>
                    <div className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
                      {selectedCount} selected
                    </div>
                  </div>
                  {users.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-neutral-300 px-4 py-3 text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
                      No team members are assigned under you.
                    </p>
                  ) : (
                    <AsyncSelect
                      {...field}
                      isMulti
                      label="Team Member Search" star
                      placeholder="Search team members..."
                      value={field.value}
                      loadOptions={loadUserOptions}
                      onChange={(value) => field.onChange(value)}
                      errors={
                        errors.assigned_to_user_ids as
                          | { message?: string }
                          | undefined
                      }
                    />
                  )}
                </div>
              </div>
            )}
          />
        )}

        <div className="flex justify-center gap-3 pt-2">
          <Button
            type="button"
            variant="secondary"
            className="h-10 rounded-xl flex-1"
            onClick={handleClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            className="btn-primary h-10 rounded-xl flex-1 text-white"
            loading={createMutation.isPending}
          >
            Create Target
          </Button>
        </div>
      </form>
    </ReportSidePanel>
  );
}

type EditSalesTargetFormValues = {
  report_name: string;
  report_year: string;
  start_date: string;
  end_date: string;
  target_amount: number;
  is_active: boolean;
};

export function EditSalesTargetModal({
  open,
  onClose,
  target,
}: {
  open: boolean;
  onClose: () => void;
  target: SalesTargetSummary | null;
}) {
  const updateMutation = useUpdateSalesTargetMutation();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditSalesTargetFormValues>({
    defaultValues: {
      report_name: "",
      report_year: "",
      start_date: "",
      end_date: "",
      target_amount: 0,
      is_active: true,
    },
  });

  useEffect(() => {
    if (!target) {
      reset({
        report_name: "",
        report_year: "",
        start_date: "",
        end_date: "",
        target_amount: 0,
        is_active: true,
      });
      return;
    }
    reset({
      report_name: target.report_name ?? "",
      report_year: target.report_year ?? "",
      start_date: target.start_date ?? "",
      end_date: target.end_date ?? "",
      target_amount: Number(target.target_amount ?? 0),
      is_active: Boolean(target.is_active ?? true),
    });
  }, [reset, target]);

  const onSubmit = async (values: EditSalesTargetFormValues) => {
    if (!target?.id) return;

    const payload: UpdateSalesTargetInput = {
      report_name: values.report_name,
      report_year: values.report_year,
      start_date: values.start_date,
      end_date: values.end_date,
      target_amount: Number(values.target_amount),
      is_active: values.is_active,
    };

    await updateMutation.mutateAsync({ id: target.id, payload });
    onClose();
  };

  return (
    <ReportSidePanel open={open} onClose={onClose} title="Edit Target">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
              Period Type
            </p>
            <p className="mt-2 text-sm font-semibold text-neutral-900 dark:text-white">
              {target ? getPeriodLabel(target) : "—"}
            </p>
          </div>
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
              Selected Period
            </p>
            <p className="mt-2 text-sm font-semibold text-neutral-900 dark:text-white">
              {getDetailedPeriodLabel(target)}
            </p>
          </div>
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
              Assigned To
            </p>
            <p className="mt-2 text-sm font-semibold text-neutral-900 dark:text-white">
              {target?.assigned_to_name ?? target?.assigned_user?.name ?? "My Target"}
            </p>
          </div>
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
              Status
            </p>
            <p className="mt-2 text-sm font-semibold text-neutral-900 dark:text-white">
              {normalizeStatus(target?.status)}
            </p>
          </div>
        </div>
        <Input
          label="Target Title"
          {...register("report_name", {
            required: "Title is required",
            minLength: { value: 3, message: "Min 3 characters" },
          })}
          errors={errors.report_name}
        />
        <Input
          label="Report Year"
          {...register("report_year", {
            required: "Report year is required",
          })}
          errors={errors.report_year}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Start Date"
            type="date"
            {...register("start_date", {
              required: "Start date is required",
            })}
            errors={errors.start_date}
          />
          <Input
            label="End Date"
            type="date"
            {...register("end_date", {
              required: "End date is required",
            })}
            errors={errors.end_date}
          />
        </div>
        <Input
          label="Target Amount (₹)"
          type="number"
          min="0"
          step="1"
          {...register("target_amount", {
            required: "Amount is required",
            min: { value: 1, message: "Must be > 0" },
          })}
          errors={errors.target_amount}
        />
        <div className="flex justify-center gap-3 pt-2">
          <Button
            type="button"
            variant="secondary"
            className="h-10 rounded-xl px-4"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            className="btn-primary h-10 rounded-xl px-4 text-white"
            loading={updateMutation.isPending}
          >
            Save Changes
          </Button>
        </div>
      </form>
    </ReportSidePanel>
  );
}

export function DeleteSalesTargetModal({
  open,
  onClose,
  target,
  onConfirm,
  loading,
}: {
  open: boolean;
  onClose: () => void;
  target: SalesTargetSummary | null;
  onConfirm: () => void;
  loading: boolean;
}) {
  return (
    <ReportSidePanel open={open} onClose={onClose} title="Delete Target">
      <div className="space-y-5">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 dark:border-rose-500/20 dark:bg-rose-500/10">
          <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">
            This action cannot be undone.
          </p>
          <p className="mt-2 text-sm text-neutral-700 dark:text-neutral-200">
            You are deleting <span className="font-semibold">{target?.report_name ?? "this target"}</span>.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
              Period
            </p>
            <p className="mt-2 text-sm font-semibold text-neutral-900 dark:text-white">
              {getDetailedPeriodLabel(target)}
            </p>
          </div>
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
              Amount
            </p>
            <p className="mt-2 text-sm font-semibold text-neutral-900 dark:text-white">
              {formatCurrency(target?.target_amount ?? 0)}
            </p>
          </div>
        </div>

        <div className="flex justify-center gap-3 pt-2">
          <Button
            type="button"
            variant="secondary"
            className="h-10 rounded-xl px-4"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            className="h-10 rounded-xl bg-rose-600 px-4 text-white hover:bg-rose-700"
            onClick={onConfirm}
            loading={loading}
          >
            Delete Target
          </Button>
        </div>
      </div>
    </ReportSidePanel>
  );
}

export function BulkDeleteSalesTargetsModal({
  open,
  onClose,
  count,
  onConfirm,
  loading,
}: {
  open: boolean;
  onClose: () => void;
  count: number;
  onConfirm: () => void;
  loading: boolean;
}) {
  return (
    <ReportSidePanel open={open} onClose={onClose} title="Delete Targets">
      <div className="space-y-5">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 dark:border-rose-500/20 dark:bg-rose-500/10">
          <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">
            This action cannot be undone.
          </p>
          <p className="mt-2 text-sm text-neutral-700 dark:text-neutral-200">
            You are deleting <span className="font-semibold">{count}</span>{" "}
            selected target{count === 1 ? "" : "s"}.
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
            Selected Targets
          </p>
          <p className="mt-2 text-sm font-semibold text-neutral-900 dark:text-white">
            {count}
          </p>
        </div>

        <div className="flex justify-center gap-3 pt-2">
          <Button
            type="button"
            variant="secondary"
            className="h-10 rounded-xl px-4"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            className="h-10 rounded-xl bg-rose-600 px-4 text-white hover:bg-rose-700"
            onClick={onConfirm}
            loading={loading}
          >
            Delete Selected
          </Button>
        </div>
      </div>
    </ReportSidePanel>
  );
}
