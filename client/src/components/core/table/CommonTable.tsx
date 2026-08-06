/* eslint-disable @typescript-eslint/no-explicit-any */
import React, {
  useMemo,
  useCallback,
  useState,
  useImperativeHandle,
  forwardRef,
} from "react";
import { AgGridReact } from "@ag-grid-community/react";
import {
  ModuleRegistry,
  type ColDef,
  type ColumnMovedEvent,
  type ColumnResizedEvent,
  type GridOptions,
} from "@ag-grid-community/core";
import { ClientSideRowModelModule } from "@ag-grid-community/client-side-row-model";
import Spinner from "../../common/Spinner";
import CommonColumnSelectorPanel, {
  type CommonColumnConfig,
} from "./CommonColumnSelectorPanel";
import CommonPagination from "./CommonPagination";
import "@ag-grid-community/styles/ag-grid.css";
import "@ag-grid-community/styles/ag-theme-alpine.css";
import "./CommonTable.css";
import { useGridTheme } from "@/store/useGridTheme";

ModuleRegistry.registerModules([ClientSideRowModelModule]);

export type { CommonColumnConfig };

export interface CommonTableProps {
  columns: CommonColumnConfig[];
  defaultColumns: CommonColumnConfig[];
  data: any[];
  columnSelectorTitle?: string;
  loading?: boolean;
  onSelectionChanged?: (selectedIds: string[]) => void;
  rowIdField?: string;
  gridOptions?: GridOptions;
  entityKey: string;
  page?: number;
  pageSize?: number;
  total?: number;
  totalPages?: number;
  onPageChange?: (page: number, pageSize: number) => void;
  toolbar?: React.ReactNode;
  onRowClick?: (row: any, event?: any) => void;
  className?: string;
  refColumnPanel?: React.Ref<{ openPanel: () => void }>;
  onColumnsChange?: (columns: CommonColumnConfig[]) => void;
  onResetColumns?: () => void;
  pinSelectionColumn?: boolean;
  /** Override the localStorage key used for column order/width persistence. */
  columnStorageKey?: string;
  // ag-Grid passthrough props
  [key: string]: any;
}

const getColumnOrderKey = (entity: string) => `${entity}TableColumnOrder`;
const getColumnWidthKey = (entity: string) => `${entity}TableColumnWidths`;
const getColumnOrderKeyOverride = (entity: string, override?: string) =>
  override ? `${override}_columnOrder` : getColumnOrderKey(entity);
const getColumnWidthKeyOverride = (entity: string, override?: string) =>
  override ? `${override}_columnWidths` : getColumnWidthKey(entity);

const CommonTable = forwardRef<any, CommonTableProps>(
  (
    {
      columns,
      defaultColumns,
      data,
      columnSelectorTitle,
      loading,
      onSelectionChanged,
      // rowIdField = "id",
      gridOptions = {},
      entityKey,
      page = 1,
      pageSize = 50,
      total,
      totalPages,
      onPageChange,
      toolbar,
      onRowClick,
      className = "",
      refColumnPanel,
      onColumnsChange,
      onResetColumns,
      pinSelectionColumn = true,
      columnStorageKey,
      ...agGridProps
    },
    ref,
  ) => {
    const [showColumnsPanel, setShowColumnsPanel] = useState(false);
    const { gridTheme } = useGridTheme();
    const agGridRef = React.useRef<AgGridReact>(null);

    // Expose openPanel for column selector and clearSelection
    useImperativeHandle(
      ref,
      () => ({
        openPanel: () => setShowColumnsPanel(true),
        clearSelection: () => agGridRef.current?.api?.deselectAll(),
      }),
      [],
    );

    useImperativeHandle(
      refColumnPanel,
      () => ({
        openPanel: () => setShowColumnsPanel(true),
      }),
      [],
    );

    // ag-Grid columnDefs
    const columnDefs = useMemo<ColDef[]>(() => {
      const savedWidths = (() => {
        try {
          return JSON.parse(
            localStorage.getItem(getColumnWidthKeyOverride(entityKey, columnStorageKey)) || "{}",
          ) as Record<string, number>;
        } catch {
          return {} as Record<string, number>;
        }
      })();
      const visibleFields = columns
        .filter((c: any) => c.visible)
        .map((c: any) => c.field);
      return [
        {
          headerName: "",
          checkboxSelection: true,
          headerCheckboxSelection: true,
          headerCheckboxSelectionFilteredOnly: true,
          width: 50,
          minWidth: 50,
          pinned: pinSelectionColumn ? "left" : undefined,
          suppressMenu: true,
        },
        ...columns
          .filter((col: any) => visibleFields.includes(col.field))
          .map((col: any) => ({
            ...col,
            filter: col.filter ?? "agTextColumnFilter",
            minWidth: col.minWidth || 120,
            flex: savedWidths[col.field] ? undefined : 1,
            width: savedWidths[col.field] ?? undefined,
            resizable: true,
            pinned: col.pinned,
          })),
      ];
    }, [columns, entityKey, columnStorageKey, pinSelectionColumn]);

    const handleSelection = useCallback(
      (event: any) => {
        if (onSelectionChanged) {
          const selectedNodes = event.api.getSelectedNodes();
          const selectedIds = selectedNodes.map((node: any) => node.id);
          onSelectionChanged(selectedIds);
        }
      },
      [onSelectionChanged],
    );

    // Save column order to localStorage on move
    const onColumnMoved = useCallback(
      (event: ColumnMovedEvent) => {
        if (event.source !== "uiColumnMoved" || !event.api) return;
        try {
          const columnState = event.api.getColumnState();
          const visibleFields = new Set(
            columns.filter((c: any) => c.visible).map((c: any) => c.field)
          );
          const newOrder = columnState
            .map((s) => s.colId)
            .filter((colId): colId is string => Boolean(colId) && visibleFields.has(colId));
          if (newOrder.length === 0) return;
          localStorage.setItem(
            getColumnOrderKeyOverride(entityKey, columnStorageKey),
            JSON.stringify(newOrder),
          );
          if (onColumnsChange) {
            const byField = new Map(columns.map((c: any) => [c.field, c]));
            const reordered: CommonColumnConfig[] = [
              ...(newOrder.map((f) => byField.get(f)).filter(Boolean) as CommonColumnConfig[]),
              ...columns.filter((c: any) => !visibleFields.has(c.field)),
            ];
            onColumnsChange(reordered);
          }
        } catch (error) {
          console.warn("Skipping column order persistence due to grid state error", error);
        }
      },
      [entityKey, columnStorageKey, columns, onColumnsChange],
    );
    // Save column width to localStorage on change
    const onColumnResized = useCallback(
      (event: ColumnResizedEvent) => {
        if (!event.finished || event.source !== "uiColumnResized" || !event.api) {
          return;
        }

        try {
          const widths: Record<string, number> = {};
          event.api.getColumnState().forEach((col) => {
            if (col.colId && col.width) {
              widths[col.colId] = col.width;
            }
          });
          localStorage.setItem(
            getColumnWidthKeyOverride(entityKey, columnStorageKey),
            JSON.stringify(widths),
          );
        } catch (error) {
          console.warn("Skipping column width persistence due to grid state error", error);
        }
      },
      [entityKey, columnStorageKey],
    );

    // Cell click handler powers row-open behavior more reliably than ag-Grid rowClicked,
    // especially when cells contain nested interactive controls.
    const onCellClicked = useCallback(
      (event: any) => {
        const target = event?.event?.target as Element | null;
        const path = typeof event?.event?.composedPath === "function" ? event.event.composedPath() : [];
        const shouldSkipForColumn = Boolean(event?.colDef?.disableRowClick);
        const shouldSkipRowClick =
          shouldSkipForColumn ||
          Boolean(target?.closest?.("[data-no-row-click='true']")) ||
          path.some((node: EventTarget) => node instanceof Element && node.getAttribute("data-no-row-click") === "true");

        if (shouldSkipRowClick) {
          return;
        }
        if (onRowClick) {
          onRowClick(event.data, event);
        }
      },
      [onRowClick],
    );

    const isEmpty = !loading && (!data || data.length === 0);
    const shouldLimitHeight = isEmpty || loading;

    return (
      <div className={`relative card w-full min-h-full flex flex-col ${className}`}>
        {/* Toolbar */}
        {toolbar && <div className="mb-2 shrink-0">{toolbar}</div>}
        <CommonColumnSelectorPanel
          open={showColumnsPanel}
          onClose={() => setShowColumnsPanel(false)}
          columns={columns}
          onColumnsChange={onColumnsChange || (() => { })}
          onResetColumns={onResetColumns || (() => { })}
          title={columnSelectorTitle}
          entityKey={entityKey}
          defaultColumns={defaultColumns}
        />
        {/* Table - wrapper must have explicit height for ag-Grid to render rows */}
        <div
          className={`${gridTheme} w-full flex-1 min-h-0 relative overflow-hidden ${isEmpty ? "ag-empty" : ""}`}
          style={{
            height: shouldLimitHeight ? "auto" : "100vh",
            minHeight: shouldLimitHeight ? "auto" : 300,
            maxHeight: shouldLimitHeight ? "100vh" : undefined,
          }}
        >
          {/* Loading overlay: only over table body (below header), so header and pagination stay visible */}
          {loading && (
            <div
              className="absolute left-0 right-0 bottom-0 z-50 flex items-center justify-center bg-white/80 dark:bg-neutral-800/80 backdrop-blur-sm rounded-b-lg"
              style={{ top: "var(--ag-header-height, 48px)", minHeight: "120px" }}
            >
              <div className="flex flex-col items-center gap-3">
                <Spinner size={2} />
                <p className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
                  Loading data...
                </p>
              </div>
            </div>
          )}

          {/* Empty state - use flex layout instead of absolute when empty */}
          {/* {isEmpty && (
            <div className="absolute inset-0 z-40 flex items-center justify-center py-16 px-6">
              <div className="flex flex-col items-center gap-4 text-center">
                <div className="p-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800">
                  <Building2 className="w-12 h-12 text-neutral-400 dark:text-neutral-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100 mb-1">
                    No data found
                  </h3>
                  <p className="text-sm text-neutral-600 dark:text-neutral-400">
                    {Object.keys(filters).some(k => filters[k])
                      ? "Try adjusting your filters to see more results"
                      : "No records available. Get started by adding your first entry"}
                  </p>
                </div>
              </div>
            </div>
          )} */}

          <AgGridReact
            ref={agGridRef}
            key={
              (columns as any[])
                .map((c: any) => c.field + c.visible)
                .join("-")
            }
            columnDefs={columnDefs}
            rowData={data}
            getRowId={agGridProps.getRowId}
            gridOptions={{
              ...gridOptions,
              rowSelection: "multiple",
              suppressRowClickSelection: true,
              pagination: false, // Disable default pagination
              suppressColumnMoveAnimation: false,
              ...agGridProps.gridOptions,
            }}
            onSelectionChanged={handleSelection}
            onColumnMoved={onColumnMoved}
            onColumnResized={onColumnResized}
            onCellClicked={onCellClicked}
            {...agGridProps}
          />
        </div>

        {/* Pagination */}
        {onPageChange != null && (
          <CommonPagination
            page={page}
            pageSize={pageSize}
            total={total}
            totalPages={totalPages ?? 1}
            onPageChange={onPageChange}
            className="shrink-0 card bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300"
          />
        )}
      </div>
    );
  },
);

export default CommonTable;
