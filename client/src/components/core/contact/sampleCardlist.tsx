/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import Spinner from "../../common/Spinner";
import { Link } from "react-router-dom";
import CommonPagination from "../table/CommonPagination";

export interface CommonCardListProps {
  data: any[];
  columns: { field: string; headerName: string; cellRenderer?: (params: any) => React.ReactNode }[];
  loading?: boolean;
  getRowId: (row: any) => string;
  onRowClick?: (row: any) => void;
  entityLabel?: string;
  page?: number;
  pageSize?: number;
  total?: number;
  totalPages?: number;
  onPageChange?: (page: number, pageSize: number) => void;
  entityKey?: string; // Entity key for constructing detail page path
}

function getDisplayValue(val: any): string {
  if (val == null) return "-";
  if (typeof val === "object") {
    if ("value" in val) return String(val.value);
    if ("name" in val) return String(val.name);
    if ("id" in val) return String(val.id);
    return JSON.stringify(val);
  }
  return String(val);
}

const CommonCardList: React.FC<CommonCardListProps> = ({
  data,
  columns,
  loading = false,
  getRowId,
  entityLabel = "Item",
  page = 1,
  pageSize = 20,
  total,
  totalPages,
  onPageChange,
  entityKey,
  onRowClick,
}) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Spinner />
      </div>
    );
  }
  if (!data || data.length === 0) {
    return (
      <div className="text-center text-neutral-500 py-12">
        No {entityLabel}s found.
      </div>
    );
  }
  // Pagination logic
  // const startIdx = (page - 1) * pageSize;
  // const endIdx = startIdx + pageSize;
  // const pagedData = data.slice(startIdx, endIdx);
  // const totalPages = total ? Math.ceil(total / pageSize) : Math.ceil(data.length / pageSize);

  // Separate actions column from regular columns
  const actionsColumn = columns.find(
    (col) => col.field === "id" && col.headerName === "Actions"
  );
  const regularColumns = columns.filter(
    (col) => !(col.field === "id" && col.headerName === "Actions")
  );

  const headerCol = regularColumns[0];
  const badgeColumn = regularColumns.find((col, index) => {
    if (index === 0) return false;
    const key = `${col.field} ${col.headerName}`.toLowerCase();
    return key.includes("status") || key.includes("type");
  });
  const otherCols = regularColumns.slice(1).filter((col) => col !== badgeColumn);

  return (
    <>
      <div className="grid grid-cols-1 gap-3 p-2 md:grid-cols-2 sm:p-4">
        {data.map((row) => (
          <div
            key={getRowId(row)}
            className={`group flex h-full min-h-[220px] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm transition-all duration-200 dark:border-neutral-dark-300 dark:bg-neutral-dark-100 ${
              onRowClick
                ? "cursor-pointer hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md dark:hover:border-brand-700/50"
                : ""
            }`}
            onClick={() => onRowClick?.(row)}
            role={onRowClick ? "button" : undefined}
            tabIndex={onRowClick ? 0 : undefined}
            onKeyDown={(event) => {
              if (!onRowClick) return;
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onRowClick(row);
              }
            }}
          >
            <div className="h-0.5 w-full bg-gradient-to-r from-brand-500 via-brand-400 to-brand-300 dark:from-brand-600 dark:via-brand-500 dark:to-brand-400" />

            {headerCol ? (
              <div className="border-b border-neutral-100 px-4 py-3 dark:border-neutral-dark-300">
                <div className="flex min-h-[52px] items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 pr-1">
                    <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-neutral-400 dark:text-neutral-dark-500">
                      {headerCol.headerName}
                    </p>
                    {entityKey && row.id ? (
                      <Link
                        to={`/${entityKey}/${row.id}`}
                        className="block line-clamp-2 text-[15px] leading-5 text-brand-600 transition-colors hover:underline dark:text-brand-400"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {getDisplayValue(row[headerCol.field])}
                      </Link>
                    ) : (
                      <span className="block line-clamp-2 text-[15px] font-semibold leading-5 text-neutral-900 dark:text-neutral-dark-950">
                        {getDisplayValue(row[headerCol.field])}
                      </span>
                    )}
                    {badgeColumn ? (
                      <div
                        className="mt-2 flex min-h-[24px] items-center"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {badgeColumn.cellRenderer
                          ? badgeColumn.cellRenderer({
                              value: row[badgeColumn.field],
                              data: row,
                            })
                          : (
                            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-600 dark:bg-brand-900/20 dark:text-brand-400">
                              {getDisplayValue(row[badgeColumn.field])}
                            </span>
                          )}
                      </div>
                    ) : null}
                  </div>
                  <div className="flex min-h-[32px] shrink-0 items-start gap-2">
                    {actionsColumn && actionsColumn.cellRenderer ? (
                      <div className="flex min-h-[24px] shrink-0 items-center gap-1 rounded-lg border border-neutral-100 bg-neutral-50 px-1.5 py-1 dark:border-neutral-dark-300 dark:bg-neutral-dark-200">
                        {actionsColumn.cellRenderer({ value: row.id, data: row })}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}

            <div className="flex-1 p-3.5">
              {otherCols.length > 0 ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {otherCols.map((col) => (
                    <div
                      key={col.field}
                      className="min-w-0 rounded-lg border border-neutral-100 bg-neutral-50 px-2.5 py-2 dark:border-neutral-dark-300 dark:bg-neutral-dark-200/80"
                    >
                      <span className="block truncate text-[10px] font-semibold uppercase tracking-[0.06em] text-neutral-400 dark:text-neutral-dark-500">
                        {col.headerName}
                      </span>
                      <div className="mt-0.5 min-w-0 text-[13px] text-neutral-800 dark:text-neutral-dark-950">
                        <div className="line-clamp-2 break-words font-medium leading-4.5">
                          {col.cellRenderer
                            ? col.cellRenderer({ value: row[col.field], data: row })
                            : getDisplayValue(row[col.field])}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-neutral-200 bg-neutral-50 px-4 py-5 text-center text-sm text-neutral-400 dark:border-neutral-dark-300 dark:bg-neutral-dark-200 dark:text-neutral-dark-500">
                  No additional details
                </div>
              )}
            </div>

            {onRowClick ? (
              <div className="flex items-center justify-end border-t border-neutral-100 bg-neutral-50 px-4 py-2 dark:border-neutral-dark-300 dark:bg-neutral-dark-200/80">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-brand-50 text-brand-500 transition-all duration-200 group-hover:translate-x-0.5 group-hover:bg-brand-100 dark:bg-brand-900/20 dark:text-brand-400 dark:group-hover:bg-brand-900/30">
                  <svg
                    className="h-3.5 w-3.5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </span>
              </div>
            ) : null}
          </div>
        ))}
      </div>
      {/* Custom Responsive Pagination Info */}
      {/* {total && (
        <div className="ag-pagination-wrapper p-3 bg-white dark:bg-neutral-800 border-t border-neutral-200 dark:border-neutral-700">
          <div className="ag-pagination-info">
            <span className="ag-pagination-text">
              Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, total)} of {total} records
            </span>
            <span className="hidden sm:inline ag-pagination-text">•</span>
            <span className="ag-pagination-text">Page {page} of {totalPages}</span>
          </div>
          <div className="ag-pagination-text text-xs">
            <span>Page size: {pageSize}</span>
          </div>
        </div>
      )} */}

      {/* Pagination */}
      {onPageChange != null && (
        <CommonPagination
          page={page}
          pageSize={pageSize}
          total={total}
          totalPages={totalPages ?? 1}
          onPageChange={onPageChange}
        />
      )}
    </>
  );
};

export default CommonCardList;
