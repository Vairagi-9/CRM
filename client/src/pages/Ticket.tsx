import { useEffect, useMemo, useRef, useState } from "react";
import { LayoutGrid, List } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAppSelector } from "@/store/hooks";
import TicketHeader from "@/components/core/ticket/TicketHeader";
import TicketBoard from "@/components/core/ticket/TicketBoard";
import TicketListView from "@/components/core/ticket/TicketListView";
import TicketFormPanel from "@/components/core/ticket/TicketFormPanel";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import appToast from "@/components/common/toast";
import type { FilterValues } from "@/components/core/table/CommonFilterPanel";
import { formatErrorForToast } from "@/utils/errorFormatter";
import type {
  DepartmentEnum,
  Ticket as TicketItem,
  TicketFilterParams,
  TicketStatus,
} from "@/services/operations/ticketAPI";
import {
  useBulkDeleteTicketsMutation,
  useCompletedProjectsQuery,
  useInfiniteTicketsPaginatedQuery,
  useTicketUsersQuery,
  useTicketsPaginatedQuery,
} from "@/services/operations/ticketAPI";
import type { TicketFormValues } from "@/components/core/ticket/AddTicket";

const DEFAULT_BOARD_BATCH_SIZE = 10;
const DEFAULT_LIST_PAGE_SIZE = 50;
const TICKET_PAGE_SIZE_STORAGE_KEY = "ticket-page-size-preference";
const TICKET_VIEW_STORAGE_KEY = "ticket-view-preference";

function getStoredTicketView(): "list" | "board" {
  if (typeof window === "undefined") return "board";

  const savedView = window.localStorage.getItem(TICKET_VIEW_STORAGE_KEY);
  return savedView === "list" ? "list" : "board";
}

function getInitialTicketView(): "list" | "board" {
  return getStoredTicketView();
}

function hasTicketPermission(
  currentUserRole: string | null | undefined,
  permissions: string[] | null | undefined,
  ...requiredPermissions: string[]
) {
  return Boolean(
    currentUserRole === "super_admin" ||
      permissions?.includes("*") ||
      permissions?.includes("ticket:manage") ||
      requiredPermissions.some((permission) => permissions?.includes(permission)),
  );
}

function hasAnyPermission(
  currentUserRole: string | null | undefined,
  permissions: string[] | null | undefined,
  ...requiredPermissions: string[]
) {
  return Boolean(
    currentUserRole === "super_admin" ||
      permissions?.includes("*") ||
      requiredPermissions.some((permission) => permissions?.includes(permission)),
  );
}

function canReadTickets(
  currentUserRole: string | null | undefined,
  permissions: string[] | null | undefined,
) {
  return hasTicketPermission(
    currentUserRole,
    permissions,
    "ticket:read:all",
    "ticket:read:assigned",
    "ticket:read:own",
  );
}

function ticketToFormValues(ticket: TicketItem): Partial<TicketFormValues> {
  return {
    ticket_name: ticket.title,
    description: ticket.description,
    priority: ticket.priority,
    department_id: ticket.department,
    project_id: ticket.project_id ?? "",
    project_name: ticket.project_name ?? "",
    due_date: ticket.due_date ? ticket.due_date.split("T")[0] : "",
    attachments: [],
  };
}

const Ticket = () => {
  const navigate = useNavigate();
  const columnPanelRef = useRef<{ openPanel: () => void }>(null);

  const currentUser = useAppSelector((state) => state.auth.user);
  const currentUserId = currentUser?.id ?? null;
  const currentUserRole = currentUser?.role ?? null;
  const permissions = useAppSelector((state) => state.auth.permissions);
  const isPermissionsReady = permissions !== null;

  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<FilterValues>({});
  const [desktopView, setDesktopView] = useState<"list" | "board">(getInitialTicketView);

  const viewTabs = useMemo(() => {
    return [
      { key: "list" as const, label: "", icon: <List className="h-4 w-4" /> },
      { key: "board" as const, label: "", icon: <LayoutGrid className="h-4 w-4" /> },
    ];
  }, []);
  const [selectedTicketIds, setSelectedTicketIds] = useState<string[]>([]);
  const [selectionResetKey, setSelectionResetKey] = useState(0);
  const [bulkDeleteIds, setBulkDeleteIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(() => {
    if (typeof window === "undefined") return DEFAULT_LIST_PAGE_SIZE;
    const saved = Number(window.localStorage.getItem(TICKET_PAGE_SIZE_STORAGE_KEY) ?? DEFAULT_LIST_PAGE_SIZE);
    return [10, 20, 50, 100].includes(saved) ? saved : DEFAULT_LIST_PAGE_SIZE;
  });

  const [panelOpen, setPanelOpen] = useState(false);
  const [editingTicket, setEditingTicket] = useState<TicketItem | null>(null);
  const view = desktopView;

  const isRestrictedTicketUser = currentUserRole === "client";

  const canReadTicket = canReadTickets(currentUserRole, permissions);
  const canCreateTicket = hasTicketPermission(currentUserRole, permissions, "ticket:create");
  const canEditAnyTicket = !isRestrictedTicketUser && hasTicketPermission(currentUserRole, permissions, "ticket:update:all");
  const canDeleteTicket = !isRestrictedTicketUser && hasTicketPermission(currentUserRole, permissions, "ticket:delete", "ticket:delete:all");
  const canChangeStatus = !isRestrictedTicketUser && hasTicketPermission(currentUserRole, permissions, "ticket:update:all", "ticket:update:assigned", "ticket:status:resolved:close");

  const isClientUser = currentUserRole === "client";
  const canReadProjects = hasAnyPermission(
    currentUserRole,
    permissions,
    "project:read:all",
    "project:read:assigned",
    "project:read:own",
  );
  const canReadUsers = !isRestrictedTicketUser && hasAnyPermission(currentUserRole, permissions, "user:read");
  const canFilterProjects = !isClientUser && canReadProjects;
  const canFilterUsers = !isRestrictedTicketUser && canReadUsers;
  const canViewAssigneeColumn = !isRestrictedTicketUser;

  const canEditTicket = (ticket: Pick<TicketItem, "created_by">) =>
    !isRestrictedTicketUser && (canEditAnyTicket || String(ticket.created_by) === String(currentUserId));

  const toBooleanFilter = (value: unknown): boolean | undefined => {
    if (value === "true") return true;
    if (value === "false") return false;
    return undefined;
  };

  const startDateFilter = (filters.start_date as string) || undefined;
  const endDateFilter = (filters.end_date as string) || undefined;
  const createdFromDateTime = startDateFilter ? `${startDateFilter}T00:00:00.000Z` : undefined;
  const createdToDateTime = endDateFilter ? `${endDateFilter}T23:59:59.999Z` : undefined;

  const ticketFilters: TicketFilterParams = {
    status: (filters.status || undefined) as TicketStatus | undefined,
    priority: (filters.priority || undefined) as TicketFilterParams["priority"] | undefined,
    department: (filters.department || undefined) as DepartmentEnum | undefined,
    project_name: canFilterProjects ? (filters.project_name || undefined) as string | undefined : undefined,
    assigned_to: canFilterUsers ? (filters.assigned_to || undefined) as string | undefined : undefined,
    created_by: canFilterUsers ? (filters.created_by || undefined) as string | undefined : undefined,
    updated_by: canFilterUsers ? (filters.updated_by || undefined) as string | undefined : undefined,
    updated_at: (filters.updated_at || undefined) as string | undefined,
    created_from: createdFromDateTime,
    created_to: createdToDateTime,
    overdue: toBooleanFilter(filters.overdue),
    search: search.trim().toLowerCase() || undefined,
  };

  const filtersKey = JSON.stringify(ticketFilters);
  const listTicketFilters: TicketFilterParams = {
    ...ticketFilters,
    page,
    limit: pageSize,
  };
  const boardTicketFilters: TicketFilterParams = {
    ...ticketFilters,
    limit: DEFAULT_BOARD_BATCH_SIZE,
  };

  const { mutate: bulkDeleteTickets, isPending: isBulkDeleting } = useBulkDeleteTicketsMutation();
  const {
    data: listTicketData,
    isLoading: isListTicketsLoading,
    isError: isListTicketsError,
    error: listTicketsError,
  } = useTicketsPaginatedQuery(
    listTicketFilters,
    currentUserId ?? currentUserRole ?? "anonymous",
    { enabled: canReadTicket && view === "list" },
  );
  const {
    data: boardTicketData,
    isLoading: isBoardTicketsLoading,
    isError: isBoardTicketsError,
    error: boardTicketsError,
    refetch: refetchBoardTickets,
    fetchNextPage: fetchNextBoardPage,
    hasNextPage: hasMoreBoardTickets,
    isFetchingNextPage: isBoardLoadingMore,
  } = useInfiniteTicketsPaginatedQuery(
    boardTicketFilters,
    currentUserId ?? currentUserRole ?? "anonymous",
    { enabled: canReadTicket && view === "board" },
  );

  const { data: projects = [] } = useCompletedProjectsQuery(true);
  const { data: ticketUsers = [] } = useTicketUsersQuery(100, canReadUsers);

  const listFetchedTickets = useMemo(() => listTicketData?.tickets ?? [], [listTicketData?.tickets]);
  const boardFetchedTickets = useMemo(
    () => boardTicketData?.pages.flatMap((pageData) => pageData.tickets) ?? [],
    [boardTicketData?.pages],
  );
  const fetchedTickets = view === "board" ? boardFetchedTickets : listFetchedTickets;
  const updatedByFilter = String(filters.updated_by ?? "").trim().toLowerCase();

  const resetTicketViewState = () => {
    setPage(1);
    setSelectedTicketIds([]);
    setSelectionResetKey((prev) => prev + 1);
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(TICKET_VIEW_STORAGE_KEY, desktopView);
  }, [desktopView]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(TICKET_PAGE_SIZE_STORAGE_KEY, String(pageSize));
    }
  }, [pageSize]);

  useEffect(() => {
    const activeError = view === "board" ? boardTicketsError : listTicketsError;
    const hasActiveError = view === "board" ? isBoardTicketsError : isListTicketsError;

    if (!canReadTicket || !hasActiveError || !activeError) return;

    const { mainMessage, parameterMessages } = formatErrorForToast(activeError);
    appToast.error(mainMessage);

    parameterMessages
      .filter((message) => Boolean(message) && message !== mainMessage)
      .slice(0, 3)
      .forEach((message, index) => {
        window.setTimeout(() => appToast.error(message), 140 * (index + 1));
      });
  }, [boardTicketsError, canReadTicket, isBoardTicketsError, isListTicketsError, listTicketsError, view]);

  const filteredTickets = useMemo(() => {
    if (!updatedByFilter) return fetchedTickets;

    return fetchedTickets.filter((ticket) => {
      const updatedByName = String((ticket as unknown as { updated_by_name?: string }).updated_by_name ?? ticket.created_by_name ?? "").toLowerCase();
      const updatedByEmail = String((ticket as unknown as { updated_by_email?: string }).updated_by_email ?? "").toLowerCase();
      const updatedById = String((ticket as unknown as { updated_by?: string }).updated_by ?? ticket.created_by ?? "").toLowerCase();

      return (
        updatedByName === updatedByFilter ||
        updatedByEmail === updatedByFilter ||
        updatedById === updatedByFilter
      );
    });
  }, [fetchedTickets, updatedByFilter]);

  const serverReportedTotal = Number(
    (view === "board" ? boardTicketData?.pages[0]?.total : listTicketData?.total) ?? fetchedTickets.length,
  );
  const totalCount = serverReportedTotal;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const boardStatusCounts = boardTicketData?.pages[0]?.statusCounts;

  const listTickets = useMemo(() => {
    if (filteredTickets.length <= pageSize) {
      return filteredTickets;
    }

    const startIndex = (page - 1) * pageSize;
    return filteredTickets.slice(startIndex, startIndex + pageSize);
  }, [filteredTickets, page, pageSize]);

  const boardTickets = filteredTickets;

  const currentPage = Math.min(page, totalPages);

  const handleOpenCreate = () => {
    if (!canCreateTicket) return;
    setEditingTicket(null);
    setPanelOpen(true);
  };

  const handleEditTicket = (id: string) => {
    const ticket = fetchedTickets.find((t) => t.id === id);
    if (!ticket) return;
    if (!canEditTicket(ticket)) return;
    setEditingTicket(ticket);
    setPanelOpen(true);
  };

  const handleClosePanel = () => {
    setPanelOpen(false);
    setEditingTicket(null);
  };

  const handleOpenDetail = (ticket: TicketItem) => {
    navigate(`/tickets/${ticket.id}`);
  };

  const handleBulkDelete = () => {
    if (selectedTicketIds.length === 0 || isBulkDeleting) return;
    if (!canDeleteTicket) return;
    setBulkDeleteIds([...selectedTicketIds]);
  };

  const handleConfirmBulkDelete = () => {
    if (bulkDeleteIds.length === 0 || isBulkDeleting) return;

    const ticketIds = [...bulkDeleteIds];
    setSelectedTicketIds([]);
    setSelectionResetKey((prev) => prev + 1);
    setBulkDeleteIds([]);

    bulkDeleteTickets({ ticketIds });
  };

  const projectOptions = useMemo(
    () => projects.map((project) => ({ value: project.name, label: project.name })),
    [projects],
  );

  const userOptions = useMemo(
    () => ticketUsers.map((user) => ({ value: user.label, label: user.label })),
    [ticketUsers],
  );

  const updatedByOptions = useMemo(
    () => ticketUsers.map((user) => ({ value: user.label.toLowerCase(), label: user.label })),
    [ticketUsers],
  );

  if (!isPermissionsReady) {
    return (
      <div className="flex min-h-[320px] items-center justify-center px-4 py-6 md:px-6">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-brand-600 dark:border-neutral-dark-300 dark:border-t-brand-400" />
      </div>
    );
  }

  if (!canReadTicket) {
    return (
      <div className="flex flex-col gap-1 pb-6 text-neutral-900 outline-none dark:text-neutral-100">
        <div className="px-4 pt-1 md:px-6">
          <div className="rounded-3xl border border-dashed border-neutral-300 bg-white p-8 shadow-sm dark:border-neutral-700 dark:bg-neutral-900">
            <h1 className="text-2xl font-semibold tracking-tight">Tickets</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-neutral-600 dark:text-neutral-400">
              You do not have permission to view tickets. Ask an administrator for
              <span className="mx-1 font-medium text-neutral-800 dark:text-neutral-200">ticket:read:all</span>
              or
              <span className="mx-1 font-medium text-neutral-800 dark:text-neutral-200">ticket:read:assigned</span>
              access to open this module.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full max-h-full min-h-0 flex-col gap-1 overflow-hidden text-neutral-900 outline-none dark:text-neutral-100">
      <div className="shrink-0 pt-1">
        <TicketHeader
          search={search}
          onSearchChange={(value) => {
            setSearch(value);
            resetTicketViewState();
          }}
          filters={filters}
          onFiltersChange={(nextFilters) => {
            setFilters(nextFilters);
            resetTicketViewState();
          }}
          onApplyFilters={resetTicketViewState}
          onClearFilters={() => {
            setFilters({});
            resetTicketViewState();
          }}
          onNewTicket={handleOpenCreate}
          onOpenColumns={() => columnPanelRef.current?.openPanel()}
          view={view}
          viewTabs={viewTabs}
          onViewChange={(nextView) => {
            setDesktopView(nextView);
          }}
          selectedCount={selectedTicketIds.length}
          onBulkDelete={handleBulkDelete}
          isBulkDeleting={isBulkDeleting}
          canCreateTicket={canCreateTicket}
          canDeleteTicket={canDeleteTicket}
          canFilterProjects={canFilterProjects}
          canFilterUsers={canFilterUsers}
          showOwnerScopedFilters={canFilterUsers}
          projectOptions={projectOptions}
          assigneeOptions={userOptions}
          createdByOptions={userOptions}
          updatedByOptions={updatedByOptions}
        />
      </div>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      {view === "board" && (
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <TicketBoard
          tickets={boardTickets}
          statusCounts={boardStatusCounts}
          isLoading={isBoardTicketsLoading}
          isError={isBoardTicketsError}
          onRetry={() => {
            void refetchBoardTickets();
          }}
          hasMore={Boolean(hasMoreBoardTickets)}
          isLoadingMore={isBoardLoadingMore}
          onLoadMore={() => {
            if (isBoardLoadingMore || !hasMoreBoardTickets) return;
            void fetchNextBoardPage();
          }}
          onEditTicket={handleEditTicket}
          onDetailTicket={handleOpenDetail}
          canEditTicket={canEditTicket}
          canDeleteTicket={canDeleteTicket}
          canChangeStatus={canChangeStatus}
          selectedTicketIds={selectedTicketIds}
          onSelectionChange={setSelectedTicketIds}
        />
        </div>
      )}

      {view === "list" && (
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <TicketListView
          tickets={listTickets}
          isLoading={isListTicketsLoading}
          page={currentPage}
          pageSize={pageSize}
          totalCount={totalCount}
          totalPages={totalPages}
          tableInstanceKey={`${filtersKey}-${view}`}
          refColumnPanel={columnPanelRef}
          onPageChange={(nextPage, nextPageSize) => {
            if (nextPageSize !== pageSize) {
              setPage(1);
              setPageSize(nextPageSize);
              return;
            }

            setPage(nextPage);
            setPageSize(nextPageSize);
          }}
          onEditTicket={handleEditTicket}
          onRowClick={handleOpenDetail}
          canEditTicket={canEditTicket}
          canDeleteTicket={canDeleteTicket}
          onSelectionChanged={setSelectedTicketIds}
          selectionResetKey={selectionResetKey}
          canViewAssignee={canViewAssigneeColumn}
        />
        </div>
      )}
      </div>

      {(canCreateTicket || (editingTicket && canEditTicket(editingTicket))) && (
        <TicketFormPanel
          open={panelOpen}
          onClose={handleClosePanel}
          isEdit={!!editingTicket}
          ticketId={editingTicket?.id}
          initialValues={editingTicket ? ticketToFormValues(editingTicket) : undefined}
        />
      )}

      <ConfirmationDialog
        open={bulkDeleteIds.length > 0}
        onClose={() => setBulkDeleteIds([])}
        onConfirm={handleConfirmBulkDelete}
        title="Delete Selected Tickets"
        message={`Are you sure you want to delete ${bulkDeleteIds.length} selected ticket(s)? This action cannot be undone.`}
        confirmText="Delete Tickets"
        cancelText="Cancel"
        type="danger"
        isLoading={isBulkDeleting}
      />
    </div>
  );
};

export default Ticket;
