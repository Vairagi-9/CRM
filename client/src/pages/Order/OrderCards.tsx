/* eslint-disable @typescript-eslint/no-explicit-any */
import  { useMemo } from "react";
import CommonCardList from "@/components/core/table/CommonCardList";
import type { CommonColumnConfig } from "@/components/core/table/CommonTable";
import type { Order } from "@/services/operations/order/api";

function orderColumnsForCards(columns: CommonColumnConfig[]) {
  const byField = new Map(columns.map((col) => [col.field, col]));
  const preferredOrder = [
    "project_name",
    "po_number",
    "company_name",
    "status",
    "so_code",
    "docket_number",
    "order_date",
    "expected_dispatch_date",
    "actual_dispatch_date",
    "total_order_amount",
    "items",
    "serial_numbers",
    "files",
    "created_by_name",
    "created_at",
    "actions",
  ];

  const ordered = preferredOrder
    .map((field) => byField.get(field))
    .filter(Boolean) as CommonColumnConfig[];

  const remaining = columns.filter((col) => !preferredOrder.includes(col.field));
  return [...ordered, ...remaining];
}

export default function OrderCards({
  orders,
  loading,
  columns,
  page,
  pageSize,
  total,
  totalPages,
  onPageChange,
}: {
  orders: Order[];
  loading: boolean;
  columns: CommonColumnConfig[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number, pageSize: number) => void;
}) {
  const visibleColumns = useMemo(
    () => orderColumnsForCards(columns.filter((col) => col.visible)),
    [columns],
  );

  return (
    <div>
      <CommonCardList
        data={orders}
        loading={loading}
        columns={visibleColumns as any}
        getRowId={(row) => row.id}
        entityLabel="Order"
        entityKey="order"
        page={page}
        pageSize={pageSize}
        total={total}
        totalPages={totalPages}
        onPageChange={onPageChange}
      />
    </div>
  );
}

