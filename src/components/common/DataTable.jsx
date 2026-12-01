import React from 'react';
import EmptyState from './EmptyState';
import Pagination from './Pagination';
import { Loader2 } from 'lucide-react';

export default function DataTable({
  columns = [],
  data = [],
  loading = false,
  emptyTitle = 'No records found',
  emptyDescription = 'There are no items to display matching the current criteria.',
  emptyActionLabel,
  onEmptyAction,
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  toolbar = null,
  onRowClick = null,
  selectedRowId = null,
  className = '',
}) {
  const primaryCol = columns[0];
  const actionsCol = columns.find((c) => c.key === 'actions');
  const detailCols = columns.slice(1).filter((c) => c.key !== 'actions');

  return (
    <div className={`bg-surface rounded-lg border border-hairline shadow-card overflow-hidden flex flex-col w-full ${className}`}>
      {/* Integrated Toolbar */}
      {toolbar && (
        <div className="border-b border-hairline px-4 py-3 bg-surface">
          {toolbar}
        </div>
      )}

      {/* Mobile Stacked View (Zero Left-to-Right Scroll) */}
      <div className="md:hidden divide-y divide-hairline bg-surface">
        {loading ? (
          <div className="px-4 py-12 text-center text-ink-muted">
            <div className="inline-flex flex-col items-center gap-2">
              <Loader2 className="h-5 w-5 animate-spin text-cobalt-700" />
              <span className="text-xs font-medium text-ink-secondary">Loading records...</span>
            </div>
          </div>
        ) : data.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title={emptyTitle}
              description={emptyDescription}
              actionLabel={emptyActionLabel}
              onAction={onEmptyAction}
            />
          </div>
        ) : (
          data.map((row, rowIdx) => {
            const rowId = row.id || row._id;
            const isSelected = selectedRowId && rowId === selectedRowId;

            return (
              <div
                key={rowId || rowIdx}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`p-4 space-y-3 transition-colors ${
                  onRowClick ? 'cursor-pointer' : ''
                } ${isSelected ? 'bg-cobalt-50/70' : 'hover:bg-surface-hover'}`}
              >
                {/* Top row: Primary identifier + Actions */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    {primaryCol && (
                      primaryCol.render
                        ? primaryCol.render(row[primaryCol.key], row, rowIdx)
                        : <span className="font-semibold text-ink text-xs">{row[primaryCol.key] ?? '-'}</span>
                    )}
                  </div>
                  {actionsCol && (
                    <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                      {actionsCol.render ? actionsCol.render(row[actionsCol.key], row, rowIdx) : null}
                    </div>
                  )}
                </div>

                {/* Wrapped Grid of Details */}
                {detailCols.length > 0 && (
                  <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 pt-2 border-t border-hairline/70 text-xs">
                    {detailCols.map((col, colIdx) => (
                      <div key={`${col.key || 'mcol'}-${colIdx}`} className="min-w-0">
                        <span className="block text-[10px] font-medium uppercase tracking-[0.05em] text-ink-muted mb-0.5">
                          {col.header}
                        </span>
                        <div className="text-ink-secondary break-words">
                          {col.render ? col.render(row[col.key], row, rowIdx) : row[col.key] ?? '-'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Tablet & Desktop Table View (Cleanly Fitted Within Viewport) */}
      <div className="hidden md:block w-full">
        <table className="w-full divide-y divide-hairline text-left">
          <thead className="bg-surface-subtle/90 text-ink-secondary select-none">
            <tr>
              {columns.map((col, idx) => (
                <th
                  key={`${col.key || 'col'}-${idx}`}
                  scope="col"
                  className={`px-3.5 py-2.5 text-[11px] font-medium uppercase tracking-[0.05em] ${col.headerClassName || ''} ${
                    col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                  }`}
                  style={col.width ? { width: col.width } : undefined}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-hairline bg-surface">
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-16 text-center text-ink-muted">
                  <div className="inline-flex flex-col items-center gap-2">
                    <Loader2 className="h-5 w-5 animate-spin text-cobalt-700" />
                    <span className="text-xs font-medium text-ink-secondary">Loading records...</span>
                  </div>
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="p-6">
                  <EmptyState
                    title={emptyTitle}
                    description={emptyDescription}
                    actionLabel={emptyActionLabel}
                    onAction={onEmptyAction}
                  />
                </td>
              </tr>
            ) : (
              data.map((row, rowIdx) => {
                const rowId = row.id || row._id;
                const isSelected = selectedRowId && rowId === selectedRowId;
                return (
                  <tr
                    key={rowId || rowIdx}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={`transition-colors duration-100 ${
                      onRowClick ? 'cursor-pointer' : ''
                    } ${isSelected ? 'bg-cobalt-50/70' : 'hover:bg-surface-hover'}`}
                  >
                    {columns.map((col, colIdx) => (
                      <td
                        key={`${col.key || 'col'}-${colIdx}`}
                        className={`px-3.5 py-3 align-top text-[12.5px] text-ink-secondary ${col.cellClassName || ''} ${
                          col.align === 'right'
                            ? 'text-right tabular-nums'
                            : col.align === 'center'
                            ? 'text-center'
                            : 'text-left'
                        }`}
                      >
                        {col.render ? col.render(row[col.key], row, rowIdx) : row[col.key] ?? '-'}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {currentPage && totalItems !== undefined && (
        <Pagination
          currentPage={currentPage}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />
      )}
    </div>
  );
}
