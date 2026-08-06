/* eslint-disable @typescript-eslint/no-explicit-any */
import  { useMemo } from "react";
import CommonCardList from "@/components/core/table/CommonCardList";
import type { CommonColumnConfig } from "@/components/core/table/CommonTable";

function userColumnsForCards(columns: CommonColumnConfig[]) {
  const byField = new Map(columns.map((col) => [col.field, col]));
  const preferredOrder = [
    "fullName",
    "email",
    "roleName",
    "department",
    "designation",
    "manager",
    "phone",
    "location",
    "createdAt",
    "status",
    "emailSent",
    "actions",
  ];

  const ordered = preferredOrder
    .map((field) => byField.get(field))
    .filter(Boolean) as CommonColumnConfig[];

  const remaining = columns.filter((col) => !preferredOrder.includes(col.field));
  return [...ordered, ...remaining];
}

export default function UserCards({
  users,
  loading,
  columns,
  page,
  pageSize,
  total,
  totalPages,
  onPageChange,
  gridContext,
}: {
  users: any[];
  loading: boolean;
  columns: CommonColumnConfig[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number, pageSize: number) => void;
  gridContext?: Record<string, unknown>;
}) {
  const visibleColumns = useMemo(
    () => userColumnsForCards(columns.filter((col) => col.visible)),
    [columns],
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <CommonCardList
        data={users}
        loading={loading}
        columns={visibleColumns as any}
        getRowId={(row) => row.id}
        entityLabel="User"
        entityKey="user"
        page={page}
        pageSize={pageSize}
        total={total}
        totalPages={totalPages}
        onPageChange={onPageChange}
        gridContext={gridContext}
      />
    </div>
  );
}

