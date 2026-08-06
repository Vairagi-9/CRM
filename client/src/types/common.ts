import type React from "react";

// ── Kanban board ──────────────────────────────────────────────────────────────

export interface CommonKanbanColumn {
  key: string;
  label: string;
  icon?: React.ReactNode;
  accentClassName?: string;
  bodyClassName?: string;
  emptyLabel?: string;
  headerClassName?: string;
  iconClassName?: string;
  countClassName?: string;
  containerStyle?: React.CSSProperties;
  bodyStyle?: React.CSSProperties;
  headerStyle?: React.CSSProperties;
  footerStyle?: React.CSSProperties;
  footerClassName?: string;
}

export interface CommonKanbanBoardProps<T extends { id: string }> {
  columns: CommonKanbanColumn[];
  items: T[];
  getColumnKey: (item: T) => string;
  onMoveItem: (itemId: string, columnKey: string) => void;
  isItemDraggable?: (item: T) => boolean;
  canMoveItemToColumn?: (item: T, columnKey: string) => boolean;
  renderCard: (
    item: T,
    dragState: {
      isDragging: boolean;
      isDraggable: boolean;
      cardDragProps: {
        draggable?: boolean;
        onDragStart?: (event: React.DragEvent<HTMLElement>) => void;
        onDragEnd?: (event: React.DragEvent<HTMLElement>) => void;
      };
    },
  ) => React.ReactNode;
  className?: string;
}

// ── Stages card board ─────────────────────────────────────────────────────────

export interface StagesCardColumn {
  key: string;
  label: string;
  icon?: React.ReactNode;
  accentClassName?: string;
  bodyClassName?: string;
  emptyLabel?: string;
  headerInfo?: string;
}

// ── Table ─────────────────────────────────────────────────────────────────────

export interface CommonColumnConfig {
  field: string;
  headerName: string;
  visible: boolean;
  minWidth?: number;
  pinned?: "left" | "right";
  cellRenderer?: (params: { data?: unknown; value?: unknown }) => React.ReactNode;
}

export interface CommonTableProps {
  columns: CommonColumnConfig[];
  defaultColumns: CommonColumnConfig[];
  data: unknown[];
  columnSelectorTitle?: string;
  loading?: boolean;
  onSelectionChanged?: (selectedIds: string[]) => void;
  rowIdField?: string;
  entityKey: string;
  page?: number;
  pageSize?: number;
  total?: number;
  totalPages?: number;
  onPageChange?: (page: number, pageSize: number) => void;
  toolbar?: React.ReactNode;
  onRowClick?: (row: unknown) => void;
  className?: string;
  onColumnsChange?: (columns: CommonColumnConfig[]) => void;
  onResetColumns?: () => void;
}
