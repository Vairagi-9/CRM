import { useEffect, useMemo, useState } from "react";
import { Plus, Search, LayoutGrid, List, Trash2, Columns2, MoreVertical, FilterIcon } from "lucide-react";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import ModuleViewToggle, { type ModuleViewToggleOption } from "@/components/common/ModuleViewToggle";
import CommonFilterPanel, { type FilterFieldConfig, type FilterValues, TODAY_INPUT_DATE } from "@/components/core/table/CommonFilterPanel";

// ── Props ─────────────────────────────────────────────────────────────────────
interface FilterOption {
  value: string;
  label: string;
}

interface TicketHeaderProps {
  search:          string;
  onSearchChange:  (v: string) => void;
  filters:         FilterValues;
  onFiltersChange: (f: FilterValues) => void;
  onApplyFilters:  () => void;
  onClearFilters:  () => void;
  onNewTicket:     () => void;
  onOpenColumns?:  () => void;
  view:            "board" | "list";
  viewTabs:        ModuleViewToggleOption<"list" | "board">[];
  onViewChange:    (v: "board" | "list") => void;
  selectedCount:   number;
  onBulkDelete:    () => void;
  isBulkDeleting?: boolean;
  canCreateTicket?: boolean;
  canDeleteTicket?: boolean;
  canFilterProjects?: boolean;
  canFilterUsers?: boolean;
  projectOptions?: FilterOption[];
  assigneeOptions?: FilterOption[];
  createdByOptions?: FilterOption[];
  updatedByOptions?: FilterOption[];
  showOwnerScopedFilters?: boolean;
}

// ── TicketHeader ──────────────────────────────────────────────────────────────

const TicketHeader = ({
  search,
  onSearchChange,
  filters,
  onFiltersChange,
  onApplyFilters,
  onClearFilters,
  onNewTicket,
  onOpenColumns,
  view,
  viewTabs,
  onViewChange,
  selectedCount,
  onBulkDelete,
  isBulkDeleting = false,
  canCreateTicket = true,
  canDeleteTicket = true,
  canFilterProjects = true,
  canFilterUsers = true,
  projectOptions = [],
  assigneeOptions = [],
  createdByOptions = [],
  updatedByOptions = [],
  showOwnerScopedFilters = false,
}: TicketHeaderProps) => {
  const [filterOpen, setFilterOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const close = () => setMobileMenuOpen(false);
    if (!mobileMenuOpen) return;
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [mobileMenuOpen]);

  const activeFilterCount = Object.values(filters).filter(Boolean).length;
  const filterFields = useMemo<FilterFieldConfig[]>(
    () => {
      const fields: FilterFieldConfig[] = [
        {
          key: "start_date",
          label: "Start Date",
          type: "date",
          max: () => TODAY_INPUT_DATE,
        },
        {
          key: "end_date",
          label: "End Date",
          type: "date",
          min: (currentFilters) => currentFilters.start_date || undefined,
        },
        {
          key: "created_by",
          label: "Created By",
          asyncLoadOptions: async (input: string) => {
            const opts = [{ value: "", label: "All Creators" }, ...createdByOptions];
            return opts.filter(o => o.label.toLowerCase().includes(input.toLowerCase()));
          },
        },
        {
          key: "updated_at",
          label: "Updated At",
          type: "date",
          max: () => TODAY_INPUT_DATE,
        },
        {
          key: "updated_by",
          label: "Updated By",
          asyncLoadOptions: async (input: string) => {
            const opts = [{ value: "", label: "Select Users" }, ...updatedByOptions];
            return opts.filter(o => o.label.toLowerCase().includes(input.toLowerCase()));
          },
        },
        {
          key: "status",
          label: "Status",
          asyncLoadOptions: async (input: string) => {
            const opts = [
              { value: "", label: "Select Status" },
              { value: "open", label: "Open" },
              { value: "in_progress", label: "In Progress" },
              { value: "on_hold", label: "On Hold" },
              { value: "resolved", label: "Resolved" },
              { value: "closed", label: "Closed" },
            ];
            return opts.filter(o => o.label.toLowerCase().includes(input.toLowerCase()));
          },
        },
        {
          key: "priority",
          label: "Priority",
          asyncLoadOptions: async (input: string) => {
            const opts = [
              { value: "", label: "Select" },
              { value: "low", label: "Low" },
              { value: "medium", label: "Medium" },
              { value: "high", label: "High" },
              { value: "urgent", label: "Urgent" },
            ];
            return opts.filter(o => o.label.toLowerCase().includes(input.toLowerCase()));
          },
        },
        {
          key: "department",
          label: "Department",
          asyncLoadOptions: async (input: string) => {
            const opts = [
              { value: "", label: "Select Departments" },
              { value: "sales", label: "Sales" },
              { value: "installation", label: "Installation" },
              { value: "technical", label: "Technical" },
              { value: "after_sales_support", label: "After Sales Support" },
              { value: "account_finance", label: "Account Finance" },
              { value: "management", label: "Management" },
              { value: "other", label: "Other" },
            ];
            return opts.filter(o => o.label.toLowerCase().includes(input.toLowerCase()));
          },
        },
        {
          key: "overdue",
          label: "Overdue",
          asyncLoadOptions: async (input: string) => {
            const opts = [
              { value: "", label: "Select" },
              { value: "true", label: "Only Overdue" },
              { value: "false", label: "Not Overdue" },
            ];
            return opts.filter(o => o.label.toLowerCase().includes(input.toLowerCase()));
          },
        },
        {
          key: "project_name",
          label: "Project",
          asyncLoadOptions: async (input: string) => {
            const opts = [{ value: "", label: "Select Projects" }, ...projectOptions];
            return opts.filter(o => o.label.toLowerCase().includes(input.toLowerCase()));
          },
        },
        {
          key: "assigned_to",
          label: "Assignee",
          asyncLoadOptions: async (input: string) => {
            const opts = [{ value: "", label: "Select Assignees" }, ...assigneeOptions];
            return opts.filter(o => o.label.toLowerCase().includes(input.toLowerCase()));
          },
        },
      ];

      return fields.filter((field) => {
      if (!canFilterUsers && ["created_by", "updated_by", "assigned_to"].includes(field.key)) {
        return false;
      }

      if (!canFilterProjects && field.key === "project_name") {
        return false;
      }

      return true;
      });
    },
    [assigneeOptions, canFilterProjects, canFilterUsers, createdByOptions, projectOptions, updatedByOptions],
  );
  const visibleFilterFields = useMemo(
    () =>
      filterFields.filter((field) =>
        showOwnerScopedFilters
          ? true
          : !["created_by", "updated_by", "assigned_to"].includes(field.key),
      ),
    [filterFields, showOwnerScopedFilters],
  );

  return (
    <>
      <div className="w-full">
        <div className="hidden gap-4 py-1 md:flex md:items-center md:justify-between">
          <div className="min-w-0 flex-1 max-w-md">
            <Input
              placeholder="Search tickets…"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              startIcon={<Search className="w-4 h-4" />}
              className="h-10 rounded-xl"
            />
          </div>
          <div className="flex items-center gap-2">
                  {canCreateTicket ? (
              <Button
                variant="primary"
                size="sm"
                onClick={onNewTicket}  >
                <Plus className="w-4 h-4" />
                <span className="hidden lg:inline">New Ticket</span>
              </Button>
            ) : null}
        
            <Button
              variant="outline"
              onClick={() => setFilterOpen(true)}
            >
              <FilterIcon className="w-4 h-4" />
              <span className="hidden lg:inline">Filters</span>
              {activeFilterCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center bg-brand-500 text-white">
                  {activeFilterCount}
                </span>
              )}
            </Button>
            {view === "list" && onOpenColumns ? (
              <Button
                variant="outline"
                onClick={onOpenColumns}
              >
                <Columns2 className="w-4 h-4" />
                <span className="hidden lg:inline">Columns</span>
              </Button>
            ) : null}
            <div dir="ltr">
              <ModuleViewToggle
                options={viewTabs}
                value={view}
                onChange={onViewChange}
              />
            </div>
          {canDeleteTicket ? (
              <Button
                variant="danger"
                onClick={onBulkDelete}
                loading={isBulkDeleting}
                disabled={selectedCount === 0}
              >
                <Trash2 className="w-4 h-4" />
                <span className="hidden lg:inline">
                  Delete{selectedCount > 0 ? ` (${selectedCount})` : ""}
                </span>
              </Button>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-2.5 py-1 md:hidden">
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <Input
                placeholder="Search tickets…"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                startIcon={<Search className="w-4 h-4" />}
                className="h-10 rounded-xl"
              />
            </div>
            <button
              type="button"
              className="card inline-flex h-10 w-10 items-center justify-center rounded-xl p-0"
              aria-haspopup="menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              title="More options"
            >
              <MoreVertical className="h-5 w-5 text-neutral-700 dark:text-neutral-dark-900" />
            </button>
          </div>
          {mobileMenuOpen ? (
            <div
              className="relative"
              role="menu"
              aria-label="Ticket actions"
            >
              <div
                className="absolute right-0 top-1 z-50 w-[min(92vw,260px)] rounded-2xl border border-neutral-200 bg-white p-2 shadow-xl dark:border-neutral-dark-300 dark:bg-neutral-dark-100"
                dir="ltr"
              >
                <button
                  type="button"
                  role="menuitem"
                  className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold ${
                    view === "list"
                      ? "bg-brand-600 text-white"
                      : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                  }`}
                  onClick={() => {
                    onViewChange("list");
                    setMobileMenuOpen(false);
                  }}
                >
                  <List className="h-4 w-4" />
                  <span>List</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold ${
                    view === "board"
                      ? "bg-brand-600 text-white"
                      : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                  }`}
                  onClick={() => {
                    onViewChange("board");
                    setMobileMenuOpen(false);
                  }}
                >
                  <LayoutGrid className="h-4 w-4" />
                  <span>Board</span>
                </button>

                <div className="my-2 border-t border-neutral-200 dark:border-neutral-dark-300" />

                {canCreateTicket ? (
                  <button
                    type="button"
                    role="menuitem"
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                    onClick={() => {
                      onNewTicket();
                      setMobileMenuOpen(false);
                    }}
                  >
                    <Plus className="h-4 w-4" />
                    <span>New Ticket</span>
                  </button>
                ) : null}

                <button
                  type="button"
                  role="menuitem"
                  className="relative flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                  onClick={() => {
                    setFilterOpen(true);
                    setMobileMenuOpen(false);
                  }}
                >
                  <FilterIcon className="h-4 w-4" />
                  <span>Filters</span>
                  {activeFilterCount > 0 ? (
                    <span className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-2 text-[11px] font-bold text-white">
                      {activeFilterCount}
                    </span>
                  ) : null}
                </button>

                {view === "list" && onOpenColumns ? (
                  <button
                    type="button"
                    role="menuitem"
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-neutral-700 hover:bg-neutral-100 dark:text-neutral-dark-900 dark:hover:bg-neutral-dark-200"
                    onClick={() => {
                      onOpenColumns();
                      setMobileMenuOpen(false);
                    }}
                  >
                    <Columns2 className="h-4 w-4" />
                    <span>Columns</span>
                  </button>
                ) : null}

                {canDeleteTicket ? (
                  <button
                    type="button"
                    role="menuitem"
                    className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold ${
                      selectedCount === 0
                        ? "text-neutral-300 dark:text-neutral-dark-400 cursor-not-allowed"
                        : "text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"
                    }`}
                    onClick={() => {
                      if (selectedCount === 0) return;
                      onBulkDelete();
                      setMobileMenuOpen(false);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Delete{selectedCount > 0 ? ` (${selectedCount})` : ""}</span>
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Filter Panel */}
      <CommonFilterPanel
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        filterFields={visibleFilterFields}
        filters={filters}
        onFiltersChange={onFiltersChange}
        onApplyFilters={() => { onApplyFilters(); setFilterOpen(false); }}
        onClearFilters={onClearFilters}
        title="Ticket Filters"
        entityKey="ticket"
      />
    </>
  );
};

export default TicketHeader;
