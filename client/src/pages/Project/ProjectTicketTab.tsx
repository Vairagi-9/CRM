import { useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  LifeBuoy,
  Plus,
  Search,
  UserRound,
} from "lucide-react";
import Input from "@/components/common/Input";
import PillTabs from "@/components/common/PillTabs";
import TicketDetailModal from "@/components/core/ticket/TicketDetailModal";
import TicketFormPanel from "@/components/core/ticket/TicketFormPanel";
import Skeleton from "@/components/common/Skeleton";
import {
  DEPARTMENT_LABEL,
  type TicketFilterParams,
  type TicketPriority,
  type TicketStatus,
  useProjectTicketsPaginatedQuery,
} from "@/services/operations/ticketAPI";

interface Props {
  projectId: string;
  projectName?: string;
  className?: string;
}

const filterTabs = [
  { key: "all", label: "All" },
  { key: "open", label: "Open" },
  { key: "in_progress", label: "In Progress" },
  { key: "on_hold", label: "On Hold" },
  { key: "resolved", label: "Resolved" },
  { key: "closed", label: "Closed" },
];

const STATUS_BADGE: Record<TicketStatus, string> = {
  open: "bg-blue-50 text-blue-700 ring-1 ring-blue-200 dark:bg-blue-950/30 dark:text-blue-300 dark:ring-blue-800",
  in_progress: "bg-sky-50 text-sky-700 ring-1 ring-sky-200 dark:bg-sky-950/30 dark:text-sky-300 dark:ring-sky-800",
  on_hold: "bg-orange-50 text-orange-700 ring-1 ring-orange-200 dark:bg-orange-950/30 dark:text-orange-300 dark:ring-orange-800",
  resolved: "bg-green-50 text-green-700 ring-1 ring-green-200 dark:bg-green-950/30 dark:text-green-300 dark:ring-green-800",
  closed: "bg-neutral-100 text-neutral-600 ring-1 ring-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:ring-neutral-700",
};

const STATUS_LABEL: Record<TicketStatus, string> = {
  open: "Open",
  in_progress: "In Progress",
  on_hold: "On Hold",
  resolved: "Resolved",
  closed: "Closed",
};

const PRIORITY_BADGE: Record<TicketPriority, string> = {
  low: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:ring-emerald-800",
  medium: "bg-amber-50 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-950/30 dark:text-amber-300 dark:ring-amber-800",
  high: "bg-red-50 text-red-700 ring-1 ring-red-200 dark:bg-red-950/30 dark:text-red-300 dark:ring-red-800",
  urgent: "bg-pink-50 text-pink-700 ring-1 ring-pink-200 dark:bg-pink-950/30 dark:text-pink-300 dark:ring-pink-800",
};

const formatDate = (iso?: string | null) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const TicketCardSkeleton = () => (
  <div className="rounded-2xl border border-neutral-200 bg-neutral-50/80 p-5 dark:border-neutral-800 dark:bg-neutral-900">
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-3 w-28" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-7 w-20 rounded-full" />
        <Skeleton className="h-7 w-16 rounded-full" />
      </div>
    </div>
    <div className="mt-4 grid gap-3 sm:grid-cols-3">
      <Skeleton className="h-14 w-full rounded-xl" />
      <Skeleton className="h-14 w-full rounded-xl" />
      <Skeleton className="h-14 w-full rounded-xl" />
    </div>
  </div>
);

const ProjectTicketTabSkeleton = ({
  className = "col-span-12 lg:col-span-6 scrollbar-hide",
}: {
  className?: string;
}) => (
  <div className={className}>
    <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <div className="space-y-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-10 w-full max-w-lg" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-9 w-24 rounded-full" />
          ))}
        </div>
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <TicketCardSkeleton key={index} />
          ))}
        </div>
      </div>
    </div>
  </div>
);

const InfoTile = ({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) => (
  <div className="rounded-xl border border-neutral-200 bg-white px-3 py-3 dark:border-neutral-800 dark:bg-neutral-900/70">
    <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400">
      <span className="text-neutral-400 dark:text-neutral-500">{icon}</span>
      <span>{label}</span>
    </div>
    <p className="mt-2 truncate text-sm font-semibold text-neutral-900 dark:text-neutral-100">
      {value}
    </p>
  </div>
);

const ProjectTicketTab = ({
  projectId,
  projectName,
  className = "col-span-12 lg:col-span-6 scrollbar-hide",
}: Props) => {
  const [activeFilter, setActiveFilter] = useState(filterTabs[0].key);
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(6);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const filters = useMemo<TicketFilterParams>(
    () => ({
      project_id: projectId,
      ...(activeFilter !== "all" && { status: activeFilter as TicketStatus }),
      ...(searchTerm.trim() && { search: searchTerm.trim() }),
      page,
      limit: pageSize,
    }),
    [activeFilter, page, pageSize, projectId, searchTerm],
  );

  const { data, isLoading } = useProjectTicketsPaginatedQuery(filters);

  const tickets = data?.tickets ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  if (isLoading) {
    return <ProjectTicketTabSkeleton className={className} />;
  }

  return (
    <>
      <div className={className}>
        <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm transition hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700">
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                  Project Tickets
                </h2>
                <p className="text-sm text-neutral-500 dark:text-neutral-400">
                  Review all tickets linked to this project.
                </p>
              </div>

              <div className="flex w-full max-w-lg flex-col gap-3 sm:flex-row sm:items-center">
                <Input
                  placeholder="Search ticket number or title"
                  startIcon={<Search size={16} />}
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setPage(1);
                  }}
                />
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700"
                >
                  <Plus className="h-4 w-4" />
                  Create Ticket
                </button>
              </div>
            </div>

            <PillTabs
              tabs={filterTabs}
              selected={activeFilter}
              onChange={(key) => {
                setActiveFilter(key);
                setPage(1);
              }}
              className="bg-transparent p-0 dark:text-neutral-100"
              size="sm"
            />

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900">
                <p className="text-xs font-medium uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400">
                  Total Tickets
                </p>
                <p className="mt-2 text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
                  {total}
                </p>
              </div>
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900">
                <p className="text-xs font-medium uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400">
                  Current Filter
                </p>
                <p className="mt-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  {filterTabs.find((tab) => tab.key === activeFilter)?.label ?? "All"}
                </p>
              </div>
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900">
                <p className="text-xs font-medium uppercase tracking-[0.08em] text-neutral-500 dark:text-neutral-400">
                  Page
                </p>
                <p className="mt-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  {page} of {totalPages}
                </p>
              </div>
            </div>

            {tickets.length === 0 ? (
              <div className="flex h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 text-center text-neutral-500 dark:border-neutral-700 dark:bg-neutral-900/70 dark:text-neutral-400">
                <LifeBuoy className="mb-3 h-10 w-10 opacity-40" />
                <p className="text-sm font-medium">No tickets found for this project</p>
                <p className="mt-1 text-xs">Tickets linked to this project will appear here.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {tickets.map((ticket) => (
                  <button
                    key={ticket.id}
                    type="button"
                    onClick={() => setSelectedTicketId(ticket.id)}
                    className="w-full rounded-2xl border border-neutral-200 bg-neutral-50/80 p-5 text-left transition-all hover:border-brand-200 hover:bg-brand-50/60 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-brand-500/40 dark:hover:bg-neutral-800/80"
                  >
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="truncate text-base font-semibold text-neutral-900 dark:text-neutral-100">
                              {ticket.title}
                            </h3>
                            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_BADGE[ticket.status]}`}>
                              {STATUS_LABEL[ticket.status]}
                            </span>
                            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${PRIORITY_BADGE[ticket.priority]}`}>
                              {ticket.priority.charAt(0).toUpperCase() + ticket.priority.slice(1)}
                            </span>
                          </div>
                          <p className="mt-2 font-mono text-xs text-neutral-500 dark:text-neutral-400">
                            #{ticket.ticket_number}
                          </p>
                          <p className="mt-3 line-clamp-2 text-sm text-neutral-600 dark:text-neutral-300">
                            {ticket.description || "No description provided."}
                          </p>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-3">
                        <InfoTile
                          label="Department"
                          value={DEPARTMENT_LABEL[ticket.department] ?? ticket.department}
                          icon={<LifeBuoy className="h-3.5 w-3.5" />}
                        />
                        <InfoTile
                          label="Assigned To"
                          value={ticket.assignee_name || "Unassigned"}
                          icon={<UserRound className="h-3.5 w-3.5" />}
                        />
                        <InfoTile
                          label="Due Date"
                          value={formatDate(ticket.due_date)}
                          icon={<CalendarDays className="h-3.5 w-3.5" />}
                        />
                      </div>
                    </div>
                  </button>
                ))}

                <div className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900">
                  <p className="text-sm text-neutral-500 dark:text-neutral-400">
                    Showing page {page} of {totalPages}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                      disabled={page <= 1}
                      className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Prev
                    </button>
                    <button
                      type="button"
                      onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                      disabled={page >= totalPages}
                      className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {selectedTicketId && (
        <TicketDetailModal
          ticketId={selectedTicketId}
          onClose={() => setSelectedTicketId(null)}
        />
      )}

      <TicketFormPanel
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        initialValues={{ project_id: projectId, project_name: projectName }}
      />
    </>
  );
};

export default ProjectTicketTab;
