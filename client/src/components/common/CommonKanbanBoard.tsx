import React, { useMemo, useState } from "react";

export interface CommonKanbanColumn {
  key: string;
  label: string;
  count?: number;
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

interface CommonKanbanBoardProps<T extends { id: string }> {
  columns: CommonKanbanColumn[];
  items: T[];
  getColumnKey: (item: T) => string;
  onMoveItem: (itemId: string, columnKey: string) => void;
  onInvalidDropAttempt?: (itemId: string, columnKey: string) => void;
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
  boardMinWidthClassName?: string;
  boardGridClassName?: string;
  columnHeightClassName?: string;
  initialVisibleItemsCount?: number;
  visibleItemsStep?: number;
  enableInfiniteScroll?: boolean;
  onLoadMoreItems?: () => void;
}

const CommonKanbanBoard = <T extends { id: string }>({
  columns,
  items,
  getColumnKey,
  onMoveItem,
  onInvalidDropAttempt,
  isItemDraggable,
  canMoveItemToColumn,
  renderCard,
  className = "",
  boardMinWidthClassName = "min-w-[1720px]",
  boardGridClassName = "[grid-template-columns:repeat(5,minmax(320px,1fr))]",
  columnHeightClassName = "h-full",
  initialVisibleItemsCount = 28,
  visibleItemsStep = 18,
  enableInfiniteScroll = false,
  onLoadMoreItems,
}: CommonKanbanBoardProps<T>) => {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [activeColumn, setActiveColumn] = useState<string | null>(null);
  const [visibleCounts, setVisibleCounts] = useState<Record<string, number>>({});

  const createDragPreview = (element: HTMLElement) => {
    const clone = element.cloneNode(true) as HTMLElement;
    const { width, height } = element.getBoundingClientRect();

    clone.style.position = "fixed";
    clone.style.top = "-9999px";
    clone.style.left = "-9999px";
    clone.style.width = `${width}px`;
    clone.style.height = `${height}px`;
    clone.style.pointerEvents = "none";
    clone.style.transform = "rotate(2deg) scale(1.01)";
    clone.style.boxShadow = "0 28px 56px rgba(15,23,42,0.28)";
    clone.style.opacity = "0.98";
    clone.style.zIndex = "9999";

    document.body.appendChild(clone);
    window.setTimeout(() => clone.remove(), 0);
    return clone;
  };

  const grouped = useMemo(() => {
    return columns.reduce<Record<string, T[]>>((accumulator, column) => {
      accumulator[column.key] = items.filter((item) => getColumnKey(item) === column.key);
      return accumulator;
    }, {});
  }, [columns, getColumnKey, items]);

  const resolvedVisibleCounts = useMemo(
    () =>
      columns.reduce<Record<string, number>>((next, column) => {
        const totalItems = grouped[column.key]?.length ?? 0;
        if (!enableInfiniteScroll) {
          next[column.key] = totalItems;
          return next;
        }
        const currentCount = visibleCounts[column.key] ?? initialVisibleItemsCount;
        next[column.key] = Math.min(Math.max(currentCount, initialVisibleItemsCount), Math.max(totalItems, initialVisibleItemsCount));
        return next;
      }, {}),
    [columns, enableInfiniteScroll, grouped, initialVisibleItemsCount, visibleCounts],
  );

  const loadMoreItems = (columnKey: string, totalItems: number) => {
    if (!enableInfiniteScroll) return;

    if (onLoadMoreItems) {
      onLoadMoreItems();
    }

    setVisibleCounts((current) => {
      const currentCount = current[columnKey] ?? initialVisibleItemsCount;
      if (currentCount >= totalItems) return current;

      return {
        ...current,
        [columnKey]: Math.min(currentCount + visibleItemsStep, totalItems),
      };
    });
  };

  return (
    <div
      className={`h-full min-h-0 w-full overflow-x-auto overflow-y-hidden overscroll-contain [-webkit-overflow-scrolling:touch] [touch-action:pan-x] ${className}`}
      onWheel={(event) => {
        if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;

        const columnScroller = (event.target as HTMLElement).closest(
          "[data-common-kanban-column-scroll]",
        ) as HTMLElement | null;
        const canScrollColumnDown =
          columnScroller &&
          event.deltaY > 0 &&
          columnScroller.scrollTop + columnScroller.clientHeight <
            columnScroller.scrollHeight;
        const canScrollColumnUp =
          columnScroller && event.deltaY < 0 && columnScroller.scrollTop > 0;

        if (canScrollColumnDown || canScrollColumnUp) return;
        if (event.currentTarget.scrollWidth <= event.currentTarget.clientWidth) return;

        event.preventDefault();
        event.currentTarget.scrollLeft += event.deltaY;
      }}
    >
      <div
        className={`grid h-full min-h-full items-stretch gap-5 ${boardMinWidthClassName} ${boardGridClassName}`}
        onDragEnd={() => {
          setDraggedId(null);
          setActiveColumn(null);
        }}
      >
        {columns.map((column) => {
          const columnItems = grouped[column.key] ?? [];
          const isActive = activeColumn === column.key;
          const draggedItem = draggedId ? items.find((item) => item.id === draggedId) : null;
          const canDropInColumn = draggedItem
            ? (canMoveItemToColumn ? canMoveItemToColumn(draggedItem, column.key) : true)
            : false;

          return (
            <section
              key={column.key}
              className={`min-w-0 flex flex-col rounded-xl border shadow-none ${columnHeightClassName} ${column.accentClassName ?? ""}`}
              style={{ height: "100%", minHeight: 0, maxHeight: "100%", ...column.containerStyle }}
              onDragOver={(event) => {
                if (!draggedId) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                if (!canDropInColumn) {
                  setActiveColumn(null);
                  return;
                }
                setActiveColumn(column.key);
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (draggedId) {
                  if (canDropInColumn) {
                    onMoveItem(draggedId, column.key);
                  } else {
                    onInvalidDropAttempt?.(draggedId, column.key);
                  }
                }
                setDraggedId(null);
                setActiveColumn(null);
              }}
            >
              <header
                className={`shrink-0 flex items-center justify-between gap-3 border-b px-4 py-3 rounded-lg ${column.headerClassName ?? ""}`}
                style={column.headerStyle}
              >
                <div className="flex items-center gap-3">
                  {column.icon ? (
                    <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-current shadow-sm dark:bg-neutral-dark-200 ${column.iconClassName ?? ""}`}>
                      {column.icon}
                    </span>
                  ) : null}
                  <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-dark-950">{column.label}</h2>
                  <span className={`rounded-full border border-slate-200 bg-white/90 px-3 py-1 text-[11px] font-semibold text-slate-700 shadow-sm dark:border-neutral-dark-300 dark:bg-neutral-dark-200/90 dark:text-neutral-dark-900 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] ${column.countClassName ?? ""}`}>
                    {column.count ?? columnItems.length}
                  </span>
                </div>
              </header>

              <div
                data-common-kanban-column-scroll
                className={`hide-scrollbar min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-3 overscroll-y-contain [-webkit-overflow-scrolling:touch] [touch-action:pan-y] ${column.bodyClassName ?? ""} ${isActive ? "ring-2 ring-brand-500/40" : ""}`}
                style={column.bodyStyle}
                onScroll={(event) => {
                  if (!enableInfiniteScroll) return;

                  const element = event.currentTarget;
                  const nearBottom =
                    element.scrollTop + element.clientHeight >= element.scrollHeight - 240;

                  if (nearBottom) {
                    loadMoreItems(column.key, columnItems.length);
                  }
                }}
              >
                {columnItems.length === 0 ? (
                  <div className="flex h-full min-h-[360px] items-center justify-center rounded-xl border border-dashed border-current/20 text-center text-sm text-neutral-600 opacity-70 dark:border-white/10 dark:text-neutral-dark-700">
                    {column.emptyLabel || "Drop tasks here"}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {columnItems.slice(0, resolvedVisibleCounts[column.key] ?? initialVisibleItemsCount).map((item) => (
                      <div key={item.id} className={`${draggedId === item.id ? "opacity-60" : ""}`}>
                        {renderCard(item, {
                          isDragging: draggedId === item.id,
                          isDraggable: isItemDraggable ? isItemDraggable(item) : true,
                          cardDragProps:
                            isItemDraggable && !isItemDraggable(item)
                              ? {}
                              : {
                                  draggable: true,
                                  onDragStart: (event) => {
                                    event.dataTransfer.effectAllowed = "move";
                                    const previewNode = createDragPreview(event.currentTarget);
                                    event.dataTransfer.setDragImage(previewNode, 24, 18);
                                    setDraggedId(item.id);
                                    setActiveColumn(column.key);
                                  },
                                  onDragEnd: () => {
                                    setDraggedId(null);
                                    setActiveColumn(null);
                                  },
                                },
                        })}
                      </div>
                    ))}
                    {enableInfiniteScroll && (resolvedVisibleCounts[column.key] ?? initialVisibleItemsCount) < columnItems.length ? (
                      <div className="sticky bottom-0 z-[1] rounded-xl border border-dashed border-current/15 bg-white/90 px-3 py-2 text-center text-xs font-medium text-neutral-600 shadow-sm backdrop-blur-sm dark:bg-neutral-dark-100/90 dark:text-neutral-dark-700">
                        Scrolling loads more tasks
                      </div>
                    ) : null}
                  </div>
                )}
              </div>

              {/* <footer className={`shrink-0 border-t border-inherit px-4 py-4 text-neutral-700 dark:text-neutral-dark-900 rounded-md ${column.footerClassName ?? ""}`} style={column.footerStyle}>
                <div className="flex items-center gap-3 text-sm font-medium">
                  <span>{column.label}</span>
                  <span className="card rounded-full px-3 py-1 text-[11px] font-semibold shadow-none dark:bg-neutral-dark-200">
                    {columnItems.length}
                  </span>
                </div>
              </footer> */}
            </section>
          );
        })}
      </div>
    </div>
  );
};

export default CommonKanbanBoard;
