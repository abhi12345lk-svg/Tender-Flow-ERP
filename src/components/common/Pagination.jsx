import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({
  currentPage = 1,
  totalItems = 0,
  pageSize = 10,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50],
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, currentPage * pageSize);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-2.5 bg-surface border-t border-hairline text-xs text-ink-secondary">
      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 sm:gap-3">
        <span className="tabular-nums">
          Showing <span className="font-medium text-ink">{startItem}</span>&ndash;
          <span className="font-medium text-ink">{endItem}</span> of{' '}
          <span className="font-medium text-ink">{totalItems}</span>
        </span>

        {onPageSizeChange && (
          <div className="flex items-center gap-1.5 pl-2 border-l border-hairline">
            <span className="text-ink-muted">Rows</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="border border-hairline-strong rounded px-1.5 py-0.5 text-xs font-mono bg-surface text-ink hover:border-[#BEB9AE] focus:outline-none focus:border-cobalt-700 cursor-pointer"
              aria-label="Rows per page"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="inline-flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          className="inline-flex items-center justify-center h-7 w-7 rounded border border-hairline-strong bg-surface text-ink-secondary hover:bg-surface-hover hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          title="Previous Page"
          aria-label="Previous Page"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>

        <span className="px-2 font-mono text-[11.5px] tabular-nums text-ink-secondary">
          {currentPage} / {totalPages}
        </span>

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          className="inline-flex items-center justify-center h-7 w-7 rounded border border-hairline-strong bg-surface text-ink-secondary hover:bg-surface-hover hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          title="Next Page"
          aria-label="Next Page"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
