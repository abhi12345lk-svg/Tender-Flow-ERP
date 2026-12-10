import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, Printer, FileSpreadsheet, RotateCcw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrency, formatDate } from '../../utils/formatters';
import DataTable from '../../components/common/DataTable';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import FinancialYearModal from './FinancialYearModal';
import PrintableReportModal from '../../components/common/PrintableReportModal';
import { exportFinancialYearsExcel } from '../../services/export';

export default function FinancialYearPage() {
  const {
    financialYears,
    activeFY,
    setActiveFY,
    addFinancialYear,
    updateFinancialYear,
    deleteFinancialYear,
    workOrders,
    addToast,
  } = useApp();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFy, setEditingFy] = useState(null);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('label-desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const filteredYears = financialYears
    .filter((fy) => {
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (fy.label || '').toLowerCase().includes(q) ||
        (fy.description || '').toLowerCase().includes(q) ||
        (fy.status || '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'ALL' || fy.status === statusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      if (sortBy === 'label-asc') return String(a.label || '').localeCompare(String(b.label || ''));
      if (sortBy === 'status-asc') return String(a.status || '').localeCompare(String(b.status || ''));
      return String(b.label || '').localeCompare(String(a.label || ''));
    });

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, sortBy]);

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(filteredYears.length / pageSize));
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [filteredYears.length, pageSize, currentPage]);

  const paginatedYears = filteredYears.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const hasActiveFilters = searchTerm.trim() !== '' || statusFilter !== 'ALL' || sortBy !== 'label-desc';
  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
    setSortBy('label-desc');
    setCurrentPage(1);
  };

  const activeFyRecord = financialYears.find((f) => f.label === activeFY || f.isCurrent) || null;
  const effectiveActiveLabel = activeFyRecord?.label || activeFY || '';
  const activeFyWorkOrders = effectiveActiveLabel
    ? workOrders.filter((w) => w.financialYear === effectiveActiveLabel)
    : [];
  const activeFyBudgetTotal = activeFyWorkOrders.reduce(
    (sum, w) => sum + (Number(w.workOrderAmount) || 0),
    0
  );

  // Compute progress across active FY dates
  let cycleProgressPct = 0;
  if (activeFyRecord?.startDate && activeFyRecord?.endDate) {
    const start = new Date(activeFyRecord.startDate).getTime();
    const end = new Date(activeFyRecord.endDate).getTime();
    const now = Date.now();
    if (end > start) {
      cycleProgressPct = Math.max(0, Math.min(100, Math.round(((now - start) / (end - start)) * 100)));
    }
  }

  const handleExportExcel = () => {
    if (filteredYears.length === 0) {
      addToast({
        type: 'warning',
        title: 'No Records',
        message: 'No financial year records available to export.',
      });
      return;
    }
    exportFinancialYearsExcel(filteredYears, workOrders);
    addToast({
      type: 'success',
      title: 'Excel Register Exported',
      message: `Downloaded financial years register (${filteredYears.length} records) as .xlsx.`,
    });
  };

  const handleCreateNew = () => {
    setEditingFy(null);
    setIsModalOpen(true);
  };

  const handleEdit = (fy) => {
    setEditingFy(fy);
    setIsModalOpen(true);
  };

  const handleSave = (formData) => {
    if (editingFy) {
      updateFinancialYear(editingFy.id || editingFy._id, formData);
    } else {
      addFinancialYear(formData);
    }
  };

  const confirmDelete = () => {
    if (deleteTargetId) {
      deleteFinancialYear(deleteTargetId);
      setDeleteTargetId(null);
    }
  };

  const columns = [
    {
      header: 'Fiscal Cycle',
      key: 'label',
      render: (val, row) => (
        <div className="flex items-center gap-2">
          <span className="font-mono font-semibold text-ink text-[13px] tabular-nums">{val}</span>
          {row.label === activeFY && (
            <span className="text-[10.5px] font-medium text-cobalt-700 bg-cobalt-50 border border-cobalt-200 px-1.5 py-0.5 rounded">
              Active
            </span>
          )}
        </div>
      ),
    },
    {
      header: 'Boundaries',
      key: 'startDate',
      render: (val, row) => (
        <span className="font-mono text-xs tabular-nums text-ink-secondary">
          {formatDate(val)} &ndash; {formatDate(row.endDate)}
        </span>
      ),
    },
    {
      header: 'Status',
      key: 'status',
      render: (val) => <Badge variant={val}>{val}</Badge>,
    },
    {
      header: 'Works',
      key: 'id',
      align: 'right',
      render: (_, row) => {
        const count = workOrders.filter((w) => w.financialYear === row.label).length;
        return (
          <span className="font-mono text-xs font-medium tabular-nums text-ink">
            {count}
          </span>
        );
      },
    },
    {
      header: 'Notes',
      key: 'description',
      render: (val) => (
        <span className="text-ink-muted truncate max-w-[200px] block text-xs" title={val}>
          {val || '—'}
        </span>
      ),
    },
    {
      header: 'Actions',
      key: 'actions',
      align: 'right',
      render: (_, row) => {
        const rowId = row.id || row._id;
        const isCurrentCycle = row.label === activeFY || row.isCurrent || row.status === 'Active';
        const linkedCount = workOrders.filter((w) => w.financialYear === row.label).length;
        const deleteBlocked = isCurrentCycle || linkedCount > 0;
        const deleteTitle = isCurrentCycle
          ? 'Active FY cannot be deleted'
          : linkedCount > 0
            ? `Cannot delete FY with ${linkedCount} linked Work Order(s)`
            : 'Delete Financial Year';

        return (
          <div className="flex items-center justify-end gap-1">
            {row.label !== activeFY && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setActiveFY(row.label)}
                title="Set as active operating financial year"
              >
                Activate
              </Button>
            )}
            <button
              type="button"
              onClick={() => handleEdit(row)}
              className="p-1.5 rounded text-ink-muted hover:text-cobalt-700 hover:bg-surface-subtle transition-colors"
              title="Edit Financial Year"
            >
              <Edit2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDeleteTargetId(rowId)}
              disabled={deleteBlocked}
              className={`p-1.5 rounded transition-colors ${
                deleteBlocked
                  ? 'text-ink-faint cursor-not-allowed'
                  : 'text-ink-muted hover:text-[#A61B1B] hover:bg-[#FDF0F0]'
              }`}
              title={deleteTitle}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      },
    },
  ];

  const tableToolbar = (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
      <div className="flex flex-wrap items-center gap-2 flex-1">
        <div className="relative w-full sm:w-56">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-ink-muted" />
          <input
            type="text"
            placeholder="Search cycle or notes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-hairline-strong bg-surface focus:outline-none focus:border-cobalt-700"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-2.5 py-1.5 text-xs rounded-md border border-hairline-strong bg-surface focus:outline-none focus:border-cobalt-700 text-ink"
        >
          <option value="ALL">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Upcoming">Upcoming</option>
          <option value="Closed">Closed</option>
        </select>

        <select
          aria-label="Sort financial years"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="px-2.5 py-1.5 text-xs rounded-md border border-hairline-strong bg-surface focus:outline-none focus:border-cobalt-700 text-ink"
        >
          <option value="label-desc">Cycle: Newest first</option>
          <option value="label-asc">Cycle: Oldest first</option>
          <option value="status-asc">Status A-Z</option>
        </select>

        {hasActiveFilters && (
          <Button variant="ghost" size="sm" icon={RotateCcw} onClick={handleResetFilters}>
            Reset
          </Button>
        )}
      </div>

      <span className="text-xs font-mono tabular-nums text-ink-muted shrink-0">
        {filteredYears.length} cycle(s)
      </span>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-ink leading-tight">
            Financial Years
          </h1>
          <p className="text-[13px] text-ink-secondary mt-1">
            Accounting cycle boundaries, active context selection, and sanctioned portfolio totals.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <Button variant="secondary" size="sm" icon={FileSpreadsheet} onClick={handleExportExcel}>
            Export .xlsx
          </Button>
          <Button variant="secondary" size="sm" icon={Printer} onClick={() => setIsReportModalOpen(true)}>
            Print Register
          </Button>
          <Button size="sm" icon={Plus} onClick={handleCreateNew}>
            Add Fiscal Cycle
          </Button>
        </div>
      </div>

      {/* Asymmetric Split: 4-col Active Cycle Anchor + 8-col Fiscal Register */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Anchor Panel */}
        <aside className="lg:col-span-4 bg-surface rounded-lg border border-hairline border-t-[3px] border-t-cobalt-700 shadow-card p-5 space-y-5">
          <div>
            <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-ink-muted block">
              Active Operating Cycle
            </span>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <h2 className="font-mono text-2xl font-semibold tracking-tight text-ink tabular-nums">
                {activeFY ? `FY ${activeFY}` : 'No Active Cycle'}
              </h2>
              {activeFyRecord && <Badge variant={activeFyRecord.status}>{activeFyRecord.status}</Badge>}
            </div>
            {activeFyRecord && (
              <p className="text-xs font-mono text-ink-muted mt-1.5 tabular-nums">
                {formatDate(activeFyRecord.startDate)} &ndash; {formatDate(activeFyRecord.endDate)}
              </p>
            )}
          </div>

          {/* Cycle Progress */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-ink-muted">
              <span>Fiscal Period Elapsed</span>
              <span className="font-mono tabular-nums text-ink">{cycleProgressPct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-surface-subtle overflow-hidden">
              <div
                className="h-1.5 bg-cobalt-700 rounded-full transition-all duration-300"
                style={{ width: `${cycleProgressPct}%` }}
              />
            </div>
          </div>

          <dl className="divide-y divide-hairline border-t border-hairline text-xs">
            <div className="py-2.5 flex items-center justify-between">
              <dt className="text-ink-muted">Sanctioned Works</dt>
              <dd className="font-mono font-semibold tabular-nums text-ink">
                {activeFyWorkOrders.length} Work Order(s)
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <dt className="text-ink-muted">Sanctioned Value</dt>
              <dd className="font-mono font-semibold tabular-nums text-cobalt-700">
                {formatCurrency(activeFyBudgetTotal)}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <dt className="text-ink-muted">Total Configured Cycles</dt>
              <dd className="font-mono tabular-nums text-ink">{financialYears.length}</dd>
            </div>
          </dl>

          {activeFyRecord?.description && (
            <p className="text-xs text-ink-secondary pt-1 border-t border-hairline leading-relaxed">
              {activeFyRecord.description}
            </p>
          )}
        </aside>

        {/* Right Registry Table */}
        <div className="lg:col-span-8">
          <DataTable
            toolbar={tableToolbar}
            columns={columns}
            data={paginatedYears}
            currentPage={currentPage}
            totalItems={filteredYears.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            emptyTitle="No Financial Years Found"
            emptyDescription={
              hasActiveFilters
                ? 'No fiscal cycle matched your active search or status filter.'
                : 'No fiscal cycles configured yet.'
            }
            emptyActionLabel={hasActiveFilters ? 'Reset Filters' : 'Add Fiscal Cycle'}
            onEmptyAction={hasActiveFilters ? handleResetFilters : handleCreateNew}
          />
        </div>
      </div>

      <FinancialYearModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        editingFy={editingFy}
      />

      <PrintableReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        title="Financial Year Master Cycle & Fiscal Boundaries Report"
        subtitle="Commercial Project Operations & Fiscal Master Registry"
        reportType="financial-year"
        data={filteredYears}
        activeFY={activeFY}
        onExportExcel={handleExportExcel}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={confirmDelete}
        title="Delete Financial Year?"
        message="Are you sure you want to delete this financial year? Active cycles or years linked to Work Orders are protected from deletion."
        confirmText="Delete Fiscal Cycle"
      />
    </div>
  );
}
