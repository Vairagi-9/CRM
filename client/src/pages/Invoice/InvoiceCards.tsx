/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo } from "react";
import CommonCardList from "@/components/core/table/CommonCardList";
import type { CommonColumnConfig } from "@/components/core/table/CommonTable";
import type { InvoiceRecord } from "@/services/operations/invoice/api";

function invoiceColumnsForCards(columns: CommonColumnConfig[]) {
  const byField = new Map(columns.map((col) => [col.field, col]));
  const preferredOrder = [
    "project_name",
    "pi_number",
    "company_name",
    "customer_name",
    "status",
    "pi_date",
    "po_number",
    "total_amount",
    "advance_percent",
    "paid_amount",
    "due_amount",
    "created_by_name",
    "actions",
  ];

  const ordered = preferredOrder
    .map((field) => byField.get(field))
    .filter(Boolean) as CommonColumnConfig[];

  const remaining = columns.filter((col) => !preferredOrder.includes(col.field));
  return [...ordered, ...remaining];
}

export default function InvoiceCards({
  invoices,
  loading,
  columns,
  page,
  pageSize,
  total,
  totalPages,
  onPageChange,
}: {
  invoices: InvoiceRecord[];
  loading: boolean;
  columns: CommonColumnConfig[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number, pageSize: number) => void;
}) {
  const visibleColumns = useMemo(
    () => invoiceColumnsForCards(columns.filter((col) => col.visible)),
    [columns],
  );

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto rounded-2xl p-3 shadow-none">
      <CommonCardList
        data={invoices}
        loading={loading}
        columns={visibleColumns as any}
        getRowId={(row) => row.id}
        entityLabel="Invoice"
        entityKey="invoices"
        page={page}
        pageSize={pageSize}
        total={total}
        totalPages={totalPages}
        onPageChange={onPageChange}
      />
    </div>
  );
}

