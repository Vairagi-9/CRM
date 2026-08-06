/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useImperativeHandle } from "react";
import CommonTable, { type CommonColumnConfig } from "./CommonTable";
import CommonCardList from "./CommonCardList";
import CommonFilterPanel from "./CommonFilterPanel";
import type { FilterFieldConfig, FilterValues } from "./CommonFilterPanel";

export interface CommonDataViewProps {
  // Data
  data: any[];
  loading?: boolean;
  entityKey: string;
  entityLabel: string;

  // Columns
  columns: CommonColumnConfig[];
  defaultColumns: CommonColumnConfig[];

  // View
  selectedView: "table" | "cards";

  // Pagination
  page: number;
  pageSize: number;
  total?: number;
  totalPages?: number;
  onPageChange: (page: number, pageSize: number) => void;

  // Filters
  filterFields?: FilterFieldConfig[];
  filters: FilterValues;
  onFiltersChange: (filters: FilterValues) => void;
  onApplyFilters?: (filters: FilterValues) => void;
  onClearFilters?: () => void;
  defaultFilters?: FilterValues;
  filterPanelRef?: React.Ref<{ openPanel: () => void }>;
  /** Called when the filter panel opens or closes (e.g. to lazy-load filter options). */
  onFilterPanelOpenChange?: (open: boolean) => void;

  // Column management
  onColumnsChange?: (columns: CommonColumnConfig[]) => void;
  onResetColumns?: () => void;
  columnSelectorTitle?: string;
  /** Override the localStorage key used for column order/width persistence. */
  columnStorageKey?: string;

  // Selection
  onSelectionChanged?: (selectedIds: string[]) => void;
  tableRef?: React.Ref<{ openPanel: () => void; clearSelection: () => void }>;

  // Row click
  onRowClick?: (row: any) => void;

  // Get row ID
  getRowId: (row: any) => string;

  // Additional props
  className?: string;
  gridOptions?: any;
  [key: string]: any;
}

const CommonDataView: React.FC<CommonDataViewProps> = ({
  data,
  loading = false,
  entityKey,
  entityLabel,
  columns,
  defaultColumns,
  selectedView,
  page,
  pageSize,
  total,
  totalPages,
  onPageChange,
  filterFields = [],
  filters,
  onFiltersChange,
  onApplyFilters,
  onClearFilters,
  defaultFilters = {},
  filterPanelRef,
  onFilterPanelOpenChange,
  onColumnsChange,
  onResetColumns,
  columnSelectorTitle,
  columnStorageKey,
  onSelectionChanged,
  tableRef,
  onRowClick,
  getRowId,
  className = "",
  gridOptions,
  ...restProps
}) => {
  // Prepare columns for card view (filter visible columns)
  const visibleColumns = React.useMemo(
    () => columns.filter((col) => col.visible),
    [columns]
  );

  const [showFilterPanel, setShowFilterPanel] = useState(false);
  useImperativeHandle(
    filterPanelRef,
    () => ({ openPanel: () => setShowFilterPanel(true) }),
    []
  );
  React.useEffect(() => {
    onFilterPanelOpenChange?.(showFilterPanel);
  }, [showFilterPanel, onFilterPanelOpenChange]);

  return (
    <div className={`flex flex-col min-h-0 ${className}`}>
      <CommonFilterPanel
        open={showFilterPanel}
        onClose={() => setShowFilterPanel(false)}
        filterFields={filterFields}
        filters={filters}
        onFiltersChange={onFiltersChange}
        onApplyFilters={onApplyFilters ?? (() => { })}
        onClearFilters={onClearFilters ?? (() => { })}
        entityKey={entityKey}
        defaultFilters={defaultFilters}
      />
      {selectedView === "table" ? (
        <CommonTable
          entityKey={entityKey}
          columns={columns}
          defaultColumns={defaultColumns}
          data={data}
          columnSelectorTitle={columnSelectorTitle || `${entityLabel} Columns`}
          loading={loading}
          ref={tableRef}
          onSelectionChanged={onSelectionChanged}
          page={page}
          pageSize={pageSize}
          total={total}
          totalPages={totalPages}
          onPageChange={onPageChange}
          getRowId={(params: any) => getRowId(params.data)}
          onColumnsChange={onColumnsChange}
          onResetColumns={onResetColumns}
          onRowClick={onRowClick}
          gridOptions={gridOptions}
          columnStorageKey={columnStorageKey}
          {...restProps}
        />
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto">
          <CommonCardList
            data={data}
            columns={visibleColumns}
            loading={loading}
            getRowId={getRowId}
            entityLabel={entityLabel}
            entityKey={entityKey}
            page={page}
            pageSize={pageSize}
            total={total}
            totalPages={totalPages}
            onPageChange={onPageChange}
            onRowClick={onRowClick}
          />
        </div>
      )}
    </div>
  );
};

export default CommonDataView;
