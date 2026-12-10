import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Printer, FileSpreadsheet, Search, RotateCcw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrency } from '../../utils/formatters';
import DataTable from '../../components/common/DataTable';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import SubdivisionModal from './SubdivisionModal';
import PrintableReportModal from '../../components/common/PrintableReportModal';
import { exportSubdivisionsExcel } from '../../services/export';

export default function SubdivisionsPage() {
  const {
    subdivisions,
    addSubdivision,
    updateSubdivision,
    deleteSubdivision,
    workOrders,
    billingList,
    addToast,
  } = useApp();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState(null);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('name-asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedSubdivisionId, setSelectedSubdivisionId] = useState(subdivisions[0]?.id || 'ALL');
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const countLinkedWorks = (subId) =>
    workOrders.filter((w) => w.subdivisionId === subId || w.subdivision?._id === subId).length;

  const filteredSubdivisions = subdivisions
    .filter((s) => {
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (s.name || '').toLowerCase().includes(q) ||
        (s.code || '').toLowerCase().includes(q) ||
        (s.inCharge || '').toLowerCase().includes(q) ||
        (s.location || '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'ALL' || s.status === statusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      if (sortBy === 'name-desc') return String(b.name || '').localeCompare(String(a.name || ''));
      if (sortBy === 'works-desc') {
        return countLinkedWorks(b.id || b._id) - countLinkedWorks(a.id || a._id);
      }
      return String(a.name || '').localeCompare(String(b.name || ''));
    });

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, sortBy]);

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(filteredSubdivisions.length / pageSize));
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [filteredSubdivisions.length, pageSize, currentPage]);

  const paginatedSubdivisions = filteredSubdivisions.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const hasActiveFilters = searchTerm.trim() !== '' || statusFilter !== 'ALL' || sortBy !== 'name-asc';
  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
    setSortBy('name-asc');
    setCurrentPage(1);
  };

  const inspectedSub =
    filteredSubdivisions.find((s) => s.id === selectedSubdivisionId || s._id === selectedSubdivisionId) ||
    filteredSubdivisions[0] ||
    subdivisions.find((s) => s.id === selectedSubdivisionId || s._id === selectedSubdivisionId) ||
    null;

  const inspectedId = inspectedSub?.id || inspectedSub?._id;
  const linkedWOs = inspectedId
    ? workOrders.filter((w) => w.subdivisionId === inspectedId || w.subdivision?._id === inspectedId)
    : [];
  const linkedBills = inspectedId
    ? billingList.filter((b) => b.subdivisionId === inspectedId || b.subdivision?._id === inspectedId)
    : [];
  const inspectedSanctionedTotal = linkedWOs.reduce((sum, w) => sum + (Number(w.workOrderAmount) || 0), 0);

  const handleExportExcel = () => {
    if (filteredSubdivisions.length === 0) {
      addToast({
        type: 'warning',
        title: 'No Records',
        message: 'No subdivision records available to export.',
      });
      return;
    }
    exportSubdivisionsExcel(filteredSubdivisions, workOrders);
    addToast({
      type: 'success',
      title: 'Excel Register Exported',
      message: `Downloaded subdivisions register (${filteredSubdivisions.length} records) as .xlsx.`,
    });
  };

  const handleCreateNew = () => {
    setEditingSub(null);
    setIsModalOpen(true);
  };

  const handleEdit = (sub) => {
    setEditingSub(sub);
    setIsModalOpen(true);
  };

  const handleSave = (data) => {
    if (editingSub) {
      updateSubdivision(editingSub.id || editingSub._id, data);
    } else {
      addSubdivision(data);
    }
  };

  const confirmDelete = () => {
    if (deleteTargetId) {
      const associatedWOs = workOrders.filter(
        (w) => w.subdivisionId === deleteTargetId || w.subdivision?._id === deleteTargetId
      );
      const associatedBills = billingList.filter(
        (b) => b.subdivisionId === deleteTargetId || b.subdivision?._id === deleteTargetId
      );
      if (associatedWOs.length > 0 || associatedBills.length > 0) {
        addToast({
          type: 'error',
          title: 'Cannot Delete Subdivision',
          message: `Action blocked: ${associatedWOs.length} Work Order(s) and ${associatedBills.length} Billing voucher(s) are assigned to this subdivision.`,
        });
        setDeleteTargetId(null);
        return;
      }
      deleteSubdivision(deleteTargetId);
      setDeleteTargetId(null);
    }
  };

  const columns = [
    {
      header: 'Subdivision',
      key: 'name',
      render: (val, row) => (
        <div>
          <span className="font-semibold text-ink text-[12.5px] block">{val}</span>
          <span className="text-[11px] text-ink-muted font-mono">Code: {row.code || 'N/A'}</span>
        </div>
      ),
    },
    {
      header: 'In-Charge',
      key: 'inCharge',
      render: (val) => <span className="text-xs text-ink-secondary">{val || 'Unit Lead'}</span>,
    },
    {
      header: 'Works',
      key: 'associatedWorkOrders',
      align: 'right',
      render: (_, row) => {
        const rowId = row.id || row._id;
        const count = workOrders.filter((w) => w.subdivisionId === rowId || w.subdivision?._id === rowId).length;
        return <span className="font-mono text-xs font-medium tabular-nums text-ink">{count}</span>;
      },
    },
    {
      header: 'Bills',
      key: 'associatedBilling',
      align: 'right',
      render: (_, row) => {
        const rowId = row.id || row._id;
        const count = billingList.filter((b) => b.subdivisionId === rowId || b.subdivision?._id === rowId).length;
        return <span className="font-mono text-xs font-medium tabular-nums text-ink">{count}</span>;
      },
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
      render: (_, row) => {
        const rowId = row.id || row._id;
        const linkedWosCount = workOrders.filter(
          (w) => w.subdivisionId === rowId || w.subdivision?._id === rowId
        ).length;
        const linkedBillsCount = billingList.filter(
          (b) => b.subdivisionId === rowId || b.subdivision?._id === rowId
        ).length;
        const deleteBlocked = linkedWosCount > 0 || linkedBillsCount > 0;

        return (
          <div
            className="flex items-center justify-end gap-0.5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => handleEdit(row)}
              className="p-1.5 rounded text-ink-muted hover:text-cobalt-700 hover:bg-surface-subtle transition-colors"
              title="Edit Subdivision"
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
              title={
                deleteBlocked
                  ? `Cannot delete: ${linkedWosCount} Work Order(s), ${linkedBillsCount} Bill(s) linked`
                  : 'Delete Subdivision'
              }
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
        <div className="relative w-full sm:w-52">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-ink-muted" />
          <input
            type="text"
            placeholder="Search name, code, lead, location..."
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
          <option value="Inactive">Inactive</option>
        </select>

        <select
          aria-label="Sort business units"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="px-2.5 py-1.5 text-xs rounded-md border border-hairline-strong bg-surface focus:outline-none focus:border-cobalt-700 text-ink"
        >
          <option value="name-asc">Name A-Z</option>
          <option value="name-desc">Name Z-A</option>
          <option value="works-desc">Most Work Orders</option>
        </select>

        {hasActiveFilters && (
          <Button variant="ghost" size="sm" icon={RotateCcw} onClick={handleResetFilters}>
            Reset
          </Button>
        )}
      </div>
      <span className="text-xs font-mono tabular-nums text-ink-muted shrink-0">
        {filteredSubdivisions.length} unit(s)
      </span>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-ink leading-tight">
            Business Units &amp; Subdivisions
          </h1>
          <p className="text-[13px] text-ink-secondary mt-1">
            Operating business units and regional divisions routed across Work Orders and Contractor Billing.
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
            Add Business Unit
          </Button>
        </div>
      </div>

      {/* Asymmetric 7/5 Directory + Live Allocation Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <DataTable
            toolbar={tableToolbar}
            columns={columns}
            data={paginatedSubdivisions}
            currentPage={currentPage}
            totalItems={filteredSubdivisions.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            selectedRowId={inspectedId}
            onRowClick={(row) => setSelectedSubdivisionId(row.id || row._id)}
            emptyTitle="No Subdivisions Found"
            emptyDescription={
              hasActiveFilters
                ? 'No business unit matched your active search or status filter.'
                : 'Add a subdivision to route work orders and contractor billing.'
            }
            emptyActionLabel={hasActiveFilters ? 'Reset Filters' : 'Add Subdivision'}
            onEmptyAction={hasActiveFilters ? handleResetFilters : handleCreateNew}
          />
        </div>

        {/* Right: Live Division Allocation Inspector */}
        <aside className="lg:col-span-5 bg-surface rounded-lg border border-hairline shadow-card overflow-hidden">
          {inspectedSub ? (
            <>
              <div className="p-5 border-b border-hairline space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="font-mono text-[11px] font-medium text-cobalt-700">
                      {inspectedSub.code || 'UNIT'}
                    </span>
                    <h2 className="text-[15px] font-semibold text-ink leading-snug mt-0.5">
                      {inspectedSub.name}
                    </h2>
                  </div>
                  <Badge variant={inspectedSub.status}>{inspectedSub.status}</Badge>
                </div>

                <dl className="grid grid-cols-2 gap-3 pt-2 border-t border-hairline text-xs">
                  <div>
                    <dt className="text-[11px] text-ink-muted">In-Charge</dt>
                    <dd className="font-medium text-ink mt-0.5">{inspectedSub.inCharge || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-ink-muted">Location</dt>
                    <dd className="font-medium text-ink mt-0.5">{inspectedSub.location || 'Division Area'}</dd>
                  </div>
                </dl>
              </div>

              <div className="px-5 py-3.5 bg-surface-subtle/60 border-b border-hairline flex items-baseline justify-between">
                <span className="text-xs text-ink-muted">Sanctioned Volume</span>
                <span className="font-mono text-base font-semibold tabular-nums text-ink">
                  {formatCurrency(inspectedSanctionedTotal)}
                </span>
              </div>

              <div className="p-5 space-y-5 text-xs">
                {/* Linked Work Orders */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary">
                      Linked Work Orders
                    </h3>
                    <span className="font-mono text-[11px] text-ink-muted">{linkedWOs.length}</span>
                  </div>
                  {linkedWOs.length > 0 ? (
                    <ul className="border border-hairline rounded-md divide-y divide-hairline">
                      {linkedWOs.map((w) => (
                        <li key={w.id} className="px-3 py-2 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-mono font-medium text-ink block">{w.workOrderNumber}</span>
                            <span className="text-[11px] text-ink-muted truncate block">{w.title}</span>
                          </div>
                          <span className="font-mono text-[11px] text-ink-secondary shrink-0">
                            {formatCurrency(w.workOrderAmount)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[11.5px] text-ink-muted italic">
                      No work orders assigned to this subdivision.
                    </p>
                  )}
                </div>

                {/* Linked Billing Vouchers */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary">
                      Billing Vouchers
                    </h3>
                    <span className="font-mono text-[11px] text-ink-muted">{linkedBills.length}</span>
                  </div>
                  {linkedBills.length > 0 ? (
                    <ul className="border border-hairline rounded-md divide-y divide-hairline">
                      {linkedBills.map((b) => (
                        <li key={b.id} className="px-3 py-2 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-mono font-medium text-ink block">{b.invoiceNumber}</span>
                            <span className="text-[11px] text-ink-muted">WO: {b.workOrderNumber}</span>
                          </div>
                          <span className="font-mono text-[11px] text-[#15573B] font-medium shrink-0">
                            {formatCurrency(b.netPayable ?? b.totalAmount)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[11.5px] text-ink-muted italic">
                      No billing vouchers routed through this subdivision.
                    </p>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="p-8 text-center text-xs text-ink-muted">
              Add or select a subdivision to inspect linked allocations.
            </div>
          )}
        </aside>
      </div>

      <SubdivisionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        editingSubdivision={editingSub}
      />

      <PrintableReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        title="Subdivisions Performance & Allocation Summary"
        subtitle="Commercial Project Operations & Division Directory"
        reportType="subdivisions"
        data={filteredSubdivisions}
        onExportExcel={handleExportExcel}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={confirmDelete}
        title="Delete Subdivision?"
        message="Are you sure you want to delete this subdivision? Deletion is blocked if any Work Orders or Billing Vouchers remain linked."
        confirmText="Delete Subdivision"
      />
    </div>
  );
}
