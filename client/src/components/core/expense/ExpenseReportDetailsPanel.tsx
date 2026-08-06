import React, { useMemo, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { useProjectsQuery } from "@/services/operations/expenseAPI";
import type { ExpenseFormValues } from "./expense.types";

interface ExpenseReportDetailsPanelProps {
  children: React.ReactNode;
  /** When false, collapse control is hidden and panel is always expanded (e.g. read-only) */
  allowCollapse?: boolean;
}

const formatDate = (iso: string) => {
  if (!iso?.trim()) return "";
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

/**
 * Wraps expense details fields: on small screens it can collapse to a summary row;
 * on lg+ it behaves as a sticky sidebar card (desktop “side panel” feel).
 */
const ExpenseReportDetailsPanel: React.FC<ExpenseReportDetailsPanelProps> = ({
  children,
  allowCollapse = true,
}) => {
  const [open, setOpen] = useState(true);
  const { control } = useFormContext<ExpenseFormValues>();
  const { data: projects = [] } = useProjectsQuery();

  const [soCode, visitPurpose, visitDateFrom, visitDateTo, projectsField] = useWatch({
    control,
    name: ["soCode", "visitPurpose", "visitDateFrom", "visitDateTo", "projects"],
  });

  const projectLabels = useMemo(() => {
    const ids = (projectsField ?? [])
      .map((p) => String(p?.value ?? "").trim())
      .filter(Boolean);
    if (ids.length === 0) return [];
    const map = new Map(projects.map((p) => [p.id, p.name]));
    return ids.map((id) => map.get(id) ?? id);
  }, [projects, projectsField]);

  const previewParts = useMemo(() => {
    const chunks: string[] = [];
    if (soCode?.trim()) chunks.push(`SO ${soCode.trim()}`);
    if (visitDateFrom || visitDateTo) {
      const a = formatDate(String(visitDateFrom ?? ""));
      const b = formatDate(String(visitDateTo ?? ""));
      if (a && b) chunks.push(`${a} → ${b}`);
      else if (a) chunks.push(`From ${a}`);
      else if (b) chunks.push(`To ${b}`);
    }
    if (projectLabels.length) {
      chunks.push(projectLabels.length === 1 ? projectLabels[0] : `${projectLabels.length} projects`);
    }
    if (visitPurpose?.trim()) chunks.push(visitPurpose.trim());
    return chunks;
  }, [soCode, visitDateFrom, visitDateTo, visitPurpose, projectLabels]);

  const previewLine = previewParts.length
    ? previewParts.join(" · ")
    : "Add project, SO code, visit dates, and contacts";

  return (
    <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-card dark:border-neutral-dark-300 dark:bg-neutral-dark-100 sm:rounded-2xl lg:max-h-[calc(100vh-6.5rem)] lg:overflow-hidden lg:shadow-lg">
      {allowCollapse ? (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex w-full items-center gap-3 border-b border-neutral-200 bg-gradient-to-r from-slate-50 to-gray-50 px-3 py-2.5 text-left transition-colors hover:from-slate-100 hover:to-gray-100 dark:border-neutral-dark-300 dark:from-neutral-dark-200 dark:to-neutral-dark-100 dark:hover:from-neutral-dark-300 dark:hover:to-neutral-dark-200 lg:hidden"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-600 shadow-sm">
            <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-dark-600">
              Expense details
            </p>
            <p className="mt-0.5 line-clamp-2 text-[13px] font-medium text-neutral-800 dark:text-neutral-dark-950">
              {previewLine}
            </p>
          </div>
          <svg
            className={`h-5 w-5 shrink-0 text-neutral-400 transition-transform dark:text-neutral-dark-500 ${open ? "rotate-180" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      ) : null}

      <div
        className={
          allowCollapse
            ? `${open ? "block" : "hidden"} lg:block lg:max-h-[calc(100vh-6.5rem)] lg:overflow-y-auto lg:overscroll-contain`
            : "lg:max-h-[calc(100vh-6.5rem)] lg:overflow-y-auto lg:overscroll-contain"
        }
      >
        {children}
      </div>
    </div>
  );
};

export default ExpenseReportDetailsPanel;
