import React, { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { Pencil, Printer, Trash2, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import Button from "@/components/common/Button";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import {
  useAddExpenseItem,
  useApproveExpenseItem,
  expenseKeys,
  openExpensePdf,
  useDeleteExpenseItem,
  useExpense,
  useProjectsQuery,
  useRejectExpenseItem,
  useUpdateExpenseItem,
} from "@/services/operations/expenseAPI";
import appToast from "@/components/common/toast";
import { api, getErrorMessage } from "@/services/api";
import { expenseEndpoints } from "@/services/endpoints";
import { uploadDocumentFile } from "@/services/operations/documentAPI";
import { useAppSelector } from "@/store/hooks";
import ExpenseActionModal from "./ExpenseActionModal";
import ExpenseForm from "./ExpenseForm";
import ExpenseItemCard from "./ExpenseItemCard";
import ExpenseItemModal from "./ExpenseItemModal";
import ExpenseReportDetailsPanel from "./ExpenseReportDetailsPanel";
import ExpenseSummary from "./ExpenseSummary";
import { deriveExpenseStatus } from "./expenseStatus";
import {
  getExpenseDetailRows,
  getExpenseDisplaySubtitle,
  getExpenseDisplayTitle,
  isExpenseDetailsComplete,
  mapExpensePayload,
  mapExpenseToFormValues,
  mapItemPayload,
  mapItemToFormValues,
  isAllowedExpenseReceiptFile,
  normalizeExpenseForClient,
} from "./expenseFormConfig";
import {
  canAddExpenseItems,
  canDeleteExpenseRecord,
  canDeleteExpenseItem,
  canEditExpenseRecord,
  canEditExpenseItem,
  canReviewExpenseItems,
  isExpenseSuperUser,
} from "./expensePermissions";
import type { Expense, ExpenseFormValues, ExpenseItem, ExpenseItemFormValues } from "./expense.types";
import { useNavigate } from "react-router-dom";

const STATUS_COLORS: Record<string, string> = {
  draft: "bg-neutral-100 text-neutral-600 border-neutral-200 dark:bg-neutral-dark-200 dark:text-neutral-dark-800 dark:border-neutral-dark-300",
  submitted: "bg-info-50 text-info-600 border-info-100 dark:bg-info-dark-50/20 dark:text-info-dark-900 dark:border-info-dark-100",
  approved: "bg-success-50 text-success-600 border-success-100 dark:bg-success-dark-50/20 dark:text-success-dark-900 dark:border-success-dark-100",
  partially_approved: "bg-warning-50 text-warning-600 border-warning-100 dark:bg-warning-dark-50/20 dark:text-warning-dark-900 dark:border-warning-dark-100",
  rejected: "bg-error-50 text-error-600 border-error-100 dark:bg-error-dark-50/20 dark:text-error-dark-900 dark:border-error-dark-100",
};

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  submitted: "Submitted",
  approved: "Approved",
  partially_approved: "Partially Approved",
  rejected: "Rejected",
};

const toStringArray = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value.map((entry) => String(entry ?? "").trim()).filter(Boolean);
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return [];

    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((entry) => String(entry ?? "").trim()).filter(Boolean);
      }
    } catch {
      return [trimmed];
    }
  }

  return [];
};

const toProjectValueArray = (value: unknown): Array<Record<string, unknown> | string> => {
  if (Array.isArray(value)) {
    return value
      .map((entry) => {
        if (entry && typeof entry === "object") {
          return entry as Record<string, unknown>;
        }
        const normalized = String(entry ?? "").trim();
        return normalized || null;
      })
      .filter(Boolean) as Array<Record<string, unknown> | string>;
  }

  if (value && typeof value === "object") {
    return [value as Record<string, unknown>];
  }

  return toStringArray(value);
};

const pickDisplayValue = (...values: unknown[]) => {
  for (const value of values) {
    const normalized = String(value ?? "").trim();
    if (normalized) {
      return normalized;
    }
  }

  return "";
};

const isUuidLike = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.trim());

const stripTrailingUuid = (value: string) => {
  const text = String(value ?? "").trim();
  if (!text) return "";

  const match = text.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
  if (!match?.index && match?.index !== 0) return text;

  const prefix = text
    .slice(0, match.index)
    .replace(/[\s,.-]+$/, "")
    .trim();
  return prefix || text;
};

interface Props {
  expenseId: string;
  summaryExpense?: Expense | null;
  onBack?: () => void;
}

const ExpenseDetailPage: React.FC<Props> = ({ expenseId, summaryExpense, onBack }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { id: currentUserId, department: userDepartment } = useAppSelector((state) => state.auth.user!);
  const isSalesUser = userDepartment?.toLowerCase() === "sales";
  const currentUserRole = useAppSelector((state) => state.auth.user?.role ?? null);
  const permissions = useAppSelector((state) => state.auth.permissions);
  const { data: expense, isLoading, isError } = useExpense(expenseId);
  const { data: projectOptions = [] } = useProjectsQuery();

  const deleteItem = useDeleteExpenseItem(expenseId);
  const approveItem = useApproveExpenseItem(expenseId);
  const rejectItem = useRejectExpenseItem(expenseId);
  const updateItem = useUpdateExpenseItem(expenseId);
  const addItem = useAddExpenseItem(expenseId);

  const [pendingDeleteItemId, setPendingDeleteItemId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<ExpenseItem | null>(null);
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isSavingExpense, setIsSavingExpense] = useState(false);
  const editMethods = useForm<ExpenseFormValues>({
    defaultValues: {
      projects: [{ value: "" }],
      soCode: "",
      visitPurpose: "",
      visitDateFrom: "",
      visitDateTo: "",
      avgHours: "",
      contactNumbers: [{ value: "" }],
      contactFiles: undefined,
      contactFileUrls: undefined,
      contactFileNames: undefined,
    },
  });

  // visitDateFrom and visitDateTo will be retrieved from normalizedExpense below

  const handlePrintExpense = async () => {
    if (isPrinting) return;
    setIsPrinting(true);
    try {
      await openExpensePdf(expenseId);
    } finally {
      setIsPrinting(false);
    }
  };

  const displayExpenseSource = expense ?? summaryExpense ?? null;

  if (isLoading && !displayExpenseSource) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
          <p className="text-sm text-neutral-500 dark:text-neutral-dark-600">Loading expense…</p>
        </div>
      </div>
    );
  }

  if (isError && !displayExpenseSource) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <div className="text-center">
          <p className="text-sm font-semibold text-error-600 dark:text-error-dark-500">Failed to load expense</p>
          <p className="mt-1 text-xs text-neutral-400 dark:text-neutral-dark-500">Please try refreshing the page</p>
        </div>
      </div>
    );
  }

  const normalizedExpense = normalizeExpenseForClient(displayExpenseSource);
  if (!normalizedExpense) return null;
  const canEditExpense = canEditExpenseRecord(
    normalizedExpense,
    currentUserId,
    currentUserRole,
    permissions,
  ) && normalizedExpense.can_edit !== false;
  const canDeleteExpense = canDeleteExpenseRecord(
    normalizedExpense,
    currentUserId,
    currentUserRole,
    permissions,
  ) && normalizedExpense.can_delete !== false;

  useEffect(() => {
    if (!editOpen || !normalizedExpense) return;
    editMethods.reset(mapExpenseToFormValues(normalizedExpense));
  }, [editMethods, editOpen, normalizedExpense]);

  const uploadContactFilesIfNeeded = async (
    values: ExpenseFormValues,
    projectId?: string,
  ) => {
    const existingFileUrls = values.contactFileUrls?.filter(Boolean) ?? [];

    if (values.contactFiles?.length) {
      const uploadedDocuments = await Promise.all(
        values.contactFiles.map((file) =>
          uploadDocumentFile({
            file,
            project_id: projectId,
            usage: "expense_contact_file",
          }),
        ),
      );

      return {
        contactFileUrls: [
          ...existingFileUrls,
          ...uploadedDocuments.map((document) => document.file_path).filter(Boolean),
        ],
        contactFileNames: values.contactFileNames?.filter(Boolean) ?? values.contactFiles.map((file) => file.name),
      };
    }

    return {
      contactFileUrls: existingFileUrls,
      contactFileNames: values.contactFileNames?.filter(Boolean) ?? undefined,
    };
  };

  const handleSaveExpense = async () => {
    const values = editMethods.getValues();
    if (!isExpenseDetailsComplete(values, isSalesUser)) {
      appToast.error("Complete expense details before saving");
      return;
    }

    setIsSavingExpense(true);
    try {
      const uploadedContactDetails = await uploadContactFilesIfNeeded(
        values,
        normalizedExpense.project_id?.[0] ?? values.projects.find((project) => project.value)?.value,
      );
      const payloadValues: ExpenseFormValues = {
        ...values,
        contactFiles: undefined,
        contactFileUrls: uploadedContactDetails.contactFileUrls,
        contactFileNames: uploadedContactDetails.contactFileNames,
      };

      const response = await api.patch(
        expenseEndpoints.UPDATE_EXPENSE(expenseId),
        mapExpensePayload(payloadValues, normalizedExpense.status),
      );

      appToast.success(response.data?.message || "Expense updated successfully");
      await queryClient.invalidateQueries({ queryKey: expenseKeys.detail(expenseId) });
      await queryClient.invalidateQueries({ queryKey: ["expenses"] });
      setEditOpen(false);
    } catch (error: unknown) {
      appToast.error(getErrorMessage(error));
    } finally {
      setIsSavingExpense(false);
    }
  };

  const handleDeleteExpense = async () => {
    setIsSavingExpense(true);
    try {
      const response = await api.delete(expenseEndpoints.DELETE_EXPENSE(expenseId));
      appToast.success(response.data?.message || "Expense deleted successfully");
      await queryClient.invalidateQueries({ queryKey: ["expenses"] });
      setDeleteOpen(false);
      if (onBack) {
        onBack();
      } else {
        navigate("/expense");
      }
    } catch (error: unknown) {
      appToast.error(getErrorMessage(error));
    } finally {
      setIsSavingExpense(false);
    }
  };

  const canReviewItems = canReviewExpenseItems(currentUserRole, permissions);
  const isSuperUser = isExpenseSuperUser(currentUserRole, permissions);
  const canAddItems = canAddExpenseItems(
    normalizedExpense,
    currentUserId,
    currentUserRole,
    permissions,
  );
  const displayStatus = deriveExpenseStatus(normalizedExpense);
  const detailRows = getExpenseDetailRows(normalizedExpense);
  const detailRowMap = Object.fromEntries(
    detailRows.map((row) => [row.label, row.value]),
  ) as Record<string, string>;
  const rawExpenseRecord = displayExpenseSource as unknown as Record<string, unknown>;
  const projectEntries = [
    ...toProjectValueArray(rawExpenseRecord.project_names),

  ];
  const resolvedProjectIds = [
    ...(normalizedExpense.project_id ?? []),
    ...projectEntries.map((entry) =>
      typeof entry === "string"
        ? entry
        : pickDisplayValue(entry.id, entry.project_id, entry.value),
    ),
  ].filter((value, index, array) => value && array.indexOf(value) === index);
  const resolvedProjectNames = [
    ...(normalizedExpense.project_names ?? []).map(stripTrailingUuid).filter(Boolean),
    ...projectEntries.map((entry) => {
      if (typeof entry === "string") {
        const trimmed = entry.trim();
        const fromOption = projectOptions.find((project) => project.id === trimmed)?.name;
        if (fromOption) return fromOption;
        if (isUuidLike(trimmed)) return "";
        return stripTrailingUuid(trimmed);
      }
      return stripTrailingUuid(
        pickDisplayValue(entry.name, entry.project_name, entry.label, entry.title),
      );
    }),
  ]
    .filter((value, index, array) => value && array.indexOf(value) === index)
    .concat(
      resolvedProjectIds
        .map((projectId) => projectOptions.find((project) => project.id === projectId)?.name)
        .filter((value): value is string => Boolean(value)),
    )
    .filter((value, index, array) => value && array.indexOf(value) === index)
    .join(", ");
  const updatedByDisplay =
    pickDisplayValue(
      rawExpenseRecord.updated_by_name,
      rawExpenseRecord.updatedByName,
      normalizedExpense.updated_by_name,
      detailRowMap["Updated By"],
      rawExpenseRecord.updated_by,
      normalizedExpense.updated_by,
    ) || "Not available";
  const createdByDisplay =
    pickDisplayValue(
      rawExpenseRecord.created_by_name,
      rawExpenseRecord.createdByName,
      normalizedExpense.created_by_name,
      detailRowMap["Created By"],
      rawExpenseRecord.created_by,
      normalizedExpense.created_by,
    ) || "Not available";
  const approvedByDisplay =
    pickDisplayValue(
      rawExpenseRecord.approved_by_name,
      rawExpenseRecord.approvedByName,
      normalizedExpense.approved_by_name,
      detailRowMap["Approved By"],
      rawExpenseRecord.approved_by,
      normalizedExpense.approved_by,
    ) || "Not available";

  const displayItems = normalizedExpense.items.map((item) => ({
    ...item,
    can_edit:
      canEditExpenseItem(normalizedExpense, item, currentUserId, currentUserRole, permissions) &&
      (displayStatus === "draft" || item.can_edit !== false),
    can_delete:
      canDeleteExpenseItem(normalizedExpense, item, currentUserId, currentUserRole, permissions) &&
      (displayStatus === "draft" || item.can_delete !== false),
    can_approve:
      (displayStatus === "submitted" || displayStatus === "partially_approved") &&
      canReviewItems &&
      item.status === "pending" &&
      item.can_approve !== false &&
      (isSuperUser || currentUserId !== normalizedExpense.created_by),
  }));

  const uploadReceiptIfNeeded = async (values: ExpenseItemFormValues) => {
    const existingReceipts = (() => {
      if (!values.receipt?.trim()) return [] as string[];
      try {
        const parsed = JSON.parse(values.receipt);
        if (Array.isArray(parsed)) {
          return parsed.map((entry) => String(entry ?? "").trim()).filter(Boolean);
        }
      } catch {
        return [values.receipt.trim()];
      }
      return [values.receipt.trim()];
    })();

    if (values.receiptFiles?.length) {
      const invalid = values.receiptFiles.filter((file) => !isAllowedExpenseReceiptFile(file));
      if (invalid.length) {
        appToast.error("Only PNG/JPG/JPEG/PDF files are allowed for receipts");
        throw new Error("Unsupported receipt file type");
      }
      const uploadedReceipts = await Promise.all(
        values.receiptFiles.map((file) =>
          uploadDocumentFile({
            file,
            project_id: normalizedExpense.project_id?.[0],
            usage: "expense_receipt",
          }),
        ),
      );
      return [
        ...existingReceipts,
        ...uploadedReceipts.map((document) => document.file_path).filter(Boolean),
      ];
    }

    return existingReceipts.length > 0 ? existingReceipts : undefined;
  };

  const visitDurationDisplay =
    detailRowMap["Visit Duration"] !== "Not added" && detailRowMap["Visit Duration"]?.includes(" to ")
      ? detailRowMap["Visit Duration"].split(" to ").filter(Boolean).join(" → ")
      : detailRowMap["Visit Duration"];

  const detailFieldClass =
    "rounded-md border border-neutral-100 bg-neutral-50/90 px-2 py-1 dark:border-neutral-dark-300 dark:bg-neutral-900 sm:px-2.5 sm:py-1.5";
  const detailLabelClass =
    "text-[10px] font-semibold uppercase tracking-wide text-neutral-400 dark:text-neutral-dark-500";
  const detailValueClass =
    "mt-0.5 break-words text-xs font-medium leading-snug text-neutral-900 dark:text-neutral-dark-950 sm:text-[13px]";

  return (
    <div className="min-h-screen w-full min-w-0 overflow-x-hidden bg-neutral-50 px-0 pb-2 pt-1 dark:bg-neutral-dark-50 sm:px-1 sm:pb-4 sm:pt-2 md:px-2">
      <div className="w-full min-w-0 space-y-2 overflow-x-hidden sm:space-y-3">
        <div className="flex min-w-0 flex-row items-start justify-between gap-2 sm:gap-4">
          <div className="min-w-0 flex-1 pr-1">
            {onBack ? (
              <button
                type="button"
                onClick={onBack}
                className="mb-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-600 transition-colors hover:text-brand-700 sm:text-xs"
              >
                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
                Back
              </button>
            ) : null}
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <h1 className="min-w-0 max-w-full break-words text-[15px] font-bold leading-snug text-neutral-900 dark:text-neutral-dark-950 sm:text-lg">
                {getExpenseDisplayTitle(displayExpenseSource)}
              </h1>
              <span
                className={`inline-flex shrink-0 items-center rounded-full border px-1.5 py-px text-[10px] font-semibold sm:px-2 sm:text-xs ${STATUS_COLORS[displayStatus] ?? ""}`}
              >
                {STATUS_LABELS[displayStatus] ?? displayStatus}
              </span>
            </div>
            {getExpenseDisplaySubtitle(displayExpenseSource) ? (
              <p className="mt-0.5 max-w-full break-words text-[11px] leading-snug text-neutral-500 dark:text-neutral-dark-600 sm:text-xs">
                {getExpenseDisplaySubtitle(displayExpenseSource)}
              </p>
            ) : null}
          </div>
          <div className="shrink-0 pt-0.5 sm:pt-1">
            <div className="flex flex-wrap items-center justify-end gap-2">
              {canEditExpense ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="flex items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 sm:gap-1.5 sm:px-3 sm:py-2"
                  onClick={() => navigate("/expense", { state: { autoEditExpense: true, summaryExpense: normalizedExpense } })}
                >
                  <Pencil size={14} className="sm:h-4 sm:w-4" />
                  <span className="hidden min-[340px]:inline text-[11px] font-semibold sm:text-xs">Edit</span>
                </Button>
              ) : null}
              {canDeleteExpense ? (
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  className="flex items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 sm:gap-1.5 sm:px-3 sm:py-2"
                  onClick={() => setDeleteOpen(true)}
                >
                  <Trash2 size={14} className="sm:h-4 sm:w-4" />
                  <span className="hidden min-[340px]:inline text-[11px] font-semibold sm:text-xs">Delete</span>
                </Button>
              ) : null}
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handlePrintExpense}
                disabled={isPrinting}
                className="flex items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-white sm:gap-1.5 sm:px-3 sm:py-2 disabled:opacity-70"
              >
                {isPrinting ? (
                  <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <Printer size={14} className="sm:h-4 sm:w-4" />
                )}
                <span className="hidden min-[340px]:inline text-[11px] font-semibold sm:text-xs">
                  {isPrinting ? "Opening…" : "Print"}
                </span>
              </Button>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white dark:border-neutral-dark-300 dark:bg-neutral-900 sm:rounded-xl">
          <div className="border-b border-neutral-100 bg-gradient-to-r from-neutral-50 to-neutral-100 px-2 py-1.5 dark:border-neutral-dark-300 dark:from-neutral-900 dark:to-neutral-900 sm:px-3 sm:py-2">
            <div className="flex items-center gap-2 ">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-600 shadow-sm">
                <svg className="h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h2 className="text-xs font-bold text-neutral-900 dark:text-neutral-dark-950 sm:text-sm">Details</h2>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 p-2 sm:grid-cols-2 sm:p-2.5 lg:grid-cols-3">
            <div className={`${detailFieldClass} sm:col-span-2 lg:col-span-3`}>
              <p className={detailLabelClass}>Projects</p>
              <p className={detailValueClass}>{resolvedProjectNames || detailRowMap["Projects"]}</p>
            </div>
            <div className={detailFieldClass}>
              <p className={detailLabelClass}>SO Code</p>
              <p className={`${detailValueClass} font-semibold`}>{detailRowMap["SO Code"]}</p>
            </div>
            <div className={detailFieldClass}>
              <p className={detailLabelClass}>Contact</p>
              <p className={detailValueClass}>{detailRowMap["Contact No"]}</p>
            </div>
            <div className={`${detailFieldClass} sm:col-span-2 lg:col-span-3`}>
              <p className={detailLabelClass}>Visit purpose</p>
              <p className={detailValueClass}>{detailRowMap["Visit Purpose"]}</p>
            </div>
            <div className={`${detailFieldClass} sm:col-span-2 lg:col-span-3`}>
              <p className={detailLabelClass}>Visit duration</p>
              <p className={detailValueClass}>{visitDurationDisplay}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 border-t border-neutral-100 p-2 dark:border-neutral-dark-300 sm:grid-cols-2 sm:p-2.5 lg:grid-cols-3 dark:bg-neutral-900">
            {(
              [
                ["Created By", createdByDisplay],
                ["Submitted At", detailRowMap["Submitted At"]],
                ["Updated By", updatedByDisplay],
                ["Approved By", approvedByDisplay],
                ["Approved At", detailRowMap["Approved At"]],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className={detailFieldClass}>
                <p className={detailLabelClass}>{label}</p>
                <p className={`${detailValueClass} text-neutral-800 dark:text-neutral-dark-900`}>{value}</p>
              </div>
            ))}
          </div>
        </div>

        <ExpenseSummary items={displayItems} />

        <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white dark:border-neutral-dark-300 dark:bg-neutral-900 sm:rounded-xl">
          <div className="flex flex-row items-center justify-between gap-2 border-b border-neutral-100 bg-gradient-to-r from-neutral-50 to-neutral-100 px-2 py-1.5 dark:border-neutral-dark-300 
          dark:from-neutral-900 dark:to-neutral-900 sm:px-3 sm:py-2 ">
            <div className="flex min-w-0 min-h-0 items-center gap-1.5 sm:gap-2">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-brand-600 shadow-sm sm:h-7 sm:w-7">
                <svg className="h-3 w-3 text-white sm:h-3.5 sm:w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <div className="min-w-0">
                <h2 className="text-[11px] font-bold leading-tight text-neutral-900 dark:text-neutral-dark-950 sm:text-sm ">Items</h2>
                <p className="text-[10px] leading-tight text-neutral-500 dark:text-neutral-dark-600 sm:text-xs">
                  {displayItems.length} line{displayItems.length !== 1 ? "s" : ""}
                </p>
              </div>
            </div>
            {canAddItems ? (
              <button
                type="button"
                onClick={() => setIsAddingItem(true)}
                className="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg bg-brand-600 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm transition-colors hover:bg-brand-700 sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs"
              >
                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                Add
              </button>
            ) : null}
          </div>

          <div className="min-w-0 px-2 py-2 sm:px-3 sm:py-3 md:px-4">
            {displayItems.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-8">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-100 dark:bg-neutral-dark-200">
                  <svg className="h-5 w-5 text-neutral-300 dark:text-neutral-dark-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
                <div className="text-center">
                  <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-dark-900">No items yet</p>
                  <p className="text-[11px] text-neutral-400 dark:text-neutral-dark-500">Nothing recorded for this report</p>
                </div>
              </div>
            ) : (
              <div className="grid w-full min-w-0 grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
                {displayItems.map((item) => (
                  <ExpenseItemCard
                    key={item.id}
                    item={item}
                    onEdit={setEditingItem}
                    onDelete={setPendingDeleteItemId}
                    onApprove={(itemId, approvedAmount) => approveItem.mutate({ itemId, approvedAmount })}
                    onReject={(itemId, rejectionReason) => rejectItem.mutate({ itemId, rejectionReason })}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Modals ── */}
      <ExpenseActionModal
        isOpen={Boolean(pendingDeleteItemId)}
        title="Delete expense item"
        description="Delete this expense item permanently?"
        confirmLabel="Delete"
        tone="danger"
        isLoading={deleteItem.isPending}
        onClose={() => setPendingDeleteItemId(null)}
        onConfirm={() => {
          if (!pendingDeleteItemId) return;
          deleteItem.mutate(pendingDeleteItemId, {
            onSuccess: () => setPendingDeleteItemId(null),
          });
        }}
      />

      <ExpenseItemModal
        isOpen={isAddingItem}
        mode="add"
        isSubmitting={addItem.isPending}
        onClose={() => {
          if (addItem.isPending) return;
          setIsAddingItem(false);
        }}
        onDone={async (values) => {
          try {
            const receiptUrl = await uploadReceiptIfNeeded(values);
            await addItem.mutateAsync(mapItemPayload(values, receiptUrl, userDepartment));
            setIsAddingItem(false);
          } catch (error: unknown) {
            appToast.error(getErrorMessage(error));
          }
        }}
        visitDateFrom={normalizedExpense?.visit_date_from}
        visitDateTo={normalizedExpense?.visit_date_to}
      />

      <ExpenseItemModal
        isOpen={Boolean(editingItem)}
        mode="edit"
        defaultValues={editingItem ? mapItemToFormValues(editingItem) : undefined}
        isSubmitting={updateItem.isPending}
        onClose={() => {
          if (updateItem.isPending) return;
          setEditingItem(null);
        }}
        onDone={async (values) => {
          if (!editingItem) return;
          try {
            const receiptUrl = await uploadReceiptIfNeeded(values);
            await updateItem.mutateAsync({
              itemId: editingItem.id,
              payload: mapItemPayload(values, receiptUrl, userDepartment),
            });
            setEditingItem(null);
          } catch (error: unknown) {
            appToast.error(getErrorMessage(error));
          }
        }}
        visitDateFrom={normalizedExpense?.visit_date_from}
        visitDateTo={normalizedExpense?.visit_date_to}
      />

      {editOpen ? (
        <>
          <div
            className="fixed inset-0 z-[100] bg-black/20 backdrop-blur-sm dark:bg-black/60"
            onClick={() => {
              if (!isSavingExpense) {
                setEditOpen(false);
              }
            }}
            aria-hidden
          />
          <div className="fixed right-0 top-0 z-[101] flex h-full w-[min(28rem,100vw)] flex-col border-l border-neutral-200 bg-white shadow-2xl dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
            <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4 dark:border-neutral-dark-300">
              <div>
                <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-dark-950">Edit Expense</h2>
                <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-dark-500">Update expense details on the same page.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!isSavingExpense) {
                    setEditOpen(false);
                  }
                }}
                className="rounded-xl p-2 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-700 dark:text-neutral-dark-500 dark:hover:bg-neutral-dark-200 dark:hover:text-neutral-dark-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4">
              <FormProvider {...editMethods}>
                <ExpenseReportDetailsPanel>
                  <ExpenseForm isReadOnly={isSavingExpense} variant="embedded" />
                </ExpenseReportDetailsPanel>
              </FormProvider>
            </div>

            <div className="flex justify-end gap-3 border-t border-neutral-200 bg-white px-5 py-4 dark:border-neutral-dark-300 dark:bg-neutral-dark-100">
              <button
                type="button"
                onClick={() => {
                  if (!isSavingExpense) {
                    setEditOpen(false);
                  }
                }}
                className="rounded-lg px-4 py-2 text-sm font-medium text-neutral-600 transition-colors hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
              >
                Cancel
              </button>
              <Button
                type="button"
                loading={isSavingExpense}
                className="rounded-lg px-4 py-2 text-sm"
                onClick={() => void handleSaveExpense()}
              >
                Save Changes
              </Button>
            </div>
          </div>
        </>
      ) : null}

      <ConfirmationDialog
        open={deleteOpen}
        onClose={() => {
          if (!isSavingExpense) {
            setDeleteOpen(false);
          }
        }}
        onConfirm={() => void handleDeleteExpense()}
        title="Delete expense?"
        message="This will permanently delete the expense record."
        confirmText="Delete"
        cancelText="Cancel"
        type="danger"
        isLoading={isSavingExpense}
      />
    </div>
  );
};

export default ExpenseDetailPage;
