/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { Columns2, Filter as FilterIcon, LayoutGrid, List, Plus, Trash2 } from "lucide-react";
import CommonToolbar from "@/components/core/table/CommonToolbar";
import CommonFilterPanel, {
  type FilterValues,
} from "@/components/core/table/CommonFilterPanel";
import CommonTable, {
  type CommonColumnConfig,
} from "@/components/core/table/CommonTable";
import UserCards from "./UserCards";
import {
  useGetUsersQuery,
  useGetUserByIdQuery,
  useBulkDeleteUsersMutation,
  useToggleUserStatusMutation,
  useToggleUserEmailSentMutation,
} from "@/services/operations/userAPI";
import { useResendVerificationMutation } from "@/services/operations/authAPI";
import UserForms from "@/components/form/User/UserForm";
import { USER_TABLE_COLUMNS, FILTER_FIELDS } from "./constants";
import { formatPhoneNumbers, formatLocation, formatDate, formatEnumLabel } from "@/utils/userFormatters";
  import {
  StatusCellRenderer,
  EmailSentCellRenderer,
  PermissionsCellRenderer,
  ActionCellRenderer,
  NameCellRenderer,
  ManagerCellRenderer,
  CreatedByCellRenderer,
  UpdatedByCellRenderer,
} from "./Renderers";
import UserSkeleton from "./UserSkeleton";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import { actionHandlers } from "./actionHandlersStore";
import type { FormState } from "@/types";
import { useWindowSize } from "usehooks-ts";
import { useListBoardViewportSync } from "@/hooks/useViewportPrimaryViewSync";

let columnPanelOpener: (() => void) | null = null;
const RESEND_COOLDOWN_MS = 60 * 60 * 1000;
const RESEND_COOLDOWN_STORAGE_KEY = "usersResendVerificationCooldowns";
const PRIVILEGED_USER_COLUMN_FIELDS = new Set([
  "isActive",
  "emailSent",
  "createdAt",
  "createdBy",
  "updatedBy",
  "permissionsCount",
  "action",
]);

const loadResendCooldowns = (): Record<string, number> => {
  try {
    const raw = localStorage.getItem(RESEND_COOLDOWN_STORAGE_KEY);
    if (!raw) return {};

    const parsed = JSON.parse(raw) as Record<string, number>;
    const now = Date.now();
    return Object.fromEntries(
      Object.entries(parsed).filter(([, expiresAt]) => typeof expiresAt === "number" && expiresAt > now),
    );
  } catch {
    return {};
  }
};

const getCooldownFromError = (error: unknown): number | null => {
  const message =
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    typeof (error as { response?: { data?: { message?: string } } }).response?.data?.message === "string"
      ? (error as { response?: { data?: { message?: string } } }).response?.data?.message ?? ""
      : "";

  const match = message.match(/Try again in (\d+) minutes/i);
  if (!match) return null;

  const minutes = Number(match[1]);
  if (!Number.isFinite(minutes) || minutes <= 0) return null;
  return minutes * 60 * 1000;
};

const getAllowedUserColumns = (
  columns: CommonColumnConfig[],
  canManageUsers: boolean,
) =>
  columns.filter((column) => canManageUsers || !PRIVILEGED_USER_COLUMN_FIELDS.has(column.field));

const buildUserColumns = (
  canManageUsers: boolean,
  currentColumns: CommonColumnConfig[] = [],
) => {
  const currentByField = new Map(currentColumns.map((column) => [column.field, column]));
  let cols = getAllowedUserColumns(USER_TABLE_COLUMNS, canManageUsers).map((column) => ({
    ...column,
    visible: currentByField.get(column.field)?.visible ?? column.visible,
  }));

  try {
    const savedVis = localStorage.getItem("usersTableColumns");
    if (savedVis) {
      const parsed: { field: string; visible: boolean }[] = JSON.parse(savedVis);
      cols = cols.map((c) => {
        const saved = parsed.find((s) => s.field === c.field);
        const current = currentByField.get(c.field);
        return { ...c, visible: current?.visible ?? saved?.visible ?? c.visible };
      });
    }
  } catch { /* ignore */ }

  try {
    const savedOrder = localStorage.getItem("usersTableColumnOrder");
    if (savedOrder) {
      const order: string[] = JSON.parse(savedOrder);
      cols = [...cols].sort((a, b) => {
        const ai = order.indexOf(a.field);
        const bi = order.indexOf(b.field);
        if (ai === -1 && bi === -1) return 0;
        if (ai === -1) return 1;
        if (bi === -1) return -1;
        return ai - bi;
      });
    }
  } catch { /* ignore */ }

  return cols;
};

const Register = () => {
  const { authPermissions, authRole, loggedInUserId, loggedInUserName } = useSelector((state: any) => ({
    authPermissions: (state.auth.permissions || []) as string[],
    authRole:        (state.auth.user?.role || "") as string,
    loggedInUserId:  state.auth.user?.id as string,
    loggedInUserName: (state.auth.user?.fullName || (state.auth.user?.firstName ? `${state.auth.user.firstName} ${state.auth.user.lastName}` : "")) as string,
  }));
  const isSuperAdmin  = authRole === "super_admin" || authPermissions.includes("*");
  const hasPermission = (perm: string) => isSuperAdmin || authPermissions.includes(perm);
  const canCreate = hasPermission("user:create");
  const canDelete = hasPermission("user:delete");
  const canEdit   = hasPermission("user:update");
  const canViewPrivilegedColumns = isSuperAdmin || canCreate || canEdit;

  const defaultColumns = useMemo(
    () => getAllowedUserColumns(USER_TABLE_COLUMNS, canViewPrivilegedColumns).map((c) => ({ ...c })),
    [canViewPrivilegedColumns],
  );

  const [columns, setColumns] = useState<CommonColumnConfig[]>(() => {
    return buildUserColumns(canViewPrivilegedColumns);
  });

  useEffect(() => {
    setColumns((currentColumns) => buildUserColumns(canViewPrivilegedColumns, currentColumns));
  }, [canViewPrivilegedColumns]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [formState, setFormState] = useState<FormState>({
    open: false,
    editUser: null,
  });
  const [confirmDelete, setConfirmDelete] = useState<{ open: boolean; ids: string[] }>({ open: false, ids: [] });
  const [filters, setFilters] = useState<FilterValues>({});
  const [pendingFilters, setPendingFilters] = useState<FilterValues>({});
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const { width: windowWidth } = useWindowSize();
  const [view, setView] = useState<"list" | "board">(() => {
    if (typeof window === "undefined") return "list";
    return window.innerWidth < 768 ? "board" : "list";
  });
  useListBoardViewportSync(setView);
  const [currentTime, setCurrentTime] = useState(() => Date.now());
  const [resendingEmail, setResendingEmail] = useState<string | null>(null);
  const [resendCooldowns, setResendCooldowns] = useState<Record<string, number>>(() => loadResendCooldowns());
  const columnPanelRef = useCallback((node: { openPanel: () => void } | null) => {
    columnPanelOpener = node ? node.openPanel.bind(node) : null;
  }, []);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = Date.now();
      setCurrentTime(now);
      setResendCooldowns((prev) => {
        const active = Object.fromEntries(
          Object.entries(prev).filter(([, expiresAt]) => expiresAt > now),
        );
        localStorage.setItem(RESEND_COOLDOWN_STORAGE_KEY, JSON.stringify(active));
        return Object.keys(active).length !== Object.keys(prev).length ? active : prev;
      });
    }, 60 * 1000);

    return () => window.clearInterval(interval);
  }, []);

  const queryParams = useMemo(
    () => ({
      page,
      limit: pageSize,
      getAllUser: true,
      ...(debouncedSearch && { search: debouncedSearch }),
      ...(filters.roleId && { roleId: filters.roleId }),
      ...(filters.roleName && { roleName: filters.roleName }),
      ...(filters.department && { department: filters.department }),
      ...(filters.isActive !== undefined && { isActive: filters.isActive }),
      ...(filters.createdFrom && { createdFrom: filters.createdFrom }),
      ...(filters.createdTo && { createdTo: filters.createdTo }),
      excludeUserId: loggedInUserId,
      excludeRole: "super_admin",
      ...(filters.updatedBy && { updatedBy: filters.updatedBy }),
      ...(filters.updatedFrom && { updatedFrom: filters.updatedFrom }),
      ...(filters.updatedTo && { updatedTo: filters.updatedTo }),
    }),
    [page, pageSize, debouncedSearch, filters, loggedInUserId],
  );

  const [searchParams, setSearchParams] = useSearchParams();
  const selectedUserId = searchParams.get("userId") ?? undefined;

  const { data: usersResponse, isLoading, error } = useGetUsersQuery(queryParams);
  const usersData = useMemo(() => usersResponse?.data ?? [], [usersResponse?.data]);
  const pagination = usersResponse?.meta?.pagination;
  const is403 = (error as any)?.response?.status === 403 && !isSuperAdmin;

  const { data: selectedUserResponse } = useGetUserByIdQuery(selectedUserId);

  const bulkDeleteMutation = useBulkDeleteUsersMutation();
  const toggleMutation = useToggleUserStatusMutation();
  const toggleEmailSentMutation = useToggleUserEmailSentMutation();
  const resendVerificationMutation = useResendVerificationMutation();

  // Derive formState from URL param — no effect needed
  const activeFormState: FormState = selectedUserId && selectedUserResponse?.data
    ? { open: true, editUser: selectedUserResponse.data }
    : formState;

  // Sync actionHandlers
  useEffect(() => {
    actionHandlers.onEdit = (id) =>
      setFormState({ open: true, editUser: usersData.find((u) => u.id === id) ?? null });
    actionHandlers.onDeleteConfirm = (id) => setConfirmDelete({ open: true, ids: [id] });
    actionHandlers.onDelete = (id) => bulkDeleteMutation.mutate([id]);
    actionHandlers.onToggle = (id, isActive) =>
      toggleMutation.mutate({ id, isActive: !isActive });
    actionHandlers.onToggleEmailSent = (id, emailSent) =>
      toggleEmailSentMutation.mutate({ id, emailSent: !emailSent });
    actionHandlers.onResend = (_id, email) => {
      if (!email) return;
      const cooldownUntil = resendCooldowns[email] ?? 0;
      if (cooldownUntil > Date.now()) return;

      setResendingEmail(email);
      resendVerificationMutation.mutate(email, {
        onSuccess: () => {
          setCurrentTime(Date.now());
          setResendCooldowns((prev) => ({
            ...prev,
            [email]: Date.now() + RESEND_COOLDOWN_MS,
          }));
        },
        onError: (error) => {
          const serverCooldownMs = getCooldownFromError(error);
          if (!serverCooldownMs) return;

          setCurrentTime(Date.now());
          setResendCooldowns((prev) => ({
            ...prev,
            [email]: Date.now() + serverCooldownMs,
          }));
        },
        onSettled: () => {
          setResendingEmail((current) => (current === email ? null : current));
        },
      });
    };
    return () => {
      actionHandlers.onEdit          = () => {};
      actionHandlers.onDelete        = () => {};
      actionHandlers.onDeleteConfirm = () => {};
      actionHandlers.onToggle        = () => {};
      actionHandlers.onToggleEmailSent = () => {};
      actionHandlers.onResend        = () => {};
    };
  }, [usersData, bulkDeleteMutation, toggleMutation, toggleEmailSentMutation, resendVerificationMutation, resendCooldowns]);

  const tableData = useMemo(
    () =>
      usersData
        .map((u) => ({
        id: u.id,
        fullNameId: u.id,
        fullName: u.fullName
          ? u.fullName.split(" ").map((w: string) => w ? w.charAt(0).toUpperCase() + w.slice(1) : w).join(" ")
          : "—",
        employeeId: u.employeeId || "—",
        email: u.email,
        designation: u.designation || "—",
        manager: u.managerName || u.managerEmail || "—",
        managerId: u.managerId ?? null,
        roleName: u.roleName,
        department: formatEnumLabel(u.department),
        phoneNumbers: formatPhoneNumbers(u.phoneNumbers),
        location: formatLocation(u.address),
        isActive: u.isActive,
        emailSent: u.emailSent,
        createdAt: formatDate(u.createdAt),
        createdBy: (() => {
          if (u.createdByName) {
            return u.createdByName.split(" ").map((w: string) => w ? w.charAt(0).toUpperCase() + w.slice(1) : w).join(" ");
          }
          if (!u.createdBy) return "—";
          if (u.createdBy === loggedInUserId && loggedInUserName) {
            return loggedInUserName.split(" ").map((w: string) => w ? w.charAt(0).toUpperCase() + w.slice(1) : w).join(" ");
          }
          return "—";
        })(),
        createdById: u.createdBy ?? null,
        updatedBy: (() => {
          if (u.updatedByName) {
            return u.updatedByName.split(" ").map((w: string) => w ? w.charAt(0).toUpperCase() + w.slice(1) : w).join(" ");
          }
          if (!u.updatedBy) return "—";
          if (u.updatedBy === loggedInUserId && loggedInUserName) {
            return loggedInUserName.split(" ").map((w: string) => w ? w.charAt(0).toUpperCase() + w.slice(1) : w).join(" ");
          }
          return "—";
        })(),
        updatedById: u.updatedBy ?? null,
        permissionsCount: u.permissions?.length ?? 0,
      })),
    [usersData, loggedInUserId, loggedInUserName],
  );

  const handleSelectionChanged = useCallback(
    (nodeIds: string[]) => {
      const ids = nodeIds
        .map((nid) => tableData.find((_, i) => String(i) === nid)?.id ?? nid)
        .filter(Boolean) as string[];
      setSelectedIds(ids);
    },
    [tableData],
  );

  const handlePageChange = useCallback(
    (newPage: number, newPageSize: number) => {
      setPage(newPage);
      setPageSize(newPageSize);
      setSelectedIds([]);
    },
    [],
  );

  const pendingFiltersRef = useRef<FilterValues>({});

  const handleFiltersChange = useCallback((val: FilterValues) => {
    setPendingFilters(val);
    pendingFiltersRef.current = val;
  }, []);

  const handleApplyFilters = useCallback(() => {
    setFilters(pendingFiltersRef.current);
    setPage(1);
    setShowFilterPanel(false);
  }, []);

  const handleClearFilters = useCallback(() => {
    setPendingFilters({});
    pendingFiltersRef.current = {};
    setFilters({});
    setPage(1);
  }, []);

  const handleDeleteSelected = useCallback(() => {
    if (!selectedIds.length) return;
    setConfirmDelete({ open: true, ids: selectedIds });
  }, [selectedIds]);

  // Inject cellRenderers into columns
  const columnsWithRenderers = useMemo(
    () =>
      columns
        .filter((c) => canViewPrivilegedColumns || !PRIVILEGED_USER_COLUMN_FIELDS.has(c.field))
        .filter((c) => c.field !== "action" || canViewPrivilegedColumns)
        .map((c) => ({
          ...c,
          ...(c.field === "fullName" && { cellRenderer: NameCellRenderer }),
          ...(c.field === "manager" && { cellRenderer: ManagerCellRenderer }),
          ...(c.field === "createdBy" && { cellRenderer: CreatedByCellRenderer }),
          ...(c.field === "updatedBy" && { cellRenderer: UpdatedByCellRenderer }),
          ...(c.field === "isActive" && { cellRenderer: StatusCellRenderer }),
          ...(c.field === "emailSent" && { cellRenderer: EmailSentCellRenderer }),
          ...(c.field === "permissionsCount" && {
            cellRenderer: PermissionsCellRenderer,
          }),
          ...(c.field === "action" && {
            cellRenderer: ActionCellRenderer,
            sortable: false,
            filter: false,
          }),
        })),
    [columns, canViewPrivilegedColumns],
  );

  const effectiveColumnsWithRenderers = useMemo(() => {
    // Desktop pinned is fine; on mobile pinned columns make the first column "stuck".
    if (windowWidth >= 768) return columnsWithRenderers;
    return columnsWithRenderers.map((col) => ("pinned" in col ? { ...col, pinned: undefined } : col));
  }, [columnsWithRenderers, windowWidth]);

  const handleColumnsChange = useCallback((cols: CommonColumnConfig[]) => {
    setColumns(cols);
    const toSave = cols.map(({ field, visible }) => ({ field, visible }));
    localStorage.setItem("usersTableColumns", JSON.stringify(toSave));
  }, []);

  const toolbarActions = [
    canCreate && {
      key: "add",
      label: "New User",
      icon: <Plus className="h-4 w-4" />,
      onClick: () => setFormState({ open: true, editUser: null }),
      variant: "primary" as const,
    },
 
    {
      key: "filter",
      label: "Filter",
      icon: <FilterIcon className="h-4 w-4" />,
      onClick: () => setShowFilterPanel(true),
      variant: "outline" as const,
    },
    {
      key: "columns",
      label: "Columns",
      icon: <Columns2 className="h-4 w-4" />,
      onClick: () => columnPanelOpener?.(),
      variant: "outline" as const,
      show: view === "list",
    },
    // {
    //   key: "view_board",
    //   label: "",
    //   icon: <LayoutGrid className="h-4 w-4" />,
    //   onClick: () => setView("board"),
    //   variant: "outline" as const,
    // },
    // {
    //   key: "view_list",
    //   label: "",
    //   icon: <List className="h-4 w-4" />,
    //   onClick: () => setView("list"),
    //   variant: "outline" as const,
    // },
    
    canDelete && {
      key: "delete",
      label: "Delete",
      icon: <Trash2 className="h-4 w-4" />,
      onClick: handleDeleteSelected,
      variant: "danger" as const,
      disabled: selectedIds.length === 0,
    },
  ].filter(Boolean) as any;

  const viewTabs = useMemo(() => {
    return [
      { key: "list", label: "", icon: <List className="h-4 w-4" /> },
      { key: "board", label: "", icon: <LayoutGrid className="h-4 w-4" /> },
    ];
  }, []);

  if (isLoading) {
    return <UserSkeleton />;
  }

  return (
    <div className="flex h-full max-h-full min-h-0 flex-col gap-6 overflow-hidden">
      {is403 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800 px-4 py-3 text-sm text-amber-700 dark:text-amber-400">
          You don't have permission to view users. Contact your admin.
        </div>
      )}
      <section className="flex min-h-0 flex-1 flex-col space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {selectedIds.length > 0 && (
            <span className="rounded-full border border-brand-200 px-4 py-1 text-xs font-medium text-brand-600 bg-brand-50">
              {selectedIds.length} selected
            </span>
          )}
        </div>

        {/* Keep list → card order left-to-right (RTL layouts reverse flex row and put board first visually). */}
        <div className="w-full mb-1" dir="ltr">
          <CommonToolbar
            search={search}
            onSearchChange={setSearch}
            placeholder="Search by name, email, employeeId..."
            className="p-0"
            tabs={viewTabs}
            selectedTab={view}
            onTabChange={(key) => setView(key as "list" | "board")}
            actions={toolbarActions}
          />
        </div>
     
        <CommonFilterPanel
          open={showFilterPanel}
          onClose={() => setShowFilterPanel(false)}
          filterFields={FILTER_FIELDS}
          filters={pendingFilters}
          onFiltersChange={handleFiltersChange}
          onApplyFilters={handleApplyFilters}
          onClearFilters={handleClearFilters}
          entityKey="users"
          defaultFilters={{}}
          className="register-filter-panel"
        />

        {view === "board" ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <UserCards
            users={tableData}
            loading={isLoading}
            columns={effectiveColumnsWithRenderers}
            page={pagination?.page ?? page}
            pageSize={pagination?.limit ?? pageSize}
            total={pagination?.total ?? 0}
            totalPages={pagination?.totalPages ?? 1}
            onPageChange={handlePageChange}
            gridContext={{
              canEdit,
              canDelete,
              resendCooldowns,
              currentTime,
              resendingEmail,
            }}
          />
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <CommonTable
            entityKey="users"
            className="inventory-table-surface"
            refColumnPanel={columnPanelRef}
            columns={effectiveColumnsWithRenderers}
            defaultColumns={defaultColumns}
            data={tableData}
            columnSelectorTitle="User columns"
            loading={isLoading}
            onSelectionChanged={handleSelectionChanged}
            onColumnsChange={handleColumnsChange}
            gridOptions={{
              context: {
                canEdit,
                canDelete,
                resendCooldowns,
                currentTime,
                resendingEmail,
              },
            }}
            onResetColumns={() => {
              setColumns(defaultColumns.map((c) => ({ ...c })));
              localStorage.removeItem("usersTableColumns");
              localStorage.removeItem("usersTableColumnOrder");
            }}
            page={pagination?.page ?? page}
            pageSize={pagination?.limit ?? pageSize}
            total={pagination?.total ?? 0}
            totalPages={pagination?.totalPages ?? 1}
            onPageChange={handlePageChange}
          />
          </div>
        )}
      </section>

      <UserForms
        open={activeFormState.open}
        onClose={() => {
          setFormState({ open: false, editUser: null });
          if (selectedUserId) {
            const nextParams = new URLSearchParams(searchParams);
            nextParams.delete("userId");
            setSearchParams(nextParams, { replace: true });
          }
        }}
        editUser={activeFormState.editUser}
      />

      <ConfirmationDialog
        open={confirmDelete.open}
        type="danger"
        title="Delete User"
        message={`Are you sure you want to delete ${confirmDelete.ids.length > 1 ? `${confirmDelete.ids.length} users` : "this user"}? This action cannot be undone.`}
        confirmText="Yes, Delete"
        cancelText="No, Cancel"
        isLoading={bulkDeleteMutation.isPending}
        onClose={() => setConfirmDelete({ open: false, ids: [] })}
        onConfirm={() =>
          bulkDeleteMutation.mutate(confirmDelete.ids, {
            onSuccess: () => {
              setConfirmDelete({ open: false, ids: [] });
              setSelectedIds([]);
            },
          })
        }
      />
    </div>
  );
};

export default Register;
