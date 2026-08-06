

/* eslint-disable @typescript-eslint/no-explicit-any */

import React, { useState } from "react";
import { Link } from "react-router-dom";

import Spinner from "../../common/Spinner";
import CommonPagination from "./CommonPagination";

export interface CommonCardListProps {
  data: any[];
  columns: {
    field: string;
    headerName: string;
    cellRenderer?: (params: any) => React.ReactNode;
  }[];
  loading?: boolean;
  getRowId: (row: any) => string;
  onRowClick?: (row: any) => void;
  entityLabel?: string;
  page?: number;
  pageSize?: number;
  total?: number;
  totalPages?: number;
  onPageChange?: (page: number, pageSize: number) => void;
  entityKey?: string;
  gridContext?: Record<string, unknown>;
}

function getDisplayValue(val: any): string {
  if (val == null) return "—";
  if (typeof val === "object") {
    if ("value" in val) return String(val.value);
    if ("name" in val) return String(val.name);
    if ("id" in val) return String(val.id);
    return JSON.stringify(val);
  }
  return String(val);
}
function getInitials(val: string): string {
  return val
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}
const AVATAR_PALETTES = [
  { bg: "bg-neutral-200 dark:bg-neutral-dark-200", text: "text-neutral-700 dark:text-neutral-dark-700" },
  { bg: "bg-neutral-300 dark:bg-neutral-dark-300", text: "text-neutral-800 dark:text-neutral-dark-800" },
  { bg: "bg-neutral-100 dark:bg-neutral-dark-100", text: "text-neutral-600 dark:text-neutral-dark-600" },
  { bg: "bg-neutral-200 dark:bg-neutral-dark-200", text: "text-neutral-900 dark:text-neutral-dark-900" },
];
function getAvatarPalette(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = id.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
}

const FieldValue: React.FC<{ value: string }> = ({ value }) => {
  const isLong = value.length > 36;
  const [expanded, setExpanded] = useState(false);

  return (
    <span className="text-xs font-medium text-neutral-800 dark:text-neutral-dark-800 break-words leading-snug">
      {isLong && !expanded ? `${value.slice(0, 36)}…` : value}
      {isLong && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setExpanded((p) => !p);
          }}
          className="ml-1 text-[11px] text-neutral-500 dark:text-neutral-dark-500 hover:text-neutral-700 dark:hover:text-neutral-dark-700 font-semibold transition-colors"
        >
          {expanded ? "less" : "more"}
        </button>
      )}
    </span>
  );
};
const CommonCardList: React.FC<CommonCardListProps> = ({
  data,
  columns,
  loading = false,
  getRowId,
  onRowClick,
  entityLabel = "Item",
  page = 1,
  pageSize = 20,
  total,
  totalPages,
  onPageChange,
  entityKey,
  gridContext,
}) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Spinner />
      </div>
    );
  }
  if (!data || data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-14 gap-2">
        <div className="w-10 h-10 rounded-full bg-neutral-100 dark:bg-neutral-dark-100 flex items-center justify-center">
          <svg className="w-5 h-5 text-neutral-400 dark:text-neutral-dark-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
            />
          </svg>
        </div>
        <p className="text-sm text-neutral-500 dark:text-neutral-dark-500">No {entityLabel}s found</p>
      </div>
    );
  }

  // Card view should treat any "Actions" column specially (tables often use `field: "actions"`).
  const actionsColumn = columns.find((col) => col.headerName === "Actions");
  const regularColumns = columns.filter((col) => col.headerName !== "Actions");

  const headerCol = regularColumns[0];
  const otherCols = regularColumns.slice(1);

  return (
    <div className="flex flex-col min-h-0 px-2 pt-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pb-2">
        {data.map((row) => {
          const rowId = getRowId(row);
          const palette = getAvatarPalette(rowId);
          const headerValue = headerCol ? getDisplayValue(row[headerCol.field]) : "";
          const initials = getInitials(headerValue);
          const headerRenderer =
            headerCol?.cellRenderer != null
              ? headerCol.cellRenderer({
                value: row[headerCol.field],
                data: row,
                context: gridContext,
              })
              : null;

          return (
            <div
              key={rowId}
              onClick={() => onRowClick?.(row)}
              className={[
                "group flex flex-col",
                "bg-white dark:bg-neutral-900",
                "border border-neutral-200 dark:border-neutral-800",
                "rounded-xl overflow-hidden",
                "transition-all duration-150",
                onRowClick
                  ? "cursor-pointer hover:border-neutral-400 dark:hover:border-neutral-800 hover:bg-white dark:hover:bg-neutral-900"
                  : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <div className="flex items-center gap-2 px-3 py-2.5 border-b border-neutral-200 dark:border-neutral-dark-200">
                <div
                  className={[
                    "shrink-0 w-7 h-7 rounded-lg flex items-center justify-center",
                    "text-[11px] font-bold tracking-wide select-none",
                    palette.bg,
                    palette.text,
                  ].join(" ")}
                >
                  {initials || "#"}
                </div>

                <div className="flex-1 min-w-0">
                  {headerCol &&
                    (headerRenderer ? (
                      <div
                        className="block text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950 truncate"
                        onClick={(e) => e.stopPropagation()}
                        title={headerValue}
                      >
                        {headerRenderer}
                      </div>
                    ) : entityKey && row.id && !onRowClick ? (
                      <Link
                        to={`/${entityKey}/${row.id}`}
                        className="block text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950 truncate hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                        onClick={(e) => e.stopPropagation()}
                        title={headerValue}
                      >
                        {headerValue || "—"}
                      </Link>
                    ) : (
                      <span
                        className="block text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950 truncate"
                        title={headerValue}
                      >
                        {headerValue || "—"}
                      </span>
                    ))}
                </div>

                {actionsColumn?.cellRenderer && (
                  <div className="shrink-0 flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    {actionsColumn.cellRenderer({
                      value: row.id,
                      data: row,
                      context: gridContext,
                    })}
                  </div>
                )}
              </div>
              {otherCols.length > 0 && (
                <div className="px-3 py-2 grid grid-cols-2 gap-x-3 gap-y-2">
                  {otherCols.map((col) => {
                    const rawVal = row[col.field];
                    const displayVal = getDisplayValue(rawVal);
                    const isEmpty = displayVal === "—";
                    return (
                      <div key={col.field} className="flex flex-col gap-0.5 min-w-0">
                        <span className="text-[10px] uppercase tracking-widest font-semibold text-neutral-400 dark:text-neutral-dark-400 truncate">
                          {col.headerName}
                        </span>
                        {col.cellRenderer ? (
                          <div className="text-xs font-medium text-neutral-800 dark:text-neutral-dark-800">
                            {col.cellRenderer({
                              value: rawVal,
                              data: row,
                              context: gridContext,
                            })}
                          </div>
                        ) : isEmpty ? (
                          <span className="text-xs text-neutral-300 dark:text-neutral-dark-300">—</span>
                        ) : (
                          <FieldValue value={displayVal} />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {onPageChange != null && (
        <CommonPagination
          page={page}
          pageSize={pageSize}
          total={total}
          totalPages={totalPages ?? 1}
          onPageChange={onPageChange}
        />
      )}
    </div>
  );
};

export default CommonCardList;