import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import type { FilterValues } from "@/components/core/table/CommonFilterPanel";
import ExpenseActionModal from "@/components/core/expense/ExpenseActionModal";
import ExpenseForm from "@/components/core/expense/ExpenseForm";
import ExpenseReportDetailsPanel from "@/components/core/expense/ExpenseReportDetailsPanel";
import ExpenseHistoryPage from "@/components/core/expense/ExpenseHistoryPage";
import ExpenseItemCard from "@/components/core/expense/ExpenseItemCard";
import ExpenseItemModal from "@/components/core/expense/ExpenseItemModal";
import ExpenseSummary from "@/components/core/expense/ExpenseSummary";
import { deriveExpenseStatus } from "@/components/core/expense/expenseStatus";
import {
  canAccessExpenseModule as canAccessExpenseModulePermission,
  canAddExpenseItems as canAddExpenseItemsPermission,
  canDeleteOwnExpenses,
  canDeleteExpenseItem as canDeleteExpenseItemPermission,
  canCreateOrEditOwnExpenses as canCreateOrEditOwnExpensesPermission,
  canDeleteExpenseRecord,
  canEditExpenseItem as canEditExpenseItemPermission,
  canEditExpenseRecord,
  canManageAnyExpense,
  canReadAllExpenses as canReadAllExpensesPermission,
} from "@/components/core/expense/expensePermissions";
import {
  buildDraftItem,
  defaultExpenseItemFormValues,
  getExpenseDisplayTitle,
  mapExpensePayload,
  mapExpenseToFormValues,
  mapItemPayload,
  mapItemToFormValues,
  normalizeExpenseForClient,
  isExpenseDetailsComplete,
} from "@/components/core/expense/expenseFormConfig";
import type {
  Expense,
  ExpenseFormValues,
  ExpenseItem,
  ExpenseItemFormValues,
} from "@/components/core/expense/expense.types";
import appToast from "@/components/common/toast";
import { api, getErrorMessage } from "@/services/api";
import { expenseEndpoints } from "@/services/endpoints";
import { uploadDocumentFile } from "@/services/operations/documentAPI";
import {
  type PaginationMeta,
  useAllExpensesQuery,
  useMyExpensesQuery,
  useProjectsQuery,
} from "@/services/operations/expenseAPI";
import { useGetUsersQuery } from "@/services/operations/userAPI";
import { useAppSelector } from "@/store/hooks";

const DEFAULT_HISTORY_FILTERS: FilterValues = {
  search: "",
  status: "",
  created_by: "",
  updated_by: "",
  approved_by: "",
  project_id: "",
  project_ids: "",
  start_date: "",
  end_date: "",
  submitted_start_date: "",
  submitted_end_date: "",
  approved_start_date: "",
  approved_end_date: "",
  updated_start_date: "",
  updated_end_date: "",
  min_total_amount: "",
  max_total_amount: "",
  min_approved_amount: "",
  max_approved_amount: "",
  has_pending_items: "",
  has_rejected_items: "",
  item_status: "",
  item_category: "",
  table_type: "",
  so_code: "",
  location: "",
  min_item_amount: "",
  max_item_amount: "",
  sortBy: "",
  sortOrder: "",
  page: "1",
  limit: "50",
};

const EmptyState: React.FC<{
  onAdd: () => void;
  disabled?: boolean;
  blockedHint?: string;
}> = ({
  onAdd,
  disabled = false,
  blockedHint,
}) => (
  <div className="flex flex-col items-center gap-4 py-8 text-center sm:gap-5 sm:py-12">
    <div className="relative">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 sm:h-20 sm:w-20 sm:rounded-3xl">
        <svg className="h-8 w-8 text-gray-300 sm:h-9 sm:w-9" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      </div>
      <div className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-brand-100">
        <svg className="h-3.5 w-3.5 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
        </svg>
      </div>
    </div>
    <div>
      <p className="text-sm font-bold text-gray-700">No expense items yet</p>
      <p className="mt-1 max-w-xs text-xs text-gray-400">
        After expense details are complete, add category-wise items for travel, food, hotel, labour, materials, tools, or misc.
      </p>
    </div>
    {blockedHint ? (
      <p className="max-w-sm text-xs font-medium text-amber-700 dark:text-amber-300">{blockedHint}</p>
    ) : null}
    <button
      type="button"
      onClick={onAdd}
      disabled={disabled}
      className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50 sm:rounded-xl sm:px-5"
    >
      + Add First Expense Item
    </button>
  </div>
);

const UnauthorizedState: React.FC = () => (
  <div className="min-h-screen bg-white dark:bg-neutral-900">
    <main className="mx-auto flex min-h-screen max-w-3xl items-center justify-center px-4 py-10 sm:px-6">
      <div className="w-full rounded-3xl border border-red-100 bg-white px-8 py-10 text-center shadow-sm dark:border-red-900/40 dark:bg-neutral-dark-100 dark:shadow-[0_24px_64px_rgba(0,0,0,0.35)]">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-950/30">
          <svg className="h-8 w-8 text-red-500 dark:text-red-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0 3.75h.008v.008H12v-.008z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.29 3.86l-7.5 13A1.5 1.5 0 004.09 19.5h15.82a1.5 1.5 0 001.3-2.24l-7.5-13a1.5 1.5 0 00-2.6 0z" />
          </svg>
        </div>
        <h1 className="mt-5 text-xl font-bold text-gray-900 dark:text-neutral-dark-950">Not authorized</h1>
        <p className="mt-2 text-sm text-gray-500 dark:text-neutral-dark-700">
          You are not authorized to access the expense module.
        </p>
      </div>
    </main>
  </div>
);

interface ExpenseApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

type DraftExpenseItem = ExpenseItem & {
  localReceiptFiles?: File[];
  isLocalDraft: true;
};

type ExpenseListWithPagination = {
  expenses?: Expense[];
  pagination?: PaginationMeta | null;
};

const isDraftItem = (item: ExpenseItem | DraftExpenseItem) => item.id.startsWith("draft-");

const ExpensePage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? null);
  const currentUserRole = useAppSelector((state) => state.auth.user?.role ?? null);
  const currentUserDepartment = useAppSelector((state) => state.auth.user?.department ?? "other");
  const isSalesUser = currentUserDepartment.toLowerCase() === "sales";
  const permissions = useAppSelector((state) => state.auth.permissions);

  const canAccessExpenseModule = useMemo(
    () => canAccessExpenseModulePermission(currentUserRole, permissions),
    [currentUserRole, permissions],
  );
  const isPrivilegedUser = useMemo(
    () => canReadAllExpensesPermission(currentUserRole, permissions),
    [currentUserRole, permissions],
  );
  const canCreateExpense = useMemo(
    () =>
      canCreateOrEditOwnExpensesPermission(
        currentUserRole,
        permissions,
      ),
    [currentUserRole, permissions],
  );
  const canShowDeleteToolbar = useMemo(
    () =>
      canManageAnyExpense(currentUserRole, permissions) ||
      canDeleteOwnExpenses(currentUserRole, permissions),
    [currentUserRole, permissions],
  );

  const [historyFilters, setHistoryFilters] = useState<FilterValues>(DEFAULT_HISTORY_FILTERS);
  const { data: expenseFilterProjects = [] } = useProjectsQuery();
  const { data: expenseFilterUsersData } = useGetUsersQuery({ page: 1, limit: 100 });
  const apiHistoryFilters = useMemo(() => {
    const resolveProjectId = (value?: string) => {
      const normalized = String(value ?? "").trim();
      if (!normalized) return "";
      return expenseFilterProjects.find((project) => project.name === normalized)?.id ?? normalized;
    };

    const resolveUserId = (value?: string) => {
      const normalized = String(value ?? "").trim();
      if (!normalized) return "";
      return (
        expenseFilterUsersData?.data?.find((user) => {
          const label = user.fullName?.trim() || user.email;
          return label === normalized;
        })?.id ?? normalized
      );
    };

    return {
      ...historyFilters,
      project_id: resolveProjectId(historyFilters.project_id),
      created_by: resolveUserId(historyFilters.created_by),
      updated_by: resolveUserId(historyFilters.updated_by),
      approved_by: resolveUserId(historyFilters.approved_by),
    };
  }, [expenseFilterProjects, expenseFilterUsersData?.data, historyFilters]);

  const allExpensesQuery = useAllExpensesQuery(
    apiHistoryFilters,
    canAccessExpenseModule && isPrivilegedUser,
    `${currentUserId ?? "anonymous"}:${currentUserRole ?? "unknown"}`,
  );
  const myExpensesQuery = useMyExpensesQuery(
    apiHistoryFilters,
    canAccessExpenseModule && !isPrivilegedUser,
  );
  const expensesQuery = isPrivilegedUser ? allExpensesQuery : myExpensesQuery;
  const {
    data: expensesResult,
    error: allExpensesError,
    isLoading: isAllExpensesLoading,
    isFetching: isAllExpensesFetching,
    refetch: refetchAllExpenses,
  } = expensesQuery;
  const allExpenses = isPrivilegedUser
    ? (expensesResult as ExpenseListWithPagination | undefined)?.expenses ?? []
    : (expensesResult as Expense[] | undefined) ?? [];
  const expensesPagination = isPrivilegedUser
    ? (expensesResult as ExpenseListWithPagination | undefined)?.pagination ?? null
    : null;
  const filteredHistoryExpenses = useMemo(() => {
    const selectedStatus = String(historyFilters.status ?? "").trim().toLowerCase();
    if (!selectedStatus) {
      return allExpenses;
    }

    return allExpenses.filter(
      (entry) => deriveExpenseStatus(entry) === selectedStatus,
    );
  }, [allExpenses, historyFilters.status]);

  const [expense, setExpense] = useState<Expense | null>(null);
  const [draftItems, setDraftItems] = useState<DraftExpenseItem[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ExpenseItem | DraftExpenseItem | undefined>(undefined);
  const [historyPageOpen, setHistoryPageOpen] = useState(
    !(location.state as { autoEditExpense?: boolean } | null)?.autoEditExpense,
  );
  const [pendingDeleteExpense, setPendingDeleteExpense] = useState<Expense | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isItemSaving, setIsItemSaving] = useState(false);
  const [isExpenseLoading, setIsExpenseLoading] = useState(false);
  const [showSubmitItemsWarning, setShowSubmitItemsWarning] = useState(false);
  const submitIntentRef = useRef<"save" | "submit" | null>(null);
  const itemSubmitIntentRef = useRef(false);
  const autoEditHandledRef = useRef(false);

  const methods = useForm<ExpenseFormValues>({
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

  const watchedExpenseForm = useWatch({ control: methods.control });
  const expenseDetailsComplete = useMemo(
    () => isExpenseDetailsComplete(watchedExpenseForm as ExpenseFormValues, isSalesUser),
    [watchedExpenseForm, isSalesUser],
  );

  const expenseId = expense?.id ?? null;
  const persistedItems = useMemo(() => expense?.items ?? [], [expense]);
  const hasPersistedExpense = Boolean(expenseId);
  const canEditExpense = useMemo(() => {
    return (
      canEditExpenseRecord(
        expense,
        currentUserId,
        currentUserRole,
        permissions,
      ) && expense?.can_edit !== false
    );
  }, [currentUserId, currentUserRole, expense, permissions]);
  const canEditItems = canEditExpense;
  const canAddItems = useMemo(() => {
    return canAddExpenseItemsPermission(
      expense,
      currentUserId,
      currentUserRole,
      permissions,
    );
  }, [currentUserId, currentUserRole, expense, permissions]);

  const activeItems = hasPersistedExpense ? persistedItems : draftItems;
  const displayItems = useMemo(
    () =>
      activeItems.map((item) => ({
        ...item,
        can_edit:
          (hasPersistedExpense
            ? canEditExpenseItemPermission(
                expense,
                item,
                currentUserId,
                currentUserRole,
                permissions,
              )
            : canEditItems && item.status === "pending") &&
          item.can_edit !== false,
        can_delete:
          (hasPersistedExpense
            ? canDeleteExpenseItemPermission(
                expense,
                item,
                currentUserId,
                currentUserRole,
                permissions,
              )
            : canEditItems && item.status === "pending") &&
          item.can_delete !== false,
        can_approve: false,
      })),
    [
      activeItems,
      canEditItems,
      currentUserId,
      currentUserRole,
      expense,
      hasPersistedExpense,
      permissions,
    ],
  );

  useEffect(() => {
    if (displayItems.length > 0 && showSubmitItemsWarning) {
      setShowSubmitItemsWarning(false);
    }
  }, [displayItems.length, showSubmitItemsWarning]);

  useEffect(() => {
    if (historyPageOpen && allExpensesError) {
      appToast.error(getErrorMessage(allExpensesError));
    }
  }, [allExpensesError, historyPageOpen]);

  const resetComposer = useCallback(() => {
    setExpense(null);
    setDraftItems([]);
    setEditingItem(undefined);
    setModalOpen(false);
    setPendingDeleteExpense(null);
    methods.reset({
      projects: [{ value: "" }],
      soCode: "",
      visitPurpose: "",
      visitDateFrom: "",
      visitDateTo: "",
      contactNumbers: [{ value: "" }],
      contactFiles: undefined,
      contactFileUrls: undefined,
      contactFileNames: undefined,
    });
  }, [methods]);

  const openHistoryAfterSave = async () => {
    resetComposer();
    await refetchAllExpenses();
    setHistoryPageOpen(true);
  };

  const beginHistoryTransition = () => {
    setPendingDeleteExpense(null);
    setHistoryPageOpen(true);
  };

  const rollbackHistoryTransition = () => {
    setHistoryPageOpen(false);
  };

  const fetchExpenseById = async (id: string) => {
    const response = await api.get<ExpenseApiResponse<Expense>>(
      expenseEndpoints.GET_EXPENSE_BY_ID(id),
    );
    return {
      ...response.data,
      data: normalizeExpenseForClient(response.data.data) as Expense,
    };
  };

  const createExpense = async (values: ExpenseFormValues) => {
    const response = await api.post<ExpenseApiResponse<Expense>>(
      expenseEndpoints.CREATE_EXPENSE,
      mapExpensePayload(values, "draft"),
    );

    return {
      ...response.data,
      data: normalizeExpenseForClient(response.data.data) as Expense,
    };
  };

  const updateExpense = async (
    values: ExpenseFormValues,
    status?: "draft" | "submitted",
  ) => {
    if (!expenseId) {
      throw new Error("Expense not found");
    }

    const response = await api.patch<ExpenseApiResponse<Expense>>(
      expenseEndpoints.UPDATE_EXPENSE(expenseId),
      mapExpensePayload(values, status),
    );

    return {
      ...response.data,
      data: normalizeExpenseForClient(response.data.data) as Expense,
    };
  };

  const uploadReceiptIfNeeded = async (
    item: Pick<DraftExpenseItem, "localReceiptFiles" | "receipt" | "receipt_url">,
    projectId?: string,
  ) => {
    const existingReceipts = (() => {
      const existingReceipt = item.receipt?.trim() || item.receipt_url || undefined;
      if (!existingReceipt) return [] as string[];

      try {
        const parsed = JSON.parse(existingReceipt);
        if (Array.isArray(parsed)) {
          return parsed.map((entry) => String(entry ?? "").trim()).filter(Boolean);
        }
      } catch {
        return [existingReceipt];
      }

      return [existingReceipt];
    })();

    if (item.localReceiptFiles?.length) {
      const uploadedReceipts = await Promise.all(
        item.localReceiptFiles.map((file) =>
          uploadDocumentFile({
            file,
            project_id: projectId,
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

  const createExpenseItem = async (
    targetExpenseId: string,
    values: ExpenseItemFormValues,
    projectId?: string,
  ) => {
    const receiptUrl = await uploadReceiptIfNeeded(
      {
        localReceiptFiles: values.receiptFiles,
        receipt: values.receipt,
        receipt_url: values.receipt,
      },
      projectId,
    );
    const response = await api.post<ExpenseApiResponse<Expense>>(
      expenseEndpoints.ADD_EXPENSE_ITEM(targetExpenseId),
      mapItemPayload(values, receiptUrl, currentUserDepartment),
    );

    return {
      ...response.data,
      data: normalizeExpenseForClient(response.data.data) as Expense,
    };
  };

  const persistDraftItems = async (baseExpense: Expense) => {
    let latestExpense = baseExpense;

    for (const item of draftItems) {
      const response = await createExpenseItem(
        latestExpense.id,
        {
          ...defaultExpenseItemFormValues(item.category ?? "travel"),
          ...mapItemToFormValues(item),
          receiptFiles: item.localReceiptFiles,
        },
        latestExpense.project_id?.[0],
      );
      latestExpense = response.data;
    }

    setDraftItems([]);
    setExpense(latestExpense);
    return latestExpense;
  };

  const saveExpenseRecord = async (
    values: ExpenseFormValues,
    status?: "draft" | "submitted",
  ) => {
    const uploadedContactDetails = await uploadContactFilesIfNeeded(
      values,
      expense?.project_id?.[0] ?? values.projects.find((project) => project.value)?.value,
    );
    const payloadValues: ExpenseFormValues = {
      ...values,
      contactFiles: undefined,
      contactFileUrls: uploadedContactDetails.contactFileUrls,
      contactFileNames: uploadedContactDetails.contactFileNames,
    };
    const response = hasPersistedExpense
      ? await updateExpense(payloadValues, status)
      : await createExpense(payloadValues);

    setExpense(response.data);
    methods.reset(mapExpenseToFormValues(response.data));
    return response;
  };

  const openAddModal = () => {
    if (!canAddItems) {
      appToast.error("Only draft expenses can be edited");
      return;
    }
    if (!isExpenseDetailsComplete(methods.getValues(), isSalesUser)) {
      appToast.error("Complete expense details before adding items");
      return;
    }
    setEditingItem(undefined);
    setModalOpen(true);
  };

  const openEditModal = (item: ExpenseItem | DraftExpenseItem) => {
    const canEditSelectedItem =
      !hasPersistedExpense ||
      canEditExpenseItemPermission(
        expense,
        item,
        currentUserId,
        currentUserRole,
        permissions,
      );

    if (!canEditSelectedItem) {
      appToast.error("Only draft expenses can be edited");
      return;
    }
    setEditingItem(item);
    setModalOpen(true);
  };

  const handleModalDone = async (values: ExpenseItemFormValues) => {
    if (itemSubmitIntentRef.current || isItemSaving) {
      return;
    }

    itemSubmitIntentRef.current = true;
    setIsItemSaving(true);
    try {
      const isValid = await methods.trigger();
      if (!isValid) {
        appToast.error("Please complete the expense form first");
        return;
      }

      if (!hasPersistedExpense) {
        const nextDraftItem = {
          ...buildDraftItem(
            values,
            editingItem && isDraftItem(editingItem) ? editingItem.id : undefined,
            currentUserDepartment,
          ),
          localReceiptFiles: values.receiptFiles,
          isLocalDraft: true as const,
        };

        if (editingItem && isDraftItem(editingItem)) {
          setDraftItems((current) =>
            current.map((item) => (item.id === editingItem.id ? nextDraftItem : item)),
          );
          appToast.success("Expense item updated");
        } else {
          setDraftItems((current) => [...current, nextDraftItem]);
          appToast.success("Expense item added");
        }
      } else if (editingItem) {
        if (!expenseId) {
          throw new Error("Expense not found");
        }
        const receiptUrl = await uploadReceiptIfNeeded(
          {
            localReceiptFiles: values.receiptFiles,
            receipt: values.receipt,
            receipt_url: values.receipt,
          },
          expense?.project_id?.[0],
        );
        const response = await api.patch<ExpenseApiResponse<Expense>>(
          expenseEndpoints.UPDATE_EXPENSE_ITEM(expenseId, editingItem.id),
          mapItemPayload(values, receiptUrl, currentUserDepartment),
        );
        setExpense(normalizeExpenseForClient(response.data.data));
        appToast.success(response.data.message);
      } else {
        if (!expenseId) {
          throw new Error("Expense not found");
        }
        const response = await createExpenseItem(
          expenseId,
          values,
          expense?.project_id?.[0],
        );
        setExpense(response.data);
        appToast.success(response.message);
      }

      setModalOpen(false);
      setEditingItem(undefined);
    } catch (error) {
      appToast.error(getErrorMessage(error));
    } finally {
      setIsItemSaving(false);
      itemSubmitIntentRef.current = false;
    }
  };

  const handleDeleteItem = async (id: string) => {
    const targetItem = activeItems.find((item) => item.id === id);
    const canDeletePersistedItem =
      !hasPersistedExpense ||
      (targetItem
        ? canDeleteExpenseItemPermission(
            expense,
            targetItem,
            currentUserId,
            currentUserRole,
            permissions,
          )
        : false);

    if (!canDeletePersistedItem) {
      appToast.error("You cannot delete this expense item");
      return;
    }

    if (!hasPersistedExpense) {
      setDraftItems((current) => current.filter((item) => item.id !== id));
      if (editingItem?.id === id) {
        setEditingItem(undefined);
      }
      appToast.success("Expense item deleted");
      return;
    }

    try {
      if (!expenseId) {
        throw new Error("Expense not found");
      }
      const response = await api.delete<ExpenseApiResponse<{ id: string }>>(
        expenseEndpoints.DELETE_EXPENSE_ITEM(expenseId, id),
      );
      const refreshedExpense = await fetchExpenseById(expenseId);
      setExpense(refreshedExpense.data);
      appToast.success(response.data.message);
    } catch (error) {
      appToast.error(getErrorMessage(error));
    }
  };

  const handleCreateExpense = async () => {
    if (!canEditExpense) {
      appToast.error("Only draft expenses can be edited");
      return;
    }

    if (submitIntentRef.current) return;
    submitIntentRef.current = "save";

    const isValid = await methods.trigger(undefined, { shouldFocus: true });
    if (!isValid) {
      submitIntentRef.current = null;
      return;
    }

    beginHistoryTransition();
    setIsSaving(true);
    try {
      const values = methods.getValues();
      const savedExpense = await saveExpenseRecord(values);
      let latestExpense = savedExpense.data;

      if (draftItems.length > 0) {
        latestExpense = await persistDraftItems(savedExpense.data);
      }

      setExpense(latestExpense);
      appToast.success(savedExpense.message);
      await openHistoryAfterSave();
    } catch (error) {
      rollbackHistoryTransition();
      appToast.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
      submitIntentRef.current = null;
    }
  };

  const handleSubmitExpense = async () => {
    if (!canEditExpense) {
      appToast.error("Only draft expenses can be edited");
      return;
    }

    const isHeaderComplete = isExpenseDetailsComplete(methods.getValues(), isSalesUser);
    const hasItems = displayItems.length > 0;

    if (!isHeaderComplete) {
      appToast.error("Complete the main expense details before submitting.");
      await methods.trigger(undefined, { shouldFocus: true });
    }

    if (!hasItems) {
      setShowSubmitItemsWarning(true);
    }

    if (!isHeaderComplete || !hasItems) {
      return;
    }

    if (submitIntentRef.current) return;
    submitIntentRef.current = "submit";

    const isValid = await methods.trigger(undefined, { shouldFocus: true });
    if (!isValid) {
      submitIntentRef.current = null;
      return;
    }

    beginHistoryTransition();
    setIsSubmitting(true);
    try {
      const values = methods.getValues();
      const savedExpense = await saveExpenseRecord(values);
      const expenseWithItems =
        draftItems.length > 0 ? await persistDraftItems(savedExpense.data) : savedExpense.data;

      if (expenseWithItems.status !== "draft") {
        setExpense(expenseWithItems);
        appToast.success(savedExpense.message);
        await openHistoryAfterSave();
        return;
      }

      const response = await api.post<ExpenseApiResponse<Expense>>(
        expenseEndpoints.SUBMIT_EXPENSE(expenseWithItems.id),
        { status: "submitted" },
      );
      const refreshedExpense = await fetchExpenseById(response.data.data.id);
      setExpense(refreshedExpense.data);
      appToast.success(response.data.message);
      await openHistoryAfterSave();
    } catch (error) {
      rollbackHistoryTransition();
      appToast.error(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
      submitIntentRef.current = null;
    }
  };

  const handleOpenExpenseDetail = useCallback((selectedExpense: Expense) => {
    navigate(`/expense/${selectedExpense.id}`, {
      state: { summaryExpense: selectedExpense },
    });
  }, [navigate]);

  const handleEditExpense = useCallback(async (selectedExpense: Expense) => {
    const canEditSelectedExpense =
      canEditExpenseRecord(
        selectedExpense,
        currentUserId,
        currentUserRole,
        permissions,
      ) && selectedExpense.can_edit !== false;

    if (!canEditSelectedExpense) {
      appToast.error(isPrivilegedUser ? "You cannot edit this expense" : "Only draft expenses can be edited");
      return;
    }

    setIsExpenseLoading(true);
    try {
      const data = await fetchExpenseById(selectedExpense.id);
      setDraftItems([]);
      setPendingDeleteExpense(null);
      setHistoryPageOpen(false);
      setExpense(data.data);
      methods.reset(mapExpenseToFormValues(data.data));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      appToast.error(getErrorMessage(error));
    } finally {
      setIsExpenseLoading(false);
    }
  }, [currentUserId, currentUserRole, isPrivilegedUser, methods, permissions]);

  useEffect(() => {
    if (autoEditHandledRef.current) return;
    const state = location.state as { autoEditExpense?: boolean; summaryExpense?: Expense | null } | null;
    if (!state?.autoEditExpense || !state.summaryExpense?.id) return;

    autoEditHandledRef.current = true;
    void handleEditExpense(state.summaryExpense);
    navigate("/expense", { replace: true, state: null });
  }, [handleEditExpense, location.state, navigate]);

  const handleConfirmDeleteExpense = useCallback(async () => {
    if (!pendingDeleteExpense) return;

    try {
      const response = await api.delete<ExpenseApiResponse<{ deleted: boolean }>>(
        expenseEndpoints.DELETE_EXPENSE(pendingDeleteExpense.id),
      );

      if (expense?.id === pendingDeleteExpense.id) {
        resetComposer();
      }
      setPendingDeleteExpense(null);
      await refetchAllExpenses();
      appToast.success(response.data.message);
    } catch (error) {
      appToast.error(getErrorMessage(error));
    }
  }, [expense?.id, pendingDeleteExpense, refetchAllExpenses, resetComposer]);

  const openDeleteExpense = useCallback((selectedExpense: Expense) => {
    const canDeleteSelectedExpense =
      canDeleteExpenseRecord(
        selectedExpense,
        currentUserId,
        currentUserRole,
        permissions,
      ) && selectedExpense.can_delete !== false;

    if (!canDeleteSelectedExpense) {
      appToast.error(isPrivilegedUser ? "You cannot delete this expense" : "Only draft expenses can be deleted");
      return;
    }

    setPendingDeleteExpense(selectedExpense);
  }, [currentUserId, currentUserRole, isPrivilegedUser, permissions]);

  const handleHistoryFiltersChange = useCallback((nextFilters: FilterValues) => {
    setHistoryFilters((prev) => ({
      ...prev,
      ...nextFilters,
      page: nextFilters.page ?? prev.page ?? "1",
      limit: nextFilters.limit ?? prev.limit ?? "10",
    }));
  }, []);

  const handleBackToCreate = useCallback(() => {
    setHistoryPageOpen(false);
  }, []);

  const canEditHistoryExpense = useCallback((entry: Expense) => (
    canEditExpenseRecord(
      entry,
      currentUserId,
      currentUserRole,
      permissions,
    ) && entry.can_edit !== false
  ), [currentUserId, currentUserRole, permissions]);

  const canDeleteHistoryExpense = useCallback((entry: Expense) => (
    canDeleteExpenseRecord(
      entry,
      currentUserId,
      currentUserRole,
      permissions,
    ) && entry.can_delete !== false
  ), [currentUserId, currentUserRole, permissions]);

  const handleHistoryPageChange = useCallback((page: number, pageSize: number) => {
    setHistoryFilters((prev) => ({
      ...prev,
      page: String(page),
      limit: String(pageSize),
    }));
  }, []);

  const isBusy = isSaving || isSubmitting || isItemSaving || isExpenseLoading;

  if (!canAccessExpenseModule) {
    return <UnauthorizedState />;
  }

  if (historyPageOpen) {
    const currentPage = Math.max(1, parseInt(String(historyFilters.page ?? "1"), 10) || 1);
    const currentLimit = Math.min(100, Math.max(1, parseInt(String(historyFilters.limit ?? "50"), 10) || 50));
    return (
      <>
        <ExpenseHistoryPage
          expenses={filteredHistoryExpenses}
          isLoading={isAllExpensesLoading}
          isRefreshing={isAllExpensesFetching && !isAllExpensesLoading}
          filters={historyFilters}
          onFiltersChange={handleHistoryFiltersChange}
          onBackToCreate={handleBackToCreate}
          canCreateExpense={canCreateExpense && !isBusy}
          canDeleteExpense={!isBusy && canShowDeleteToolbar}
          onSelectExpense={handleOpenExpenseDetail}
          onEditExpense={handleEditExpense}
          onDeleteExpense={openDeleteExpense}
          canEditExpense={canEditHistoryExpense}
          canDeleteExpenseRow={canDeleteHistoryExpense}
          total={
            historyFilters.status
              ? filteredHistoryExpenses.length
              : expensesPagination?.total
          }
          totalPages={
            historyFilters.status
              ? Math.max(
                  1,
                  Math.ceil(
                    filteredHistoryExpenses.length /
                      Math.max(
                        1,
                        Number(expensesPagination?.limit ?? currentLimit),
                      ),
                  ),
                )
              : expensesPagination?.totalPages
          }
          page={expensesPagination?.page ?? currentPage}
          pageSize={expensesPagination?.limit ?? currentLimit}
          onPageChange={handleHistoryPageChange}
        />

        <ExpenseActionModal
          isOpen={Boolean(pendingDeleteExpense)}
          title="Delete expense"
          description={
            pendingDeleteExpense
              ? `Delete "${getExpenseDisplayTitle(pendingDeleteExpense)}" permanently?`
              : ""
          }
          confirmLabel="Delete"
          tone="danger"
          isLoading={isSaving}
          onClose={() => setPendingDeleteExpense(null)}
          onConfirm={handleConfirmDeleteExpense}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-neutral-50 dark:bg-neutral-dark-50">
      <header className="sticky top-0 z-30 ">
        <div className="flex h-12 w-full items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-white/90 px-2.5 backdrop-blur-md dark:border-neutral-dark-300 dark:bg-neutral-900 sm:h-14 sm:gap-4 sm:rounded-2xl sm:px-4 md:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-brand-600 shadow-sm">
              <svg className="h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <div className="flex min-w-0 flex-col gap-0.5 text-sm sm:flex-row sm:items-center sm:gap-1.5">
              {expenseId ? (
                <button
                  type="button"
                  onClick={() => {
                    resetComposer();
                    setHistoryPageOpen(true);
                  }}
                  className="inline-flex w-fit items-center gap-1 text-[11px] font-semibold text-brand-600 transition-colors hover:text-brand-700 dark:text-brand-300 dark:hover:text-brand-200 sm:gap-1.5 sm:text-xs"
                >
                  <svg className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                  </svg>
                  <span className="hidden min-[380px]:inline">Back to expenses</span>
                  <span className="min-[380px]:hidden">Back</span>
                </button>
              ) : null}
              <span className="truncate text-[13px] font-semibold leading-tight text-neutral-900 dark:text-neutral-dark-950 sm:text-sm">
                {expenseId ? getExpenseDisplayTitle(expense) : "New Expense Report"}
              </span>
            </div>
          </div>

          <div className="flex flex-shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                setHistoryPageOpen(true);
                await refetchAllExpenses();
              }}
              className="flex items-center gap-1 rounded-lg bg-brand-600 px-2.5 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-brand-700 disabled:opacity-50 sm:gap-1.5 sm:rounded-xl sm:px-4 sm:py-2 sm:text-xs"
            >
              <svg className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2" />
              </svg>
              <span className="hidden min-[400px]:inline">All Expenses</span>
              <span className="min-[400px]:hidden">All</span>
            </button>
          </div>
        </div>
      </header>

      <main className="w-full pt-2">
        <FormProvider {...methods}>
          <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[minmax(280px,400px)_minmax(0,1fr)] lg:items-start xl:grid-cols-[420px_minmax(0,1fr)]">
            <aside className="order-1 w-full shrink-0 ">
              <ExpenseReportDetailsPanel>
                <ExpenseForm isReadOnly={!canEditExpense || isBusy} variant="embedded" />
              </ExpenseReportDetailsPanel>
            </aside>

            <div className="order-2 min-w-0 space-y-2.5 sm:space-y-4">
        <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white dark:border-neutral-dark-300 dark:bg-neutral-900 sm:rounded-2xl">
          <div className="border-b border-neutral-200 bg-gradient-to-r from-slate-50 to-gray-50 px-3 py-2.5 dark:border-neutral-dark-300 dark:from-neutral-900 dark:to-neutral-900 sm:px-4 sm:py-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-600 shadow-sm sm:h-8 sm:w-8">
                  <svg className="h-3.5 w-3.5 text-white sm:h-4 sm:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-dark-950">Expense items</h2>
                  <p className="text-[11px] leading-snug text-neutral-500 dark:text-neutral-dark-600 sm:text-xs">
                    Add after expense details are complete
                  </p>
                </div>
              </div>
              {displayItems.length > 0 ? (
                <span className="shrink-0 rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-bold text-brand-700 sm:px-2.5 sm:py-1 sm:text-xs">
                  {displayItems.length} {displayItems.length === 1 ? "item" : "items"}
                </span>
              ) : null}
            </div>
          </div>

          <div className="space-y-2.5 px-3 py-3 sm:space-y-3 sm:px-4 sm:py-4 md:px-5">
            {showSubmitItemsWarning ? (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[11px] font-semibold text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200 sm:text-xs"
              >
                Please add at least one expense item before submitting.
              </div>
            ) : null}
            {displayItems.length === 0 ? (
              canAddItems ? (
                <EmptyState
                  onAdd={openAddModal}
                  disabled={isBusy || !expenseDetailsComplete}
                  blockedHint={
                    !expenseDetailsComplete && !isBusy
                      ? "Fill expense details first, then you can add items."
                      : undefined
                  }
                />
              ) : (
                <div className="rounded-xl border border-neutral-200 bg-neutral-100 px-4 py-8 text-center text-sm text-neutral-500 dark:border-neutral-dark-300 dark:bg-neutral-dark-200 dark:text-neutral-dark-600 sm:rounded-2xl sm:px-6 sm:py-10">
                  No expense items available.
                </div>
              )
            ) : (
              <div className="space-y-3">
                {displayItems.map((item) => (
                  <ExpenseItemCard
                    key={item.id}
                    item={item}
                    onEdit={openEditModal}
                    onDelete={handleDeleteItem}
                    onApprove={() => undefined}
                    onReject={() => undefined}
                  />
                ))}

                {canAddItems ? (
                  <button
                    type="button"
                    onClick={openAddModal}
                    disabled={isBusy || !expenseDetailsComplete}
                    title={!expenseDetailsComplete ? "Complete expense details first" : undefined}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-50 py-2.5 text-sm font-bold text-brand-600 transition-colors hover:bg-brand-100 disabled:cursor-not-allowed disabled:opacity-50 sm:rounded-2xl sm:py-3"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                    </svg>
                    Add More Items
                  </button>
                ) : null}
              </div>
            )}
          </div>
        </div>

        <ExpenseSummary items={displayItems} />

        <div className="rounded-xl border border-neutral-200 bg-white px-3 py-2.5 dark:border-neutral-dark-300 dark:bg-neutral-900 sm:rounded-2xl sm:px-4 sm:py-3 md:px-5">
          <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-dark-600 sm:text-xs">
                <span className="font-semibold text-neutral-700 dark:text-neutral-dark-900">
                  {expenseId ? "Update Expense" : "Create Expense"}
                </span>{" "}
                to keep it in draft, or <span className="font-semibold text-neutral-700 dark:text-neutral-dark-900">Submit</span> to send it for review.
              </p>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={handleCreateExpense}
                disabled={isBusy || !canEditExpense}
                className={
                  expenseId
                    ? "flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-brand-700 disabled:opacity-50 sm:flex-none sm:rounded-xl sm:px-6"
                    : "flex flex-1 items-center justify-center gap-2 rounded-lg bg-gray-100 px-4 py-2.5 text-sm font-bold text-gray-700 transition-colors hover:bg-gray-200 disabled:opacity-50 sm:flex-none sm:rounded-xl sm:px-6"
                }
              >
                {isSaving ? (
                  <>
                    <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Saving...
                  </>
                ) : expenseId ? (
                  "Update Expense"
                ) : (
                  "Save Draft"
                )}
              </button>
              <button
                type="button"
                onClick={handleSubmitExpense}
                disabled={isBusy || !canEditExpense}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-brand-700 disabled:opacity-50 sm:flex-none sm:rounded-xl sm:px-6"
              >
                {isSubmitting ? (
                  <>
                    <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Submitting...
                  </>
                ) : (
                  "Submit Expense"
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="h-2 sm:h-4" />
            </div>
          </div>
        </FormProvider>

        <div className="h-2 sm:h-4" />
      </main>

      <ExpenseItemModal
        isOpen={modalOpen}
        mode={editingItem ? "edit" : "add"}
        defaultValues={editingItem ? mapItemToFormValues(editingItem) : undefined}
        isSubmitting={isItemSaving}
        onClose={() => {
          if (isItemSaving) return;
          setModalOpen(false);
          setEditingItem(undefined);
        }}
        onDone={handleModalDone}
        visitDateFrom={methods.watch("visitDateFrom")}
        visitDateTo={methods.watch("visitDateTo")}
      />

      <ExpenseActionModal
        isOpen={Boolean(pendingDeleteExpense)}
        title="Delete expense"
        description={
          pendingDeleteExpense
            ? `Delete "${getExpenseDisplayTitle(pendingDeleteExpense)}" permanently?`
            : ""
        }
        confirmLabel="Delete"
        tone="danger"
        isLoading={isSaving}
        onClose={() => setPendingDeleteExpense(null)}
        onConfirm={handleConfirmDeleteExpense}
      />
    </div>
  );
};

export default ExpensePage;
