import React, { useEffect, useMemo, useState } from "react";
import { Pencil } from "lucide-react";
import { Link } from "react-router-dom";
import Skeleton from "@/components/common/Skeleton";
import CommonTable from "@/components/core/table/CommonTable";
import type { CommonColumnConfig } from "@/components/core/table/CommonTable";
import type { ICellRendererParams } from "@ag-grid-community/core";
import { useWindowSize } from "usehooks-ts";
import { useGridTheme } from "@/store/useGridTheme";
import {
  DEPARTMENT_LABEL,
  type Ticket,
  type TicketPriority,
  type TicketStatus,
} from "../../../services/operations/ticketAPI";



const STATUS_LABEL: Record<TicketStatus, string> = {
  open: "Open",
  in_progress: "In Progress",
  on_hold: "On Hold",
  resolved: "Resolved",
  closed: "Closed",
};



function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function TicketTitleCell({ data }: { data: Ticket }) {
  return (
    <div className="flex h-full items-center justify-start py-1" data-no-row-click="true">
      <Link
        to={`/tickets/${data.id}`}
        className="text-brand-600 dark:text-brand-600 leading-tight hover:underline"
      >
        {data.title}
      </Link>
      

    </div>
  );
}

function TicketIdCell({ value, data }: { value: string, data: Ticket }) {
  return (
    <div className="flex items-center h-full">
      <Link
        to={`/tickets/${data.id}`}
        className="text-brand-600 dark:text-brand-600 leading-tight hover:underline"
      >
        <span >{value || "—"}</span>
      </Link>
    </div>
  );
}

const TICKET_STATUS_STYLES: Record<TicketStatus, string> = {
  open: "inline-flex items-center justify-center min-w-20 h-5 px-2 text-[10px] leading-none font-bold rounded-full border border-blue-500 text-blue-600 bg-blue-500/10",
  in_progress: "inline-flex items-center justify-center min-w-20 h-5 px-2 text-[10px] leading-none font-bold rounded-full border border-cyan-500 text-cyan-600 bg-cyan-500/10",
  on_hold: "inline-flex items-center justify-center min-w-20 h-5 px-2 text-[10px] leading-none font-bold rounded-full border border-orange-500 text-orange-600 bg-orange-500/10",
  resolved: "inline-flex items-center justify-center min-w-20 h-5 px-2 text-[10px] leading-none font-bold rounded-full border border-green-500 text-green-600 bg-green-500/10",
  closed: "inline-flex items-center justify-center min-w-20 h-5 px-2 text-[10px] leading-none font-bold rounded-full border border-slate-500 text-slate-600 bg-slate-500/10",
};

const TICKET_PRIORITY_STYLES: Record<TicketPriority, string> = {
  low: "inline-flex items-center justify-center min-w-20 h-5 px-2 text-[10px] leading-none font-bold rounded-full border border-slate-500 text-slate-600 bg-slate-500/10",
  medium: "inline-flex items-center justify-center min-w-20 h-5 px-2 text-[10px] leading-none font-bold rounded-full border border-blue-500 text-blue-600 bg-blue-500/10",
  high: "inline-flex items-center justify-center min-w-20 h-5 px-2 text-[10px] leading-none font-bold rounded-full border border-orange-500 text-orange-600 bg-orange-500/10",
  urgent: "inline-flex items-center justify-center min-w-20 h-5 px-2 text-[10px] leading-none font-bold rounded-full border border-red-500 text-red-600 bg-red-500/10",
};

function StatusCell({ value }: { value: TicketStatus }) {
  return (
    <div className="flex items-center h-full">
      <span className={TICKET_STATUS_STYLES[value] ?? TICKET_STATUS_STYLES.open}>
        {STATUS_LABEL[value] ?? value}
      </span>
    </div>
  );
}

function PriorityCell({ value }: { value: TicketPriority }) {
  return (
    <div className="flex items-center h-full">
      <span className={TICKET_PRIORITY_STYLES[value] ?? TICKET_PRIORITY_STYLES.medium}>
        {value.charAt(0).toUpperCase() + value.slice(1)}
      </span>
    </div>
  );
}

function AssigneeCell({ data }: { data: Ticket }) {
  const assigneeName = data.assignee_name || "—";

  return (
    <div className="flex items-center h-full">
      <span >
        {assigneeName}
      </span>
    </div>
  );
}

function ProjectCell({ data }: { data: Ticket }) {
  const projectName = data.project_name || "—";
  const projectId = data.project_id;

  return (
    <div className="flex items-center h-full" data-no-row-click="true">
      {projectId ? (
        <Link
          to={`/projects/${projectId}`}
          title={`Open ${projectName} project`}
          className="text-brand-600 hover:underline"
        >
          {projectName}
        </Link>
      ) : (
        <span>{projectName}</span>
      )}
    </div>
  );
}

function DepartmentCell({ value }: { value: string }) {
  return (
    <div className="flex items-center h-full">
      <span>
        {DEPARTMENT_LABEL[value as keyof typeof DEPARTMENT_LABEL] ?? value ?? "—"}
      </span>
    </div>
  );
}

function DateCell({ value }: { value: string }) {
  return (
    <div className="flex items-center h-full">
      <span>{formatDate(value)}</span>
    </div>
  );
}

function ActionsCell({
  data,
  onEdit,
  canEdit = true,
}: {
  data: Ticket;
  onEdit: (id: string) => void;
  canEdit?: boolean;
}) {
  if (!canEdit) return null;

  return (
    <div className="flex items-center ml-4 h-full" data-no-row-click="true">
      <button
        type="button"
        onClick={() => onEdit(data.id)}
        className="inline-flex items-center justify-center text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-200 transition-colors"
      >
        <Pencil className="h-4 w-4 text-brand-500" />
      </button>
    </div>
  );
}

interface TicketListViewProps {
  tickets: Ticket[];
  isLoading?: boolean;
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  onPageChange: (page: number, pageSize: number) => void;
  onEditTicket: (id: string) => void;
  onRowClick: (ticket: Ticket) => void;
  onSelectionChanged: (selectedIds: string[]) => void;
  selectionResetKey?: number;
  tableInstanceKey?: string | number;
  canEditTicket?: boolean | ((ticket: Ticket) => boolean);
  canDeleteTicket?: boolean;
  canViewAssignee?: boolean;
  refColumnPanel?: React.Ref<{ openPanel: () => void }>;
}

const TICKET_TABLE_ENTITY_KEY = "tickets-v4";
const TICKET_TABLE_STATE_KEYS = [
  "ticketsTableColumns",
  "ticketsTableColumnOrder",
  "ticketsTableColumnWidths",
  "tickets-v2TableColumns",
  "tickets-v2TableColumnOrder",
  "tickets-v2TableColumnWidths",
  "tickets-v3TableColumns",
  "tickets-v3TableColumnOrder",
  "tickets-v3TableColumnWidths",
];

function TicketTableSkeleton({ canViewAssignee }: { canViewAssignee: boolean }) {
  const headerCount = canViewAssignee ? 10 : 9;

  return (
    <div className="card min-h-[720px] rounded-xl p-4">
      <div className="grid grid-cols-9 gap-4 border-b border-neutral-200 pb-4 dark:border-neutral-dark-300">
        {Array.from({ length: headerCount }).map((_, index) => (
          <Skeleton
            key={`ticket-header-${index}`}
            className={`h-4 rounded-md ${index === 1 ? "w-28" : "w-20"}`}
          />
        ))}
      </div>
      <div className="space-y-4 py-4">
        {Array.from({ length: 8 }).map((_, rowIndex) => (
          <div
            key={`ticket-row-${rowIndex}`}
            className="grid grid-cols-9 items-center gap-4 border-b border-neutral-100 pb-4 dark:border-neutral-dark-200"
          >
            <Skeleton className="h-5 w-8 rounded-md" />
            <Skeleton className="h-4 w-40 rounded-full" />
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-5 w-20 rounded-full" />
            {canViewAssignee ? <Skeleton className="h-4 w-28 rounded-full" /> : null}
            <Skeleton className="h-4 w-32 rounded-full" />
            <Skeleton className="h-4 w-24 rounded-full" />
            <Skeleton className="h-4 w-24 rounded-full" />
            <Skeleton className="h-4 w-24 rounded-full" />
            <Skeleton className="h-8 w-8 rounded-lg" />
          </div>
        ))}
      </div>
      <div className="mt-auto flex items-center justify-between border-t border-neutral-200 pt-4 dark:border-neutral-dark-300">
        <Skeleton className="h-4 w-40 rounded-full" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-20 rounded-lg" />
          <Skeleton className="h-9 w-20 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

const TicketListView: React.FC<TicketListViewProps> = ({
  tickets,
  isLoading = false,
  page,
  pageSize,
  totalCount,
  totalPages,
  onPageChange,
  onEditTicket,
  onSelectionChanged,
  selectionResetKey = 0,
  tableInstanceKey = "default",
  canEditTicket = true,
  canDeleteTicket = true,
  canViewAssignee = true,
  refColumnPanel,
}) => {
  const tableKey = `${tableInstanceKey}-${selectionResetKey}`;
  const { width: windowWidth } = useWindowSize();
  const { gridTheme } = useGridTheme();
  const tableRef = React.useRef(null);
  const defaultColumns = useMemo<CommonColumnConfig[]>(() => {
    const baseColumns: CommonColumnConfig[] = [
      {
        field: "ticket_number",
        headerName: "Ticket ID",
        visible: true,
        minWidth: 140,
        pinned: "left",
        cellRenderer: (params: ICellRendererParams<Ticket>) => (
          <TicketIdCell
            value={String(params.value ?? "")}
            data={params.data as Ticket}
          />
        ),
      },
      {
        field: "title",
        headerName: "Ticket",
        visible: true,
        minWidth: 240,
        cellRenderer: (params: ICellRendererParams<Ticket>) => <TicketTitleCell data={params.data as Ticket} />,
      },
      {
        field: "status",
        headerName: "Status",
        visible: true,
        minWidth: 130,
        cellRenderer: (params: ICellRendererParams<Ticket>) => <StatusCell value={params.value as TicketStatus} />,
      },
      {
        field: "priority",
        headerName: "Priority",
        visible: true,
        minWidth: 130,
        cellRenderer: (params: ICellRendererParams<Ticket>) => <PriorityCell value={params.value as TicketPriority} />,
      },
      {
        field: "department",
        headerName: "Department",
        visible: true,
        minWidth: 160,
        cellRenderer: (params: ICellRendererParams<Ticket>) => <DepartmentCell value={String(params.value ?? "")} />,
      },
      {
        field: "project_name",
        headerName: "Project",
        visible: true,
        minWidth: 150,
        cellRenderer: (params: ICellRendererParams<Ticket>) => <ProjectCell data={params.data as Ticket} />,
      },
      {
        field: "created_by_name",
        headerName: "Created By",
        visible: true,
        minWidth: 150,
        cellRenderer: (params: ICellRendererParams<Ticket>) => {
          const ticket = params.data as Ticket;
          return (
            <div className="flex items-center h-full" data-no-row-click="true">
              {ticket.created_by ? (
                <Link
                  to={`/profile?userId=${ticket.created_by}`}
                  className="text-brand-600 hover:underline"
                >
                  {String(params.value ?? "—")}
                </Link>
              ) : (
                <span>{String(params.value ?? "—")}</span>
              )}
            </div>
          );
        },
      },
      {
        field: "due_date",
        headerName: "Due Date",
        visible: true,
        minWidth: 130,
        cellRenderer: (params: ICellRendererParams<Ticket>) => <DateCell value={String(params.value ?? "")} />,
      },
      {
        field: "created_at",
        headerName: "Created At",
        visible: true,
        minWidth: 140,
        cellRenderer: (params: ICellRendererParams<Ticket>) => <DateCell value={String(params.value ?? "")} />,
      },
      {
        field: "actions",
        headerName: "Actions",
        visible: Boolean(canDeleteTicket || canEditTicket),
        minWidth: 150,
        sortable: false,
        filter: false,
        cellRenderer: (params: ICellRendererParams<Ticket>) => (
          <ActionsCell
            data={params.data as Ticket}
            onEdit={onEditTicket}
            canEdit={typeof canEditTicket === "function" ? canEditTicket(params.data as Ticket) : canEditTicket}
          />
        ),
      },
    ];

    if (canViewAssignee) {
      baseColumns.splice(4, 0, {
        field: "assignee_name",
        headerName: "Assigned To",
        visible: true,
        minWidth: 160,
        cellRenderer: (params: ICellRendererParams<Ticket>) => <AssigneeCell data={params.data as Ticket} />,
      });
    }

    return baseColumns;
  }, [canDeleteTicket, canEditTicket, canViewAssignee, onEditTicket]);

  const [columns, setColumns] = useState<CommonColumnConfig[]>(() => defaultColumns.map((column) => ({ ...column })));

  useEffect(() => {
    if (typeof window === "undefined") return;

    TICKET_TABLE_STATE_KEYS.forEach((storageKey) => {
      window.localStorage.removeItem(storageKey);
    });
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let nextColumns = defaultColumns.map((column) => ({ ...column }));

    try {
      const savedVisibility = window.localStorage.getItem(`${TICKET_TABLE_ENTITY_KEY}TableColumns`);
      if (savedVisibility) {
        const parsedVisibility = JSON.parse(savedVisibility) as Array<{ field: string; visible: boolean }>;
        const validFields = new Set(nextColumns.map((c) => c.field));
        const sanitizedVisibility = parsedVisibility.filter((item) => validFields.has(item.field));

        nextColumns = nextColumns.map((column) => {
          const savedColumn = sanitizedVisibility.find((item) => item.field === column.field);
          return savedColumn ? { ...column, visible: savedColumn.visible } : column;
        });
      }
    } catch {
      nextColumns = defaultColumns.map((column) => ({ ...column }));
    }

    try {
      const savedOrder = window.localStorage.getItem(`${TICKET_TABLE_ENTITY_KEY}TableColumnOrder`);
      if (savedOrder) {
        const parsedOrder = JSON.parse(savedOrder) as string[];
        const validFields = new Set(nextColumns.map((column) => column.field));
        const sanitizedOrder = parsedOrder.filter((field) => validFields.has(field));

        if (sanitizedOrder.length > 0) {
          nextColumns = [...nextColumns].sort((left, right) => {
            const leftIndex = sanitizedOrder.indexOf(left.field);
            const rightIndex = sanitizedOrder.indexOf(right.field);

            if (leftIndex === -1 && rightIndex === -1) return 0;
            if (leftIndex === -1) return 1;
            if (rightIndex === -1) return -1;
            return leftIndex - rightIndex;
          });
        }
      }
    } catch {
      // Keep current order on error
    }

    setColumns(nextColumns);
  }, [defaultColumns]);

  const effectiveColumns = useMemo(() => {
    if (!columns || columns.length === 0) return defaultColumns;
    if (windowWidth >= 768) return columns;
    return columns.map((col) => ("pinned" in col ? { ...col, pinned: undefined } : col));
  }, [columns, windowWidth, defaultColumns]);

  const handleColumnsChange = (nextColumns: CommonColumnConfig[]) => {
    setColumns(nextColumns);

    if (typeof window === "undefined") return;

    window.localStorage.setItem(
      `${TICKET_TABLE_ENTITY_KEY}TableColumns`,
      JSON.stringify(nextColumns.map(({ field, visible }) => ({ field, visible }))),
    );
    window.localStorage.setItem(
      `${TICKET_TABLE_ENTITY_KEY}TableColumnOrder`,
      JSON.stringify(nextColumns.map((column) => column.field)),
    );
  };

  const handleResetColumns = () => {
    setColumns(defaultColumns.map((column) => ({ ...column })));

    if (typeof window === "undefined") return;

    window.localStorage.removeItem(`${TICKET_TABLE_ENTITY_KEY}TableColumns`);
    window.localStorage.removeItem(`${TICKET_TABLE_ENTITY_KEY}TableColumnOrder`);
    window.localStorage.removeItem(`${TICKET_TABLE_ENTITY_KEY}TableColumnWidths`);
  };

  if (isLoading && tickets.length === 0) {
    return (
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden pb-1">
        <TicketTableSkeleton canViewAssignee={canViewAssignee} />
      </div>
    );
  }

  return (
    <div className={`flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden p-1 ${gridTheme}`}>
      <div className={`flex min-h-0 flex-1 flex-col overflow-hidden ${gridTheme}`}>
        <CommonTable
          ref={tableRef}
          key={`ticket-list-${tableKey}`}
          columns={effectiveColumns}
          defaultColumns={defaultColumns}
          data={tickets}
          loading={isLoading}
          className="flex min-h-0 flex-1 rounded-xl"
          entityKey={TICKET_TABLE_ENTITY_KEY}
          rowIdField="id"
          page={page}
          pageSize={pageSize}
          total={totalCount}
          totalPages={totalPages}
          onPageChange={onPageChange}
          getRowId={(params: { data: Ticket }) => params.data.id}
          onSelectionChanged={onSelectionChanged}
          refColumnPanel={refColumnPanel}
          onColumnsChange={handleColumnsChange}
          onResetColumns={handleResetColumns}
        />
      </div>
    </div>
  );
};

export default TicketListView;
