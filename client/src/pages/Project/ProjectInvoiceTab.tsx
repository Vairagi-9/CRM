import { useMemo, useRef, useState } from "react";
import { Plus, Receipt } from "lucide-react";
import { useNavigate } from "react-router-dom";
import CommonTable, {
  type CommonColumnConfig,
} from "@/components/core/table/CommonTable";
import CommonToolbar from "@/components/core/table/CommonToolbar";
import PillTabs from "@/components/common/PillTabs";
import InvoiceSkeleton from "@/pages/Invoice/InvoiceSkeleton";
import AddInvoice from "@/pages/Invoice/AddInvoice";
import {
  useListProjectInvoicesQuery,
  type InvoiceRecord,
  type InvoiceListFilters,
} from "@/services/operations/invoice/api";

interface Props {
  projectId: string;
  projectName?: string;
  className?: string;
}

const filterTabs = [
  { key: "all", label: "All" },
  { key: "generated", label: "Draft" },
  { key: "partially_paid", label: "Unpaid" },
  { key: "paid", label: "Paid" },
];

const statusClasses: Record<string, string> = {
  paid: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:ring-emerald-800",
  partially_paid: "bg-orange-50 text-orange-700 ring-1 ring-orange-200 dark:bg-orange-950/30 dark:text-orange-300 dark:ring-orange-800",
  generated: "bg-slate-100 text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900/60 dark:text-slate-300 dark:ring-slate-700",
};

const ProjectInvoiceTab = ({
  projectId,
  className = "col-span-12 lg:col-span-6 scrollbar-hide",
}: Props) => {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState(filterTabs[0].key);
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddInvoice, setShowAddInvoice] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const queryParams = useMemo<InvoiceListFilters>(
    () => ({
      project_id: projectId,
      ...(activeFilter !== "all" && {
        status: activeFilter as InvoiceListFilters["status"],
      }),
      ...(searchTerm.trim() && { search: searchTerm.trim() }),
      page,
      limit: pageSize,
    }),
    [activeFilter, page, pageSize, projectId, searchTerm],
  );

  const { data, isFetching } = useListProjectInvoicesQuery(queryParams);
  const hasLoadedOnce = useRef(false);
  if (data) hasLoadedOnce.current = true;

  const invoices = data?.invoices ?? data?.data ?? [];
  const total = data?.total ?? data?.meta?.pagination?.total ?? invoices.length;
  const totalPages = Math.max(1, data?.totalPages ?? data?.meta?.pagination?.totalPages ?? Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);

  const columnsDef = useMemo<CommonColumnConfig[]>(
    () => [
      {
        field: "pi_number",
        headerName: "Invoice Number",
        visible: true,
        minWidth: 200,
        pinned: "left",
      },
      {
        field: "pi_date",
        headerName: "Date",
        visible: true,
        minWidth: 140,
      },
      {
        field: "po_number",
        headerName: "PO Number",
        visible: true,
        minWidth: 140,
        disableRowClick: true,
        cellRenderer: ({ value, data: row }: { value?: string; data?: InvoiceRecord }) => (
          row?.order_id ? (
            <button
              type="button"
              data-no-row-click="true"
              className="text-brand-600 hover:underline dark:text-brand-400"
              title={value ? `Open order ${value}` : "Open order"}
              onClick={(event) => {
                event.stopPropagation();
                navigate(`/order/${row.order_id}`);
              }}
            >
              {value ?? "—"}
            </button>
          ) : (
            <span>{value ?? "—"}</span>
          )
        ),
      },
      {
        field: "customer_name",
        headerName: "Customer",
        visible: true,
        minWidth: 200,
      },
      {
        field: "total_amount",
        headerName: "Amount",
        visible: true,
        minWidth: 140,
        cellRenderer: ({ value }: { value?: number }) => (
          <span>{value != null ? `₹ ${Number(value).toLocaleString("en-IN")}` : "—"}</span>
        ),
      },
      {
        field: "advance_amount",
        headerName: "Advance",
        visible: true,
        minWidth: 140,
        cellRenderer: ({ value }: { value?: number }) => (
          <span>{value != null ? `₹ ${Number(value).toLocaleString("en-IN")}` : "—"}</span>
        ),
      },
      {
        field: "status",
        headerName: "Status",
        visible: true,
        minWidth: 120,
        cellRenderer: ({ value }: { value?: string }) => {
          const key = (value ?? "").toLowerCase();
          return (
            <div className="flex h-full items-center">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusClasses[key] ?? "bg-neutral-100 text-neutral-600 ring-1 ring-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:ring-neutral-700"}`}
              >
                {value ?? "—"}
              </span>
            </div>
          );
        },
      },
    ],
    [navigate],
  );

  const [columns, setColumns] = useState<CommonColumnConfig[]>(() =>
    columnsDef.map((column) => ({ ...column })),
  );

  const handlePageChange = (nextPage: number, nextPageSize: number) => {
    setPage(nextPage);
    if (nextPageSize !== pageSize) {
      setPageSize(nextPageSize);
    }
  };

  if (!hasLoadedOnce.current && isFetching) {
    return (
      <div className={className}>
        <InvoiceSkeleton />
      </div>
    );
  }

  return (
    <>
    <div className={`${className} flex h-full min-h-0 flex-col`}>
      <div className="flex min-h-0 flex-1 flex-col rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm transition hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700">
        <div className="flex min-h-0 flex-1 flex-col gap-6">
          <div className="flex flex-col gap-3">
            <div>
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                Project Invoices
              </h2>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                Review all invoices linked to this project.
              </p>
            </div>
            <CommonToolbar
              search={searchTerm}
              onSearchChange={(v) => { setSearchTerm(v); setPage(1); }}
              placeholder="Search invoice number or customer"
              actions={[
                {
                  key: "add",
                  label: "Create Invoice",
                  icon: <Plus size={16} />,
                  variant: "primary",
                  onClick: () => setShowAddInvoice(true),
                },
              ]}
            />
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-4">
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
                  Total Invoices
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
                  {safePage} of {totalPages}
                </p>
              </div>
            </div>

            {invoices.length === 0 ? (
              <div className="flex h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 text-center text-neutral-500 dark:border-neutral-700 dark:bg-neutral-900/70 dark:text-neutral-400">
                <Receipt className="mb-3 h-10 w-10 opacity-40" />
                <p className="text-sm font-medium">No invoices found for this project</p>
                <p className="mt-1 text-xs">Invoices will appear here once they are created for this project.</p>
              </div>
            ) : (
              <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
              <CommonTable
                entityKey="project-invoices"
                columns={columns}
                defaultColumns={columnsDef}
                data={invoices}
                columnSelectorTitle="Invoice columns"
                loading={isFetching}
                onColumnsChange={setColumns}
                onResetColumns={() => setColumns(columnsDef.map((column) => ({ ...column })))}
                page={safePage}
                pageSize={pageSize}
                total={total}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                rowIdField="id"
                onRowClick={(row: { id?: string | number }) => {
                  if (row?.id) {
                    navigate(`/invoices/${row.id}/pdf`);
                  }
                }}
                className="!bg-transparent !border-0 !shadow-none dark:!bg-transparent cursor-pointer [&_.ag-root-wrapper]:!border-neutral-200 dark:[&_.ag-root-wrapper]:!border-neutral-800"
              />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
      {/* Right-side drawer */}
      <div
        className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${showAddInvoice ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        onClick={() => setShowAddInvoice(false)}
      />
      <div
        className={`fixed top-0 right-0 z-50 h-full w-full max-w-[55rem] bg-white dark:bg-neutral-900 shadow-2xl flex flex-col border-l border-neutral-200 dark:border-neutral-700 transition-transform duration-300 ease-in-out ${showAddInvoice ? "translate-x-0" : "translate-x-full"}`}
      >
        {showAddInvoice && (
          <AddInvoice onClose={() => setShowAddInvoice(false)} projectId={projectId} />
        )}
      </div>
    </>
  );
};

export default ProjectInvoiceTab;
