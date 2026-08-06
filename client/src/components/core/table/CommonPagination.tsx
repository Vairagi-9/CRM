import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";

export interface CommonPaginationProps {
  page: number;
  pageSize: number;
  total?: number;
  totalPages?: number;
  onPageChange: (page: number, pageSize: number) => void;
  pageSizeOptions?: number[];
  showPageSizeSelector?: boolean;
  showPageJump?: boolean;
  className?: string;
}

const CommonPagination: React.FC<CommonPaginationProps> = ({
  page,
  pageSize,
  total,
  totalPages = 1,
  onPageChange,
  pageSizeOptions = [10, 20, 50, 100],
  showPageSizeSelector = true,
  showPageJump = true,
  className = "",
}) => {
  const [jumpPage, setJumpPage] = useState<string>("");

  const pageNumbers = useMemo(() => {
    const pages: (number | string)[] = [];
    const maxVisible = 5;
    const sidePages = 1;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }

    pages.push(1);

    let startPage = Math.max(2, page - sidePages);
    let endPage = Math.min(totalPages - 1, page + sidePages);

    if (page <= sidePages + 2) {
      endPage = Math.min(maxVisible - 1, totalPages - 1);
      startPage = 2;
    } else if (page >= totalPages - sidePages - 1) {
      startPage = Math.max(2, totalPages - maxVisible + 2);
      endPage = totalPages - 1;
    }

    if (startPage > 2) pages.push("ellipsis-start");
    for (let i = startPage; i <= endPage; i++) pages.push(i);
    if (endPage < totalPages - 1) pages.push("ellipsis-end");

    if (totalPages > 1 && endPage < totalPages) pages.push(totalPages);

    return pages;
  }, [page, totalPages]);

  const handlePageJump = (e: React.FormEvent) => {
    e.preventDefault();
    const targetPage = Number.parseInt(jumpPage, 10);
    if (targetPage >= 1 && targetPage <= totalPages && targetPage !== page) {
      onPageChange(targetPage, pageSize);
      setJumpPage("");
    }
  };

  const handlePageSizeChange = (newPageSize: number) => {
    const firstItemIndex = (page - 1) * pageSize;
    const newPage = Math.floor(firstItemIndex / newPageSize) + 1;
    onPageChange(newPage, newPageSize);
  };

  const startRecord = total == null || total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endRecord = total == null || total === 0 ? 0 : Math.min(page * pageSize, total);

  return (
    <div
      className={`ag-pagination-wrapper p-2 sm:p-3 bg-white dark:bg-neutral-900 border-t border-neutral-200 dark:border-neutral-800 rounded-t-none ${className}`}
    >
      <div className="w-full flex flex-col sm:flex-row justify-between gap-3">
        <div className="ag-pagination-info flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm">
          <span className="ag-pagination-text hidden sm:block">
            Showing{" "}
            {total == null || total === 0 ? "0 to 0 of 0" : `${startRecord} to ${endRecord} of ${total}`} records
          </span>
          <span className="hidden sm:inline ag-pagination-text">•</span>
          <span className="ag-pagination-text">
            Page {page} of {totalPages}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-between gap-3">
          <div className="ag-pagination-buttons flex items-center gap-1 flex-wrap justify-center sm:justify-start">
            <button
              onClick={() => onPageChange(1, pageSize)}
              disabled={page <= 1}
              className="ag-pagination-button p-1.5 sm:p-2"
              aria-label="First page"
              title="First page"
            >
              <ChevronsLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            <button
              onClick={() => onPageChange(Math.max(1, page - 1), pageSize)}
              disabled={page <= 1}
              className="ag-pagination-button p-1.5 sm:p-2"
              aria-label="Previous page"
              title="Previous page"
            >
              <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            <div className="flex items-center gap-0.5 sm:gap-1">
              {pageNumbers.map((pageNum, index) => {
                if (pageNum === "ellipsis-start" || pageNum === "ellipsis-end") {
                  return (
                    <span key={`ellipsis-${index}`} className="ag-pagination-text px-1 sm:px-2 text-xs sm:text-sm">
                      ...
                    </span>
                  );
                }

                const pageNumValue = pageNum as number;
                return (
                  <button
                    key={pageNumValue}
                    onClick={() => onPageChange(pageNumValue, pageSize)}
                    className={`ag-pagination-button min-w-[2rem] sm:min-w-[2.5rem] px-1.5 sm:px-2 text-xs sm:text-sm ${
                      pageNumValue === page ? "bg-brand-600 text-white border-brand-600" : ""
                    }`}
                    aria-label={`Page ${pageNumValue}`}
                    aria-current={pageNumValue === page ? "page" : undefined}
                  >
                    {pageNumValue}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => onPageChange(Math.min(totalPages, page + 1), pageSize)}
              disabled={page >= totalPages}
              className="ag-pagination-button p-1.5 sm:p-2"
              aria-label="Next page"
              title="Next page"
            >
              <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            <button
              onClick={() => onPageChange(totalPages, pageSize)}
              disabled={page >= totalPages}
              className="ag-pagination-button p-1.5 sm:p-2"
              aria-label="Last page"
              title="Last page"
            >
              <ChevronsRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
            {showPageJump && totalPages > 10 && (
              <form onSubmit={handlePageJump} className="hidden md:flex items-center gap-2">
                <span className="ag-pagination-text text-sm whitespace-nowrap">Go to:</span>
                <input
                  type="number"
                  min="1"
                  max={totalPages}
                  value={jumpPage}
                  onChange={(e) => setJumpPage(e.target.value)}
                  placeholder={String(page)}
                  className="ag-pagination-select w-16 text-center"
                  aria-label="Jump to page"
                />
                <button
                  type="submit"
                  className="ag-pagination-button px-3 py-1 text-sm"
                  disabled={!jumpPage || Number.parseInt(jumpPage, 10) === page}
                >
                  Go
                </button>
              </form>
            )}

            {showPageSizeSelector && (
              <div className="flex items-center gap-2 justify-center sm:justify-start">
                <span className="ag-pagination-text text-xs sm:text-sm whitespace-nowrap">Page size:</span>
                <select
                  value={pageSize}
                  onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                  className="ag-pagination-select text-xs sm:text-sm"
                  aria-label="Page size"
                >
                  {pageSizeOptions.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CommonPagination;