import type { FilterFieldConfig } from "@/components/core/table/CommonFilterPanel";
import type { CommonColumnConfig } from "@/components/core/table/CommonTable";
import type { SalesTargetSummary } from "@/services/operations/report/api";
import { TODAY_INPUT_DATE } from "@/components/core/table/CommonFilterPanel";

export const buildReportYear = (startDate: string, endDate: string) => {
  if (!startDate || !endDate) return "";
  return `${new Date(`${startDate}T00:00:00Z`).getUTCFullYear()}-${new Date(`${endDate}T00:00:00Z`).getUTCFullYear()}`;
};

const getUtcDate = (dateStr: string) => new Date(`${dateStr}T00:00:00Z`);

export const getIsoWeekNumber = (dateStr: string) => {
  const d = getUtcDate(dateStr);
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
};

export const getInclusiveDayCount = (startDate: string, endDate: string) => {
  if (!startDate || !endDate) return 0;
  const diff = getUtcDate(endDate).getTime() - getUtcDate(startDate).getTime();
  return Math.floor(diff / 86400000) + 1;
};

export const toDateInput = (date: Date) => date.toISOString().slice(0, 10);

export const FINANCIAL_YEAR_START_MONTH_INDEX = 3;

export const FINANCIAL_MONTH_OPTIONS = [
  { value: "4", label: "April" },
  { value: "5", label: "May" },
  { value: "6", label: "June" },
  { value: "7", label: "July" },
  { value: "8", label: "August" },
  { value: "9", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
  { value: "1", label: "January" },
  { value: "2", label: "February" },
  { value: "3", label: "March" },
];

export const formatFinancialYear = (startYear: number) =>
  `${startYear}-${startYear + 1}`;

export const getCurrentFinancialYearStart = () => {
  const today = new Date();
  return today.getUTCMonth() >= FINANCIAL_YEAR_START_MONTH_INDEX
    ? today.getUTCFullYear()
    : today.getUTCFullYear() - 1;
};

export const parseFinancialYear = (financialYear: string) => {
  const [startYear, endYear] = financialYear.split("-").map(Number);
  if (!Number.isFinite(startYear) || !Number.isFinite(endYear)) return null;
  return { startYear, endYear };
};

const formatShortDate = (date: Date) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "2-digit",
  }).format(date);

const getIsoWeekStartFromDate = (date: Date) => {
  const start = new Date(date);
  const day = start.getUTCDay() || 7;
  start.setUTCDate(start.getUTCDate() - day + 1);
  return start;
};

export const getFinancialMonthRange = (
  financialYear: string,
  monthValue: string,
) => {
  const parsed = parseFinancialYear(financialYear);
  const monthNumber = Number(monthValue);
  if (!parsed || !Number.isFinite(monthNumber)) return null;

  const calendarYear = monthNumber >= 4 ? parsed.startYear : parsed.endYear;
  const start = new Date(Date.UTC(calendarYear, monthNumber - 1, 1));
  const end = new Date(Date.UTC(calendarYear, monthNumber, 0));

  return { start, end };
};

export const getFinancialQuarterRange = (
  financialYear: string,
  quarterValue: string,
) => {
  const parsed = parseFinancialYear(financialYear);
  const quarterNumber = Number(quarterValue);
  if (!parsed || !Number.isFinite(quarterNumber)) return null;

  const quarterStartMonthIndex =
    FINANCIAL_YEAR_START_MONTH_INDEX + (quarterNumber - 1) * 3;
  const startYear =
    quarterStartMonthIndex <= 11 ? parsed.startYear : parsed.endYear;
  const normalizedStartMonthIndex = quarterStartMonthIndex % 12;
  const start = new Date(Date.UTC(startYear, normalizedStartMonthIndex, 1));
  const end = new Date(Date.UTC(startYear, normalizedStartMonthIndex + 3, 0));

  return { start, end };
};

export const FINANCIAL_QUARTER_OPTIONS = [
  { value: "1", label: "Quarter 1 (Apr - Jun)" },
  { value: "2", label: "Quarter 2 (Jul - Sep)" },
  { value: "3", label: "Quarter 3 (Oct - Dec)" },
  { value: "4", label: "Quarter 4 (Jan - Mar)" },
];

export const getFinancialMonthLabel = (monthValue: string) =>
  FINANCIAL_MONTH_OPTIONS.find((month) => month.value === monthValue)?.label ??
  "";

export const getFinancialQuarterNumberFromMonth = (monthValue: string) => {
  const monthNumber = Number(monthValue);
  if (!Number.isFinite(monthNumber)) return null;

  if (monthNumber >= 4 && monthNumber <= 6) return 1;
  if (monthNumber >= 7 && monthNumber <= 9) return 2;
  if (monthNumber >= 10 && monthNumber <= 12) return 3;
  if (monthNumber >= 1 && monthNumber <= 3) return 4;
  return null;
};

export type FinancialWeekOption = {
  value: string;
  weekNumber: number;
  startDate: string;
  endDate: string;
  label: string;
  fullWeekLabel: string;
};

export const getFinancialMonthWeekOptions = (
  financialYear: string,
  monthValue: string,
) => {
  const monthRange = getFinancialMonthRange(financialYear, monthValue);
  if (!monthRange) return [];

  const options: FinancialWeekOption[] = [];
  const monthStart = monthRange.start;
  const monthEnd = monthRange.end;
  let weekStart = getIsoWeekStartFromDate(monthStart);
  let displayWeekNumber = 1;

  while (weekStart <= monthEnd) {
    const weekEnd = new Date(weekStart);
    weekEnd.setUTCDate(weekEnd.getUTCDate() + 6);

    const overlapStart = weekStart < monthStart ? monthStart : weekStart;
    const overlapEnd = weekEnd > monthEnd ? monthEnd : weekEnd;
    const isoWeekNumber = getIsoWeekNumber(toDateInput(weekStart));

    options.push({
      value: String(isoWeekNumber),
      weekNumber: isoWeekNumber,
      startDate: toDateInput(weekStart),
      endDate: toDateInput(weekEnd),
      label: `Week ${displayWeekNumber} (${formatShortDate(overlapStart)} - ${formatShortDate(overlapEnd)})`,
      fullWeekLabel: `${formatShortDate(weekStart)} - ${formatShortDate(weekEnd)}`,
    });

    weekStart = new Date(weekStart);
    weekStart.setUTCDate(weekStart.getUTCDate() + 7);
    displayWeekNumber += 1;
  }

  return options;
};

export const formatCurrency = (value: number | string) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(typeof value === "string" ? Number(value) : value);

export const formatPercentage = (value: number | string) =>
  `${Number(value).toFixed(1)}%`;

export const getStatusTone = (status?: string | null) => {
  if (status === "ahead" || status === "completed" || status === "achieved")
    return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20";
  if (status === "behind" || status === "not_started")
    return "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/20";
  if (status === "in_progress")
    return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20";
  return "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:border-blue-500/20";
};

export const getProgressTone = (percentage: number) => {
  if (percentage >= 100) return "bg-emerald-500";
  if (percentage >= 75) return "bg-brand-500";
  if (percentage >= 40) return "bg-amber-500";
  return "bg-rose-500";
};

export const normalizeStatus = (value?: string | null) =>
  String(value ?? "on_track")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

export const formatDateLabel = (value?: string | null) => {
  if (!value) return "—";

  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

export const getPeriodLabel = (summary: SalesTargetSummary) => {
  if (summary.period_type === "week" && summary.week_number)
    return `Week ${summary.week_number}`;
  if (summary.period_type === "month" && summary.month_name)
    return summary.month_name;
  if (summary.period_type === "quarter" && summary.quarter_number)
    return `Quarter ${summary.quarter_number}`;
  return normalizeStatus(summary.period_type);
};

export const getDetailedPeriodLabel = (summary?: SalesTargetSummary | null) => {
  if (!summary) return "—";
  if (summary.period_type === "week") {
    return [
      summary.week_number ? `Week ${summary.week_number}` : "Weekly",
      formatDateLabel(summary.start_date),
      formatDateLabel(summary.end_date),
    ].join(" • ");
  }
  if (summary.period_type === "month") {
    return [summary.month_name ?? "Monthly", summary.report_year ?? ""]
      .filter(Boolean)
      .join(" • ");
  }
  if (summary.period_type === "quarter") {
    return [
      summary.quarter_number ? `Quarter ${summary.quarter_number}` : "Quarterly",
      summary.report_year ?? "",
    ]
      .filter(Boolean)
      .join(" • ");
  }
  return getPeriodLabel(summary);
};

export const cardSurface =
  "rounded-[28px] ";

export const reportToolbarSecondaryButtonClass =
  "h-11 rounded-md border-[1px] border-brand-600 dark:border-brand-600 dark:text-brand-600 px-[14px] py-[11px] text-sm font-semibold text-amber-700 shadow-sm transition-colors";

export const reportActionButtonClass =
  "h-8 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-semibold text-neutral-700 shadow-sm transition-colors hover:border-neutral-300 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:border-neutral-600 dark:hover:bg-neutral-800";

export const reportToolbarDangerButtonClass =
  "h-11 rounded-md border border-red-300/80 bg-red-500 dark:border-red-500 dark:bg-red-500 dark:text-white px-[14px] py-[11px] text-sm font-semibold text-white shadow-sm transition-colors";

export const reportFilterFields: FilterFieldConfig[] = [
  {
    key: "report_year",
    label: "Report Year",
    type: "text",
    placeholder: "2026-2027",
  },
  // Use AsyncSelect in CommonFilterPanel for better UX on long filter lists.
  {
    key: "period_type",
    label: "Period Type",
    type: "select",
    options: [
      { label: "All Periods", value: "all" },
      { label: "Weekly", value: "week" },
      { label: "Monthly", value: "month" },
      { label: "Quarterly", value: "quarter" },
      { label: "Yearly", value: "year" },
    ],
    asyncLoadOptions: async (inputValue: string) => {
      const options = [
        { label: "All Periods", value: "all" },
        { label: "Weekly", value: "week" },
        { label: "Monthly", value: "month" },
        { label: "Quarterly", value: "quarter" },
        { label: "Yearly", value: "year" },
      ];
      const term = inputValue.trim().toLowerCase();
      if (!term) return options;
      return options.filter(
        (option) =>
          option.value.toLowerCase() === term ||
          option.label.toLowerCase().includes(term) ||
          option.value.toLowerCase().includes(term),
      );
    },
  },
  {
    key: "quarter_number",
    label: "Quarter",
    type: "select",
    options: [
      { label: "All Quarters", value: "all" },
      { label: "Q1 (Apr-Jun)", value: "1" },
      { label: "Q2 (Jul-Sep)", value: "2" },
      { label: "Q3 (Oct-Dec)", value: "3" },
      { label: "Q4 (Jan-Mar)", value: "4" },
    ],
    asyncLoadOptions: async (inputValue: string) => {
      const options = [
        { label: "All Quarters", value: "all" },
        { label: "Q1 (Apr-Jun)", value: "1" },
        { label: "Q2 (Jul-Sep)", value: "2" },
        { label: "Q3 (Oct-Dec)", value: "3" },
        { label: "Q4 (Jan-Mar)", value: "4" },
      ];
      const term = inputValue.trim().toLowerCase();
      if (!term) return options;
      return options.filter(
        (option) =>
          option.value.toLowerCase() === term ||
          option.label.toLowerCase().includes(term) ||
          option.value.toLowerCase().includes(term),
      );
    },
  },
  {
    key: "month_number",
    label: "Month",
    type: "select",
    options: [
      { label: "All Months", value: "all" },
      { label: "January", value: "1" },
      { label: "February", value: "2" },
      { label: "March", value: "3" },
      { label: "April", value: "4" },
      { label: "May", value: "5" },
      { label: "June", value: "6" },
      { label: "July", value: "7" },
      { label: "August", value: "8" },
      { label: "September", value: "9" },
      { label: "October", value: "10" },
      { label: "November", value: "11" },
      { label: "December", value: "12" },
    ],
    asyncLoadOptions: async (inputValue: string) => {
      const options = [
        { label: "All Months", value: "all" },
        { label: "January", value: "1" },
        { label: "February", value: "2" },
        { label: "March", value: "3" },
        { label: "April", value: "4" },
        { label: "May", value: "5" },
        { label: "June", value: "6" },
        { label: "July", value: "7" },
        { label: "August", value: "8" },
        { label: "September", value: "9" },
        { label: "October", value: "10" },
        { label: "November", value: "11" },
        { label: "December", value: "12" },
      ];
      const term = inputValue.trim().toLowerCase();
      if (!term) return options;
      return options.filter(
        (option) =>
          option.value.toLowerCase() === term ||
          option.label.toLowerCase().includes(term) ||
          option.value.toLowerCase().includes(term),
      );
    },
  },
  {
    key: "status",
    label: "Status",
    type: "select",
    options: [
      { label: "All Statuses", value: "all" },
      { label: "Achieved", value: "achieved" },
      { label: "Ahead", value: "ahead" },
      { label: "Behind", value: "behind" },
    ],
    asyncLoadOptions: async (inputValue: string) => {
      const options = [
        { label: "All Statuses", value: "all" },
        { label: "Achieved", value: "achieved" },
        { label: "Ahead", value: "ahead" },
        { label: "Behind", value: "behind" },
      ];
      const term = inputValue.trim().toLowerCase();
      if (!term) return options;
      return options.filter(
        (option) =>
          option.value.toLowerCase() === term ||
          option.label.toLowerCase().includes(term) ||
          option.value.toLowerCase().includes(term),
      );
    },
  },
  {
    key: "lifecycle",
    label: "Lifecycle",
    type: "select",
    options: [
      { label: "All", value: "all" },
      { label: "Current", value: "current" },
      { label: "Upcoming", value: "upcoming" },
      { label: "Expired", value: "expired" },
    ],
    asyncLoadOptions: async (inputValue: string) => {
      const options = [
        { label: "All", value: "all" },
        { label: "Current", value: "current" },
        { label: "Upcoming", value: "upcoming" },
        { label: "Expired", value: "expired" },
      ];
      const term = inputValue.trim().toLowerCase();
      if (!term) return options;
      return options.filter(
        (option) =>
          option.value.toLowerCase() === term ||
          option.label.toLowerCase().includes(term) ||
          option.value.toLowerCase().includes(term),
      );
    },
  },
  {
    key: "start_date_from",
    label: "Start Date From",
    type: "date",
    max: () => TODAY_INPUT_DATE,
  },
  {
    key: "start_date_to",
    label: "Start Date To",
    type: "date",
    min: (filters) => filters.start_date_from || undefined,
    max: () => TODAY_INPUT_DATE,
  },
];

export const getTargetLifecycle = (target?: SalesTargetSummary | null) => {
  if (!target) return "unknown";
  if (target.is_expired) return "expired";
  if (target.is_current_period) return "current";
  return "upcoming";
};

export const getTargetLifecycleLabel = (target?: SalesTargetSummary | null) => {
  const lifecycle = getTargetLifecycle(target);
  if (lifecycle === "expired") return "Expired";
  if (lifecycle === "current") return "Current";
  if (lifecycle === "upcoming") return "Upcoming";
  return "Unknown";
};

export const getReportColumnsVisibilityKey = (entityKey: string) =>
  `${entityKey}TableColumns`;

export const getReportColumnOrderKey = (entityKey: string) =>
  `${entityKey}TableColumnOrder`;

export const getRestoredReportColumns = (
  entityKey: string,
  baseColumns: CommonColumnConfig[],
) => {
  let nextColumns = baseColumns.map((column) => ({ ...column }));

  try {
    const savedVisibility = localStorage.getItem(
      getReportColumnsVisibilityKey(entityKey),
    );
    if (savedVisibility) {
      const parsed: { field: string; visible: boolean }[] =
        JSON.parse(savedVisibility);
      nextColumns = nextColumns.map((column) => {
        const savedColumn = parsed.find((item) => item.field === column.field);
        return savedColumn
          ? { ...column, visible: savedColumn.visible }
          : column;
      });
    }
  } catch {
    // Ignore corrupted local storage and fall back to defaults.
  }

  try {
    const savedOrder = localStorage.getItem(getReportColumnOrderKey(entityKey));
    if (savedOrder) {
      const order: string[] = JSON.parse(savedOrder);
      nextColumns = [...nextColumns].sort((a, b) => {
        const aIndex = order.indexOf(a.field);
        const bIndex = order.indexOf(b.field);
        if (aIndex === -1 && bIndex === -1) return 0;
        if (aIndex === -1) return 1;
        if (bIndex === -1) return -1;
        return aIndex - bIndex;
      });
    }
  } catch {
    // Ignore corrupted local storage and fall back to defaults.
  }

  return nextColumns;
};

export const hasSalesReportAccess = (
  role: string | null | undefined,
  permissions: string[] | null | undefined,
) =>
  role === "super_admin" ||
  role === "admin" ||
  permissions?.includes("*") ||
  permissions?.includes("report:read") ||
  permissions?.includes("report:read:company") ||
  permissions?.includes("report:read:own") ||
  permissions?.includes("report:read:team") ||
  permissions?.includes("report:create:team-target") ||
  permissions?.includes("report:create:company");

export const canCreateSalesTarget = (
  role: string | null | undefined,
  permissions: string[] | null | undefined,
) =>
  role === "super_admin" ||
  role === "admin" ||
  permissions?.includes("*") ||
  permissions?.includes("report:create:team-target") ||
  permissions?.includes("report:create:company") ||
  permissions?.includes("report:read:company");

export const canViewTeamTargets = (
  role: string | null | undefined,
  permissions: string[] | null | undefined,
) =>
  role === "super_admin" ||
  permissions?.includes("*") ||
  permissions?.includes("report:read:team") ||
  permissions?.includes("report:read:company");

export const canUpdateSalesTarget = (
  role: string | null | undefined,
  permissions: string[] | null | undefined,
) =>
  role === "super_admin" ||
  permissions?.includes("*") ||
  permissions?.includes("report:update:company") ||
  permissions?.includes("report:update:team-target");

export const canDeleteSalesTarget = (
  role: string | null | undefined,
  permissions: string[] | null | undefined,
) =>
  role === "super_admin" ||
  permissions?.includes("*") ||
  permissions?.includes("report:update:company") ||
  permissions?.includes("report:delete:team-target");
