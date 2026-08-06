import { useMemo } from "react";
import { ArrowLeft, BarChart3, CalendarRange, RefreshCw, Save } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import Select from "@/components/common/Select";
import Skeleton from "@/components/common/Skeleton";
import appToast from "@/components/common/toast";
import FormSection from "@/components/form/shared/FormSection";
import FormSectionHeader from "@/components/form/shared/FormSectionHeader";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setReportsSelectedMonthNumber, setReportsSelectedProjectId, setReportsSelectedTargetId } from "@/store/reportSlice";
import {
  useCreateReportTargetMutation,
  useGetReportTargetByIdQuery,
  useReplaceReportPeriodsMutation,
  useUpdateReportTargetMutation,
  type CreateReportTargetInput,
  type ReplaceReportPeriodsInput,
  type ReportTargetTree,
} from "@/services/operations/report/api";

type ReportEditorState = {
  report_name: string;
  start_date: string;
  end_date: string;
  target_amount: string;
  is_active: boolean;
  quarters: ReplaceReportPeriodsInput["quarters"];
  months: ReplaceReportPeriodsInput["months"];
};

const MONTH_NAME_FORMATTER = new Intl.DateTimeFormat("en-US", { month: "long", timeZone: "UTC" });
const SHORT_MONTH_NAME_FORMATTER = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });

const formatCurrency = (value: number | string) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(typeof value === "string" ? Number(value) : value);

const toDateOnly = (value: Date) => value.toISOString().slice(0, 10);

const addMonthsUTC = (isoDate: string, offset: number) => {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + offset);
  return date;
};

const endOfMonthUTC = (date: Date) =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0));

const startOfCurrentFinancialYear = () => {
  const now = new Date();
  const year = now.getUTCMonth() + 1 >= 4 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
  return new Date(Date.UTC(year, 3, 1));
};

const buildFinancialYearDates = (startYear: number) => ({
  start_date: `${startYear}-04-01`,
  end_date: `${startYear + 1}-03-31`,
});

const getFinancialYearStartFromDates = (startDate: string, endDate: string) => {
  if (!startDate || !endDate) return "";
  return String(new Date(`${startDate}T00:00:00Z`).getUTCFullYear());
};

const buildReportYearLabel = (startDate: string, endDate: string) => {
  if (!startDate || !endDate) return "";
  return `${new Date(`${startDate}T00:00:00Z`).getUTCFullYear()}-${new Date(`${endDate}T00:00:00Z`).getUTCFullYear()}`;
};

const distributeEqually = (totalAmount: number, chunks: number) => {
  const base = Math.floor((totalAmount / chunks) * 100) / 100;
  const values = Array.from({ length: chunks }, () => base);
  const allocated = Number((base * chunks).toFixed(2));
  const remainder = Number((totalAmount - allocated).toFixed(2));
  values[chunks - 1] = Number((values[chunks - 1] + remainder).toFixed(2));
  return values;
};

const roundCurrency = (value: number) => Math.round(value * 100) / 100;

const isMatchingAmount = (first: number, second: number, tolerance = 1) =>
  Math.abs(roundCurrency(first) - roundCurrency(second)) <= tolerance;

const normalizePeriodsForSave = (
  annualTargetAmount: number,
  quarters: ReplaceReportPeriodsInput["quarters"],
  months: ReplaceReportPeriodsInput["months"],
): Pick<ReportEditorState, "quarters" | "months"> => {
  const normalizedQuarters = quarters.map((quarter) => ({ ...quarter }));
  const normalizedMonths = months.map((month) => ({ ...month }));

  if (normalizedQuarters.length > 0) {
    const currentQuarterTotal = roundCurrency(
      normalizedQuarters.reduce((sum, quarter) => sum + Number(quarter.target_amount || 0), 0),
    );
    const quarterRemainder = roundCurrency(annualTargetAmount - currentQuarterTotal);
    const lastQuarterIndex = normalizedQuarters.length - 1;
    normalizedQuarters[lastQuarterIndex] = {
      ...normalizedQuarters[lastQuarterIndex],
      target_amount: roundCurrency(Number(normalizedQuarters[lastQuarterIndex].target_amount || 0) + quarterRemainder),
    };
  }

  if (normalizedMonths.length > 0) {
    normalizedQuarters.forEach((quarter) => {
      const quarterMonthIndexes = normalizedMonths
        .map((month, index) => ({ month, index }))
        .filter(({ month }) => month.quarter_number === quarter.quarter_number);

      if (quarterMonthIndexes.length === 0) return;

      const quarterMonthTotal = roundCurrency(
        quarterMonthIndexes.reduce((sum, { month }) => sum + Number(month.target_amount || 0), 0),
      );
      const monthRemainder = roundCurrency(Number(quarter.target_amount || 0) - quarterMonthTotal);
      const lastMonthIndex = quarterMonthIndexes[quarterMonthIndexes.length - 1].index;

      normalizedMonths[lastMonthIndex] = {
        ...normalizedMonths[lastMonthIndex],
        target_amount: roundCurrency(Number(normalizedMonths[lastMonthIndex].target_amount || 0) + monthRemainder),
      };
    });
  }

  return {
    quarters: normalizedQuarters,
    months: normalizedMonths,
  };
};

const createPeriodsFromTarget = (
  startDate: string,
  endDate: string,
  targetAmount: number,
): Pick<ReportEditorState, "quarters" | "months"> => {
  if (!startDate || !endDate || !Number.isFinite(targetAmount) || targetAmount < 0) {
    return { quarters: [], months: [] };
  }

  const quarterTotals = distributeEqually(targetAmount, 4);
  const monthTotals = distributeEqually(targetAmount, 12);

  const quarters: ReplaceReportPeriodsInput["quarters"] = Array.from({ length: 4 }, (_, index) => {
    const start = addMonthsUTC(startDate, index * 3);
    const end = endOfMonthUTC(addMonthsUTC(startDate, index * 3 + 2));
    return {
      quarter_number: index + 1,
      start_date: toDateOnly(start),
      end_date: toDateOnly(end),
      target_amount: quarterTotals[index],
    };
  });

  const months: ReplaceReportPeriodsInput["months"] = Array.from({ length: 12 }, (_, index) => {
    const current = addMonthsUTC(startDate, index);
    return {
      quarter_number: Math.floor(index / 3) + 1,
      month_number: index + 1,
      month_name: MONTH_NAME_FORMATTER.format(current),
      start_date: toDateOnly(new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth(), 1))),
      end_date: toDateOnly(endOfMonthUTC(current)),
      target_amount: monthTotals[index],
    };
  });

  months[months.length - 1].end_date = endDate;
  quarters[quarters.length - 1].end_date = endDate;

  return { quarters, months };
};

const makeEditorState = (target?: ReportTargetTree | null): ReportEditorState => {
  if (target) {
    return {
      report_name: target.report_name,
      start_date: target.start_date ?? "",
      end_date: target.end_date ?? "",
      target_amount: String(target.target_amount),
      is_active: target.is_active,
      quarters:
        target.quarters.length > 0
          ? target.quarters.map((quarter) => ({
              quarter_number: quarter.quarter_number ?? 0,
              start_date: quarter.start_date ?? "",
              end_date: quarter.end_date ?? "",
              target_amount: quarter.target_amount,
            }))
          : createPeriodsFromTarget(target.start_date ?? "", target.end_date ?? "", Number(target.target_amount)).quarters,
      months:
        target.months.length > 0
          ? target.months.map((month) => ({
              quarter_number: month.quarter_number ?? 0,
              month_number: month.month_number ?? 0,
              month_name: month.month_name ?? "",
              start_date: month.start_date ?? "",
              end_date: month.end_date ?? "",
              target_amount: month.target_amount,
            }))
          : createPeriodsFromTarget(target.start_date ?? "", target.end_date ?? "", Number(target.target_amount)).months,
    };
  }

  const start = startOfCurrentFinancialYear();
  const end = new Date(Date.UTC(start.getUTCFullYear() + 1, 2, 31));
  const startDate = toDateOnly(start);
  const endDate = toDateOnly(end);

  return {
    report_name: "",
    start_date: startDate,
    end_date: endDate,
    target_amount: "",
    is_active: true,
    quarters: [],
    months: [],
  };
};

const FormSkeleton = () => (
  <div className="space-y-6">
    <Skeleton className="h-16 rounded-[24px]" />
    <Skeleton className="h-64 rounded-[28px]" />
    <Skeleton className="h-[480px] rounded-[28px]" />
  </div>
);

const canManageReportTargets = (currentUserRole: string | null | undefined) =>
  currentUserRole === "super_admin" || currentUserRole === "admin";

type ReportTargetEditorProps = {
  id?: string;
  isEdit: boolean;
  initialTarget?: ReportTargetTree | null;
};

function ReportTargetEditor({ id, isEdit, initialTarget }: ReportTargetEditorProps) {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const {
    register,
    control,
    setValue,
    getValues,
    handleSubmit,
  } = useForm<ReportEditorState>({
    mode: "onSubmit",
    defaultValues: makeEditorState(initialTarget),
  });
  const createTargetMutation = useCreateReportTargetMutation();
  const updateTargetMutation = useUpdateReportTargetMutation();
  const replacePeriodsMutation = useReplaceReportPeriodsMutation();
  const { fields: quarterFields, update: updateQuarter } = useFieldArray({
    control,
    name: "quarters",
  });
  const { fields: monthFields, update: updateMonth } = useFieldArray({
    control,
    name: "months",
  });

  const startDate = useWatch({ control, name: "start_date" }) ?? "";
  const endDate = useWatch({ control, name: "end_date" }) ?? "";
  const targetAmountValue = useWatch({ control, name: "target_amount" }) ?? "";
  const isActive = useWatch({ control, name: "is_active" }) ?? true;
  const watchedQuarters = useWatch({ control, name: "quarters" });
  const watchedMonths = useWatch({ control, name: "months" });
  const quarters = useMemo(() => watchedQuarters ?? [], [watchedQuarters]);
  const months = useMemo(() => watchedMonths ?? [], [watchedMonths]);

  const reportYearLabel = useMemo(
    () => buildReportYearLabel(startDate, endDate),
    [endDate, startDate],
  );
  const selectedFinancialYearStart = useMemo(
    () => getFinancialYearStartFromDates(startDate, endDate),
    [endDate, startDate],
  );
  const financialYearOptions = useMemo(() => {
    const currentStartYear = startOfCurrentFinancialYear().getUTCFullYear();
    return Array.from({ length: 16 }, (_, index) => {
      const startYear = currentStartYear - 5 + index;
      return {
        label: `${startYear}-${startYear + 1}`,
        value: String(startYear),
      };
    });
  }, []);
  const annualTargetAmount = Number(targetAmountValue || 0);
  const quarterTotal = useMemo(
    () => roundCurrency(quarters.reduce((sum, quarter) => sum + Number(quarter.target_amount || 0), 0)),
    [quarters],
  );
  const monthTotal = useMemo(
    () => roundCurrency(months.reduce((sum, month) => sum + Number(month.target_amount || 0), 0)),
    [months],
  );
  const quarterDifference = roundCurrency(quarterTotal - annualTargetAmount);
  const monthDifference = roundCurrency(monthTotal - annualTargetAmount);
  const quarterMonthValidation = useMemo(() => {
    return quarters.map((quarter) => {
      const mappedMonths = months.filter((month) => month.quarter_number === quarter.quarter_number);
      const total = roundCurrency(mappedMonths.reduce((sum, month) => sum + Number(month.target_amount || 0), 0));

      return {
        quarter_number: quarter.quarter_number,
        monthsCount: mappedMonths.length,
        difference: roundCurrency(total - Number(quarter.target_amount || 0)),
      };
    });
  }, [months, quarters]);

  const allocationIssues = useMemo(() => {
    const issues: string[] = [];

    if (!startDate || !endDate) {
      issues.push("Financial year start and end dates are required.");
    }
    if (startDate && endDate && endDate < startDate) {
      issues.push("Financial year end date must be after the start date.");
    }
    if (!Number.isFinite(annualTargetAmount) || annualTargetAmount < 0) {
      issues.push("Annual target must be a non-negative number.");
    }
    if (quarters.length !== 4) {
      issues.push("Exactly 4 quarter allocations are required.");
    }
    if (months.length !== 12) {
      issues.push("Exactly 12 month allocations are required.");
    }
    quarterMonthValidation.forEach((quarter) => {
      if (quarter.monthsCount !== 3) {
        issues.push(`Quarter ${quarter.quarter_number} must contain exactly 3 months.`);
      }
    });

    return issues;
  }, [annualTargetAmount, endDate, months.length, quarterMonthValidation, quarters.length, startDate]);

  const handleRegeneratePeriods = () => {
    const targetAmount = annualTargetAmount;
    const currentStartDate = getValues("start_date");
    const currentEndDate = getValues("end_date");

    if (!currentStartDate || !currentEndDate) {
      appToast.info("Set the year start and end dates before regenerating periods.");
      return;
    }

    const nextPeriods = createPeriodsFromTarget(currentStartDate, currentEndDate, targetAmount);
    setValue("quarters", nextPeriods.quarters, { shouldDirty: true });
    setValue("months", nextPeriods.months, { shouldDirty: true });
  };

  const handleFinancialYearChange = (startYearValue: string) => {
    const startYear = Number(startYearValue);
    if (!Number.isFinite(startYear)) return;

    const nextDates = buildFinancialYearDates(startYear);
    setValue("start_date", nextDates.start_date, { shouldDirty: true });
    setValue("end_date", nextDates.end_date, { shouldDirty: true });
  };

  const handleSave = async (values: ReportEditorState) => {
    const targetAmount = Number(values.target_amount || 0);
    if (allocationIssues.length > 0) {
      appToast.info(allocationIssues[0]);
      return;
    }

    const normalizedPeriods = normalizePeriodsForSave(targetAmount, values.quarters, values.months);

    const basePayload: CreateReportTargetInput = {
      report_name: values.report_name.trim() || `FY ${reportYearLabel} Revenue Target`,
      report_year: reportYearLabel,
      start_date: values.start_date,
      end_date: values.end_date,
      target_amount: targetAmount,
      is_active: values.is_active,
    };

    try {
      let targetId = id ?? "";

      if (isEdit && id) {
        await updateTargetMutation.mutateAsync({ id, payload: basePayload });
        targetId = id;
      } else {
        const created = await createTargetMutation.mutateAsync(basePayload);
        targetId = created.data.id;
      }

      await replacePeriodsMutation.mutateAsync({
        id: targetId,
        payload: {
          quarters: normalizedPeriods.quarters,
          months: normalizedPeriods.months,
        },
      });

      dispatch(setReportsSelectedTargetId(targetId));
      dispatch(setReportsSelectedMonthNumber(null));
      dispatch(setReportsSelectedProjectId(null));
      navigate("/reports");
    } catch (error) {
      if (error instanceof Error) {
        appToast.error(error.message);
      }
    }
  };

  return (
    <form className="min-h-full space-y-6 pb-4 md:pb-6" onSubmit={handleSubmit(handleSave)}>
      <FormSection className="rounded-[28px] p-5 dark:bg-neutral-950 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-500">Report Setup</p>
            <h1 className="mt-2 text-2xl font-semibold text-neutral-900 dark:text-white md:text-3xl">
              {isEdit ? "Edit Target Configuration" : "Create New Target"}
            </h1>
            <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
              This page saves directly to the report target APIs. Set the year target first, generate quarter and month rows, then save.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="secondary" className="h-10 rounded-xl px-4" onClick={() => navigate("/reports")}>
              <ArrowLeft className="h-4 w-4" />
              Back to Reports
            </Button>
            <Button
              type="submit"
              variant="primary"
              className="btn-primary h-10 rounded-xl px-4 text-white"
              loading={createTargetMutation.isPending || updateTargetMutation.isPending || replacePeriodsMutation.isPending}
            >
              <Save className="h-4 w-4" />
              {isEdit ? "Save Changes" : "Create Target"}
            </Button>
          </div>
        </div>
      </FormSection>

      <FormSection className="rounded-[28px] p-5 dark:bg-neutral-950 md:p-6">
        <FormSectionHeader
          icon={BarChart3}
          title="Target Overview"
          description="Set the reporting year, annual target, and target status before adjusting quarter and month allocations."
        />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Select
            label="Financial Year"
            value={selectedFinancialYearStart}
            options={financialYearOptions}
            onChange={(event) => handleFinancialYearChange(event.target.value)}
          />
          <Input
            label="Target Name"
            {...register("report_name")}
          />
          <Input label="Report Year" value={reportYearLabel} disabled />
          <Input
            label="Start Date"
            type="date"
            {...register("start_date")}
          />
          <Input
            label="End Date"
            type="date"
            {...register("end_date")}
          />
          <Input
            label="Annual Target"
            type="number"
            min="0"
            step="0.01"
            {...register("target_amount")}
          />
          <Select
            label="Status"
            value={isActive ? "active" : "inactive"}
            options={[
              { label: "Active", value: "active" },
              { label: "Inactive", value: "inactive" },
            ]}
            onChange={(event) =>
              setValue("is_active", event.target.value === "active", { shouldDirty: true })
            }
          />
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-400">Annual Target</p>
            <p className="mt-2 text-xl font-semibold text-neutral-900 dark:text-white">
              {formatCurrency(annualTargetAmount)}
            </p>
          </div>
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-400">Quarter Total</p>
            <p className="mt-2 text-xl font-semibold text-neutral-900 dark:text-white">
              {formatCurrency(quarterTotal)}
            </p>
            <p className={`mt-1 text-xs ${isMatchingAmount(quarterDifference, 0) ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}>
              Difference {formatCurrency(quarterDifference)}
            </p>
          </div>
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-400">Month Total</p>
            <p className="mt-2 text-xl font-semibold text-neutral-900 dark:text-white">
              {formatCurrency(monthTotal)}
            </p>
            <p className={`mt-1 text-xs ${isMatchingAmount(monthDifference, 0) ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}>
              Difference {formatCurrency(monthDifference)}
            </p>
          </div>
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-400">Validation</p>
            <p className="mt-2 text-xl font-semibold text-neutral-900 dark:text-white">
              {allocationIssues.length === 0 ? "Ready" : `${allocationIssues.length} issues`}
            </p>
            <p className={`mt-1 text-xs ${allocationIssues.length === 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
              {allocationIssues.length === 0 ? "Minor amount differences will be auto-balanced on save." : allocationIssues[0]}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-brand-200 bg-brand-50/70 px-4 py-3 text-sm dark:border-brand-500/20 dark:bg-brand-500/10">
          <div>
            <p className="font-semibold text-brand-700 dark:text-brand-300">Auto-distribution helper</p>
            <p className="text-brand-600/80 dark:text-brand-300/80">
              Generate equal quarter and month splits from the annual target and selected financial year. You can edit values manually; small remainders are auto-balanced on save.
            </p>
          </div>
          <Button type="button" variant="secondary" className="h-10 rounded-xl px-4" onClick={handleRegeneratePeriods}>
            <RefreshCw className="h-4 w-4" />
            Generate Allocation
          </Button>
        </div>

        {allocationIssues.length > 0 ? (
          <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 dark:border-rose-500/20 dark:bg-rose-500/10">
            <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">Resolve these before saving</p>
            <ul className="mt-2 space-y-1 text-sm text-rose-700/90 dark:text-rose-300/90">
              {allocationIssues.slice(0, 4).map((issue) => (
                <li key={issue}>• {issue}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </FormSection>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <FormSection className="rounded-[28px] p-5 dark:bg-neutral-950 md:p-6">
          <FormSectionHeader
            icon={CalendarRange}
            title="Quarter Targets"
            description="Review and adjust the four quarter ranges and values that feed the annual report target."
          />
          <div className="grid gap-4 md:grid-cols-2">
            {quarterFields.map((quarter, index) => (
              <div
                key={quarter.id}
                className="rounded-3xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-900"
              >
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-neutral-400">
                      Quarter {quarter.quarter_number}
                    </p>
                    <p className="mt-1 text-lg font-semibold text-neutral-900 dark:text-white">
                      {formatCurrency(quarter.target_amount)}
                    </p>
                  </div>
                  <span className="rounded-full border border-neutral-200 px-3 py-1 text-xs font-semibold text-neutral-600 dark:border-neutral-700 dark:text-neutral-300">
                    {SHORT_MONTH_NAME_FORMATTER.format(new Date(`${quarter.start_date}T00:00:00Z`))} - {SHORT_MONTH_NAME_FORMATTER.format(new Date(`${quarter.end_date}T00:00:00Z`))}
                  </span>
                </div>
                <div className="grid gap-3">
                  <Input
                    label="Start Date"
                    type="date"
                    value={quarters[index]?.start_date ?? ""}
                    onChange={(event) =>
                      updateQuarter(index, {
                        ...quarters[index],
                        start_date: event.target.value,
                      })
                    }
                  />
                  <Input
                    label="End Date"
                    type="date"
                    value={quarters[index]?.end_date ?? ""}
                    onChange={(event) =>
                      updateQuarter(index, {
                        ...quarters[index],
                        end_date: event.target.value,
                      })
                    }
                  />
                  <Input
                    label="Quarter Target"
                    type="number"
                    min="0"
                    step="0.01"
                    value={quarters[index]?.target_amount ?? 0}
                    onChange={(event) =>
                      updateQuarter(index, {
                        ...quarters[index],
                        target_amount: Number(event.target.value || 0),
                      })
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        </FormSection>

        <FormSection className="rounded-[28px] p-5 dark:bg-neutral-950 md:p-6">
          <div className="mb-4 flex items-start justify-between gap-3">
            <FormSectionHeader
              icon={CalendarRange}
              title="Month Targets"
              description="Fine-tune the 12 month allocations that roll up into each quarter and the annual total."
              className="mb-0"
            />
            <span className="rounded-full border border-neutral-200 px-3 py-1 text-xs font-semibold text-neutral-600 dark:border-neutral-700 dark:text-neutral-300">
              {months.length} months
            </span>
          </div>
          <div className="grid max-h-[900px] gap-3 overflow-y-auto pr-1">
            {monthFields.map((month, index) => (
              <div
                key={month.id}
                className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-900"
              >
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-neutral-900 dark:text-white">{month.month_name}</p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      Q{month.quarter_number} • Month {month.month_number}
                    </p>
                  </div>
                  <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
                    {formatCurrency(month.target_amount)}
                  </span>
                </div>
                <div className="grid gap-3">
                  <Input
                    label="Start Date"
                    type="date"
                    value={months[index]?.start_date ?? ""}
                    onChange={(event) =>
                      updateMonth(index, {
                        ...months[index],
                        start_date: event.target.value,
                      })
                    }
                  />
                  <Input
                    label="End Date"
                    type="date"
                    value={months[index]?.end_date ?? ""}
                    onChange={(event) =>
                      updateMonth(index, {
                        ...months[index],
                        end_date: event.target.value,
                      })
                    }
                  />
                  <Input
                    label="Month Target"
                    type="number"
                    min="0"
                    step="0.01"
                    value={months[index]?.target_amount ?? 0}
                    onChange={(event) =>
                      updateMonth(index, {
                        ...months[index],
                        target_amount: Number(event.target.value || 0),
                      })
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        </FormSection>
      </div>
    </form>
  );
}

export default function ReportTargetFormPage() {
  const navigate = useNavigate();
  const currentUserRole = useAppSelector((state) => state.auth.user?.role ?? null);
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const canManageReports = canManageReportTargets(currentUserRole);
  const { data: targetDetailData, isLoading } = useGetReportTargetByIdQuery(canManageReports ? id : undefined);

  if (!canManageReports) {
    return (
      <div className="min-h-full space-y-6 pb-4 md:pb-6">
        <div className="rounded-[28px] border border-neutral-200 bg-white p-8 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
          <h1 className="text-2xl font-semibold text-neutral-900 dark:text-white">Report Target Access</h1>
          <p className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">
            Only super admin can create, update, or reallocate report targets.
          </p>
          <div className="mt-5">
            <Button type="button" variant="secondary" onClick={() => navigate("/reports")}>
              <ArrowLeft className="h-4 w-4" />
              Back to Reports
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (isEdit && isLoading) {
    return (
      <div className="min-h-full space-y-6 pb-4 md:pb-6">
        <FormSkeleton />
      </div>
    );
  }

  return (
    <ReportTargetEditor
      key={id ?? "new-report-target"}
      id={id}
      isEdit={isEdit}
      initialTarget={targetDetailData?.data}
    />
  );
}
