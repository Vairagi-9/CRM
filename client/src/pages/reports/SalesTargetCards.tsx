/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo } from "react";
import CommonCardList from "@/components/core/table/CommonCardList";
import type { CommonColumnConfig } from "@/components/core/table/CommonTable";
import type { SalesTargetSummary } from "@/services/operations/report/api";

function salesTargetColumnsForCards(columns: CommonColumnConfig[]) {
  const byField = new Map(columns.map((col) => [col.field, col]));
  const preferredOrder = [
    "report_name",
    "assigned_to_name",
    "period_type",
    "timeline",
    "target_amount",
    "achieved_amount",
    "billed_amount",
    "remaining_amount",
    "achievement_percent",
    "status",
    "assigned_by_name",
    "report_year",
    "actions",
  ];

  const ordered = preferredOrder
    .map((field) => byField.get(field))
    .filter(Boolean) as CommonColumnConfig[];

  const remaining = columns.filter((col) => !preferredOrder.includes(col.field));
  return [...ordered, ...remaining];
}

export default function SalesTargetCards({
  targets,
  loading,
  columns,
  page,
  pageSize,
  total,
  totalPages,
  onPageChange,
  onRowClick,
  entityKey,
}: {
  targets: SalesTargetSummary[];
  loading: boolean;
  columns: CommonColumnConfig[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number, pageSize: number) => void;
  onRowClick?: (target: SalesTargetSummary) => void;
  entityKey: string;
}) {
  const visibleColumns = useMemo(
    () => salesTargetColumnsForCards(columns.filter((col) => col.visible)),
    [columns],
  );

  return (
    <div className="p-1 flex min-h-0 flex-1 flex-col overflow-y-auto">
      <CommonCardList
        data={targets}
        loading={loading}
        columns={visibleColumns as any}
        getRowId={(row) => row.id}
        entityLabel="Target"
        entityKey={entityKey}
        page={page}
        pageSize={pageSize}
        total={total}
        totalPages={totalPages}
        onPageChange={onPageChange}
        onRowClick={onRowClick}
      />
    </div>
  );
}

