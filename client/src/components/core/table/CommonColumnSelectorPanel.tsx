/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { createPortal } from 'react-dom';
import { X, Columns2, RotateCcw } from 'lucide-react';
import Button from '../../common/Button';

export interface CommonColumnConfig {
  field: string;
  headerName: string;
  visible: boolean;
  cellRenderer?: any;
  valueFormatter?: (params: any) => string;
  valueGetter?: (params: any) => any;
  filterValueGetter?: (params: any) => any;
  filterParams?: any;
  minWidth?: number;
  pinned?: "left" | "right";
  sortable?: boolean;
  filter?: boolean | string;
  disableRowClick?: boolean;
}

type CommonColumnSelectorPanelProps = {
  open: boolean;
  onClose: () => void;
  columns: CommonColumnConfig[];
  onColumnsChange: (columns: CommonColumnConfig[]) => void;
  onResetColumns: () => void;
  title?: string;
  entityKey: string;
  defaultColumns: CommonColumnConfig[];
  className?: string;
};

const CommonColumnSelectorPanel: React.FC<CommonColumnSelectorPanelProps> = ({
  open,
  onClose,
  columns,
  onColumnsChange,
  onResetColumns,
  title = 'Columns',
  className = '',
}) => {
  const handleColumnToggle = (field: string) => {
    const newColumns = columns.map(col =>
      col.field === field ? { ...col, visible: !col.visible } : col
    );
    onColumnsChange(newColumns);
  };

  const handleReset = () => {
    onResetColumns();
  };

  if (!open) return null;

  const panelContent = (
    <>
      <div
        className="fixed inset-0 bg-black/20 dark:bg-black/60 backdrop-blur-sm z-[100] transition-opacity duration-200"
        onClick={onClose}
        aria-hidden
      />
      {/* Outer wrapper: fixed only so position is never overridden by glass-morphism-card */}
      <div
        className={`fixed top-0 right-0 h-full w-[min(22rem,100vw)] max-w-full z-[101] flex flex-col ${className}`}
        role="dialog"
        aria-labelledby="columns-panel-title"
      >
        <div className="h-full w-full flex flex-col shadow-2xl border-l border-neutral-200 dark:border-neutral-600 bg-white/90 dark:bg-neutral-900/95 backdrop-blur-md overflow-hidden">
        <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-900">
          <div className="flex items-center gap-3 min-w-0">
            <div className="shrink-0 p-2 rounded-xl bg-brand-50">
              <Columns2 className="w-5 h-5 text-brand-600" />
            </div>
            <div className="min-w-0">
              <h2 id="columns-panel-title" className="font-semibold text-base text-neutral-900 dark:text-neutral-100 truncate">
                {title}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                Show or hide columns
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 p-2 rounded-xl text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
            aria-label="Close column selector"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4 custom-scrollbar min-h-0">
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider mb-3">
            Columns
          </p>
          <div className="space-y-1.5">
            {columns.map((column) => (
              <div
                key={column.field}
                className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border border-transparent bg-neutral-50 dark:bg-neutral-900 hover:bg-brand-50 hover:border-brand-400 transition-colors"
              >
                <span className="text-sm font-medium text-neutral-800 dark:text-neutral-100 truncate">
                  {column.headerName}
                </span>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={column.visible}
                    onChange={() => handleColumnToggle(column.field)}
                    className="sr-only peer"
                  />
                  <span className="relative inline-block w-9 h-5 shrink-0 rounded-full bg-neutral-200 dark:bg-neutral-600 peer-focus:ring-2 peer-focus:ring-brand-600 peer-focus:ring-offset-2 peer-checked:bg-brand-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:rounded-full after:bg-white after:h-4 after:w-4 after:border after:border-neutral-300 dark:after:border-neutral-600 after:transition-transform after:duration-200 peer-checked:after:translate-x-4" />
                </label>
              </div>
            ))}
          </div>
        </div>
        <div className="shrink-0 px-5 py-4 border-t border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-800/50">
          <Button
            onClick={handleReset}
            variant="outline"
            className="w-full gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Reset columns
          </Button>
        </div>
        </div>
      </div>
    </>
  );

  return createPortal(panelContent, document.body);
};

export default CommonColumnSelectorPanel;
