import React, { useState } from 'react';
import { Plus, Search, Edit2, Trash2, Printer, FileSpreadsheet, ArrowUpRight } from 'lucide-react';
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
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const filteredYears = financialYears.filter(
    (fy) =>
      fy.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      fy.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      fy.status.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const activeFyRecord = financialYears.find((f) => f.label === activeFY) || financialYears[0];
  const activeFyWorkOrders = workOrders.filter((w) => w.financialYear === activeFY);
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
      updateFinancialYear(editingFy.id, formData);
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
      render: (_, row) => (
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
            onClick={() => setDeleteTargetId(row.id)}
            disabled={row.label === activeFY}
            className={`p-1.5 rounded transition-colors ${
              row.label === activeFY
                ? 'text-ink-faint cursor-not-allowed'
                : 'text-ink-muted hover:text-[#A61B1B] hover:bg-[#FDF0F0]'
            }`}
            title={row.label === activeFY ? 'Active FY cannot be deleted' : 'Delete Financial Year'}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const tableToolbar = (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
      <div className="relative w-full sm:w-64">
        <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-ink-muted" />
        <input
          type="text"
          placeholder="Search cycle or notes..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-hairline-strong bg-surface focus:outline-none focus:border-cobalt-700"
        />
      </div>
      <span className="text-xs font-mono tabular-nums text-ink-muted">
        {filteredYears.length} configured cycle(s)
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
            data={filteredYears}
            emptyTitle="No Financial Years Found"
            emptyDescription="No fiscal cycle matched your search criteria."
            emptyActionLabel="Add Fiscal Cycle"
            onEmptyAction={handleCreateNew}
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
        message="Are you sure you want to delete this financial year? Associated works will remain intact."
        confirmText="Delete Fiscal Cycle"
      />
    </div>
  );
}
