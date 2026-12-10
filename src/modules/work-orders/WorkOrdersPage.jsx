import React, { useState, useEffect } from 'react';
import { Plus, Search, Eye, Edit2, Trash2, FileSpreadsheet, Printer } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrency, formatDate } from '../../utils/formatters';
import DataTable from '../../components/common/DataTable';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import WorkOrderModal from './WorkOrderModal';
import WorkOrderDetailModal from './WorkOrderDetailModal';
import PrintableReportModal from '../../components/common/PrintableReportModal';
import { exportWorkOrdersExcel } from '../../services/export';

const STATUS_TABS = ['ALL', 'Issued', 'In Progress', 'Completed', 'Draft', 'Terminated'];

export default function WorkOrdersPage() {
  const {
    workOrders,
    addWorkOrder,
    updateWorkOrder,
    deleteWorkOrder,
    subdivisions,
    financialYears,
    activeFY,
    addToast,
  } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [subdivisionFilter, setSubdivisionFilter] = useState('ALL');
  const [fyFilter, setFyFilter] = useState(activeFY || 'ALL');
  const [sortBy, setSortBy] = useState('date-desc');

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingWo, setEditingWo] = useState(null);
  const [viewingWoId, setViewingWoId] = useState(null);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const viewingWo = viewingWoId
    ? workOrders.find((w) => (w.id || w._id) === viewingWoId) || null
    : null;

  useEffect(() => {
    if (activeFY) {
      setFyFilter(activeFY);
      setCurrentPage(1);
    }
  }, [activeFY]);

  const filteredData = workOrders
    .filter((wo) => {
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        wo.workOrderNumber?.toLowerCase().includes(q) ||
        wo.tenderNumber?.toLowerCase().includes(q) ||
        wo.title?.toLowerCase().includes(q) ||
        wo.contractorName?.toLowerCase().includes(q) ||
        wo.td?.toLowerCase().includes(q) ||
        wo.estimateNumber?.toLowerCase().includes(q);

      const matchesStatus = statusFilter === 'ALL' || wo.status === statusFilter;
      const matchesSub =
        subdivisionFilter === 'ALL' ||
        wo.subdivisionId === subdivisionFilter ||
        wo.subdivision?._id === subdivisionFilter;
      const matchesFy = fyFilter === 'ALL' || wo.financialYear === fyFilter;

      return matchesSearch && matchesStatus && matchesSub && matchesFy;
    })
    .sort((a, b) => {
      if (sortBy === 'date-asc') return String(a.workOrderDate || '').localeCompare(String(b.workOrderDate || ''));
      if (sortBy === 'amount-desc') return (Number(b.workOrderAmount) || 0) - (Number(a.workOrderAmount) || 0);
      if (sortBy === 'amount-asc') return (Number(a.workOrderAmount) || 0) - (Number(b.workOrderAmount) || 0);
      if (sortBy === 'wo-asc') return String(a.workOrderNumber || '').localeCompare(String(b.workOrderNumber || ''));
      return String(b.workOrderDate || '').localeCompare(String(a.workOrderDate || ''));
    });

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(filteredData.length / pageSize));
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [filteredData.length, pageSize, currentPage]);

  const paginatedData = filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Portfolio metrics computed over filtered ledger
  const totalSanctioned = filteredData.reduce((sum, w) => sum + (Number(w.workOrderAmount) || 0), 0);
  const totalSecurityHeld = filteredData.reduce(
    (sum, w) => sum + (Number(w.sdAmount) || 0) + (Number(w.emdAmount) || 0),
    0
  );
  const activeOrdersCount = filteredData.filter(
    (w) => w.status === 'Issued' || w.status === 'In Progress'
  ).length;
  const completedOrdersCount = filteredData.filter((w) => w.status === 'Completed').length;
  const draftOrdersCount = filteredData.filter((w) => w.status === 'Draft').length;

  const totalCountSafe = Math.max(1, filteredData.length);
  const activePct = Math.round((activeOrdersCount / totalCountSafe) * 100);
  const completedPct = Math.round((completedOrdersCount / totalCountSafe) * 100);
  const draftPct = Math.max(0, 100 - activePct - completedPct);

  const handleExportExcel = () => {
    if (filteredData.length === 0) {
      addToast({
        type: 'warning',
        title: 'No Records',
        message: 'No work orders available to export.',
      });
      return;
    }
    exportWorkOrdersExcel(filteredData, { activeFY });
    addToast({
      type: 'success',
      title: 'Excel Register Exported',
      message: `Downloaded work orders register (${filteredData.length} records) as .xlsx.`,
    });
  };

  const handleCreateNew = () => {
    setEditingWo(null);
    setIsModalOpen(true);
  };

  const handleEdit = (wo) => {
    setEditingWo(wo);
    setIsModalOpen(true);
  };

  const handleSave = (data) => {
    if (editingWo) {
      updateWorkOrder(editingWo.id || editingWo._id, data);
    } else {
      addWorkOrder(data);
    }
  };

  const confirmDelete = () => {
    if (deleteTargetId) {
      deleteWorkOrder(deleteTargetId);
      setDeleteTargetId(null);
    }
  };

  const hasActiveFilters =
    searchTerm !== '' ||
    statusFilter !== 'ALL' ||
    subdivisionFilter !== 'ALL' ||
    fyFilter !== 'ALL' ||
    sortBy !== 'date-desc';

  const columns = [
    {
      header: 'Work Order',
      key: 'workOrderNumber',
      render: (val, row) => (
        <div>
          <button
            type="button"
            onClick={() => setViewingWoId(row.id || row._id)}
            className="font-semibold text-cobalt-700 hover:text-cobalt-900 font-mono text-[12.5px] hover:underline text-left block"
          >
            {val}
          </button>
          <span className="text-[11px] text-ink-muted font-mono block">
            TN: {row.tenderNumber} &middot; {formatDate(row.workOrderDate)}
          </span>
        </div>
      ),
    },
    {
      header: 'Project & Contractor',
      key: 'title',
      render: (val, row) => (
        <div className="min-w-0 max-w-[260px]">
          <span className="font-medium text-ink text-[12.5px] block leading-snug line-clamp-1" title={val}>
            {val || 'Project Work Order'}
          </span>
          <span className="text-[11px] text-ink-muted block truncate" title={row.contractorName}>
            {row.contractorName || 'Unassigned Vendor'}
            {row.subdivisionName ? ` · ${row.subdivisionName}` : ''}
          </span>
        </div>
      ),
    },
    {
      header: 'TD / Est.',
      key: 'td',
      render: (val, row) => (
        <div className="font-mono text-[11.5px]">
          <span className="text-ink block">{val || '—'}</span>
          {row.estimateNumber && <span className="text-ink-muted text-[10.5px] block">{row.estimateNumber}</span>}
        </div>
      ),
    },
    {
      header: 'Value & Deposits',
      key: 'workOrderAmount',
      align: 'right',
      render: (val, row) => (
        <div className="text-right font-mono tabular-nums">
          <span className="font-semibold text-ink text-[12.5px] block">
            {formatCurrency(val)}
          </span>
          <span className="text-[10.5px] text-ink-muted block">
            SD {formatCurrency(row.sdAmount)} &middot; EMD {formatCurrency(row.emdAmount)}
          </span>
        </div>
      ),
    },
    {
      header: 'Status',
      key: 'status',
      render: (val) => <Badge variant={val}>{val}</Badge>,
    },
    {
      header: 'Actions',
      key: 'actions',
      align: 'right',
      render: (_, row) => (
        <div className="flex items-center justify-end gap-0.5">
          <button
            type="button"
            onClick={() => setViewingWoId(row.id || row._id)}
            className="p-1.5 rounded text-ink-muted hover:text-cobalt-700 hover:bg-surface-subtle transition-colors"
            title="Inspect Work Order"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleEdit(row)}
            className="p-1.5 rounded text-ink-muted hover:text-cobalt-700 hover:bg-surface-subtle transition-colors"
            title="Edit Work Order"
          >
            <Edit2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTargetId(row.id || row._id)}
            className="p-1.5 rounded text-ink-muted hover:text-[#A61B1B] hover:bg-[#FDF0F0] transition-colors"
            title="Delete Work Order"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const tableToolbar = (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      {/* Status Segmented Tabs */}
      <div className="flex flex-wrap items-center gap-1">
        {STATUS_TABS.map((status) => {
          const active = statusFilter === status;
          const count =
            status === 'ALL'
              ? workOrders.length
              : workOrders.filter((w) => w.status === status).length;
          return (
            <button
              key={status}
              type="button"
              onClick={() => {
                setStatusFilter(status);
                setCurrentPage(1);
              }}
              className={`px-2.5 py-1 rounded text-xs transition-colors ${
                active
                  ? 'bg-ink text-white font-medium'
                  : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink'
              }`}
            >
              {status === 'ALL' ? 'All' : status}{' '}
              <span className={`font-mono text-[10.5px] ml-0.5 ${active ? 'text-white/75' : 'text-ink-muted'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Scoped Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="relative flex-1 sm:w-60">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-ink-muted" />
          <input
            type="text"
            placeholder="Search WO#, Tender#, TD..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-hairline-strong bg-surface focus:outline-none focus:border-cobalt-700"
          />
        </div>

        <select
          value={subdivisionFilter}
          onChange={(e) => {
            setSubdivisionFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="px-2.5 py-1.5 text-xs rounded-md border border-hairline-strong bg-surface text-ink-secondary focus:outline-none focus:border-cobalt-700 cursor-pointer"
          aria-label="Filter by subdivision"
        >
          <option value="ALL">All Subdivisions</option>
          {subdivisions.map((s) => (
            <option key={s.id || s._id} value={s.id || s._id}>
              {s.name}
            </option>
          ))}
        </select>

        <select
          value={fyFilter}
          onChange={(e) => {
            setFyFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="px-2.5 py-1.5 text-xs rounded-md border border-hairline-strong bg-surface text-ink-secondary focus:outline-none focus:border-cobalt-700 cursor-pointer"
          aria-label="Filter by financial year"
        >
          <option value="ALL">All Years</option>
          {financialYears.map((fy) => (
            <option key={fy.id || fy._id} value={fy.label}>
              FY {fy.label}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => {
            setSortBy(e.target.value);
            setCurrentPage(1);
          }}
          className="px-2.5 py-1.5 text-xs rounded-md border border-hairline-strong bg-surface text-ink-secondary focus:outline-none focus:border-cobalt-700 cursor-pointer"
          aria-label="Sort work orders"
        >
          <option value="date-desc">Newest Date</option>
          <option value="date-asc">Oldest Date</option>
          <option value="amount-desc">Highest Value</option>
          <option value="amount-asc">Lowest Value</option>
          <option value="wo-asc">WO# A-Z</option>
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setStatusFilter('ALL');
              setSubdivisionFilter('ALL');
              setFyFilter('ALL');
              setSortBy('date-desc');
              setCurrentPage(1);
            }}
            className="text-xs font-medium text-cobalt-700 hover:underline px-1.5 whitespace-nowrap"
          >
            Reset
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[22px] font-semibold tracking-tight text-ink leading-tight">
              Work Orders
            </h1>
            {activeFY && (
              <span className="font-mono text-[11px] font-medium text-cobalt-700 bg-cobalt-50 border border-cobalt-200 px-2 py-0.5 rounded">
                FY {activeFY}
              </span>
            )}
          </div>
          <p className="text-[13px] text-ink-secondary mt-1">
            Sanctioned contracts, tender references, security deposits, and execution milestones.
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
            Create Work Order
          </Button>
        </div>
      </div>

      {/* Asymmetric Portfolio Ledger Bar */}
      <div className="bg-surface rounded-lg border border-hairline shadow-card grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
        {/* Primary Sanctioned Anchor (5 cols) */}
        <div className="lg:col-span-5 p-5 flex flex-col justify-between gap-4">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-xs font-medium text-ink-muted">Sanctioned Portfolio Value</span>
            <span className="font-mono text-[11px] text-ink-muted tabular-nums">
              {filteredData.length} {filteredData.length === 1 ? 'order' : 'orders'}
            </span>
          </div>

          <div className="font-mono text-2xl font-semibold tracking-tight text-ink tabular-nums">
            {formatCurrency(totalSanctioned)}
          </div>

          {filteredData.length > 0 ? (
            <div className="space-y-1.5">
              <div className="h-1.5 w-full rounded-full bg-surface-subtle overflow-hidden flex">
                <div className="bg-cobalt-700 transition-all duration-300" style={{ width: `${activePct}%` }} />
                <div className="bg-[#15573B] transition-all duration-300" style={{ width: `${completedPct}%` }} />
                <div className="bg-[#B45309] transition-all duration-300" style={{ width: `${draftPct}%` }} />
              </div>
              <div className="flex items-center gap-4 text-[11px] text-ink-muted font-mono tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-cobalt-700" />
                  Active {activeOrdersCount}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#15573B]" />
                  Completed {completedOrdersCount}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#B45309]" />
                  Draft {draftOrdersCount}
                </span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-ink-muted">No sanctioned work orders in current filter view.</p>
          )}
        </div>

        {/* Secondary Ledger Figures (7 cols) */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-hairline">
          <div className="p-5 flex flex-col justify-between gap-2">
            <span className="text-xs font-medium text-ink-muted">Active Execution</span>
            <div>
              <div className="font-mono text-xl font-semibold tabular-nums text-ink">
                {activeOrdersCount}
              </div>
              <span className="text-[11px] text-ink-muted">Issued or in progress</span>
            </div>
          </div>

          <div className="p-5 flex flex-col justify-between gap-2">
            <span className="text-xs font-medium text-ink-muted">Security &amp; EMD Held</span>
            <div>
              <div className="font-mono text-xl font-semibold tabular-nums text-ink">
                {formatCurrency(totalSecurityHeld)}
              </div>
              <span className="text-[11px] text-ink-muted">Combined SD + EMD</span>
            </div>
          </div>

          <div className="p-5 flex flex-col justify-between gap-2">
            <span className="text-xs font-medium text-ink-muted">Completed Works</span>
            <div>
              <div className="font-mono text-xl font-semibold tabular-nums text-[#15573B]">
                {completedOrdersCount}
              </div>
              <span className="text-[11px] text-ink-muted">Ready for closure</span>
            </div>
          </div>
        </div>
      </div>

      {/* Unified Work Orders Table */}
      <DataTable
        toolbar={tableToolbar}
        columns={columns}
        data={paginatedData}
        currentPage={currentPage}
        totalItems={filteredData.length}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
        emptyTitle="No Work Orders Found"
        emptyDescription="No records match your filters. Clear active filters or issue a new Work Order."
        emptyActionLabel="Create Work Order"
        onEmptyAction={handleCreateNew}
      />

      <WorkOrderModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        editingWorkOrder={editingWo}
      />

      <WorkOrderDetailModal
        isOpen={Boolean(viewingWo)}
        onClose={() => setViewingWoId(null)}
        workOrder={viewingWo}
        onEdit={handleEdit}
      />

      <PrintableReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        title="Work Order Master Register & Sanction Summary"
        subtitle={`Commercial Project Operations | Active FY: ${activeFY ? `FY ${activeFY}` : 'All Years'}`}
        reportType="work-orders"
        data={filteredData}
        activeFY={activeFY}
        onExportExcel={handleExportExcel}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={confirmDelete}
        title="Delete Work Order?"
        message="Are you sure you want to delete this Work Order? Deletion is blocked if linked Agreements, Bills, or FMD/SD records exist."
        confirmText="Delete Work Order"
      />
    </div>
  );
}
